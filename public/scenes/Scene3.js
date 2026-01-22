/* START OF COMPILED CODE */
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

class Scene3 extends Phaser.Scene {
	constructor() {
	  super("Scene3");
	}

	/* ===== SCORE HELPERS ===== */
	getStoredScores() {
	  try {
		return JSON.parse(localStorage.getItem("pipelineScores")) || {};
	  } catch {
		return {};
	  }
	}

	saveSceneScore(sceneKey, score) {
	  try {
		const scores = this.getStoredScores();

		// ✅ ALWAYS overwrite on WIN
		scores[sceneKey] = score;

		localStorage.setItem("pipelineScores", JSON.stringify(scores));
	  } catch (e) {
		console.warn("Failed to save scene score:", e);
	  }
	}

	getTotalScore() {
	  const scores = this.getStoredScores();
	  return (
		(scores.Scene1 || 0) +
		(scores.Scene2 || 0) +
		(scores.Scene3 || 0)
	  );
	}

	saveHighScoreIfNeeded(totalScore) {
	  try {
		const KEY = "pipelineHighScore";
		const prevHigh = Number(localStorage.getItem(KEY)) || 0;

		if (totalScore > prevHigh) {
		  localStorage.setItem(KEY, totalScore.toString());
		  return true; // new high score
		}
		return false;
	  } catch {
		return false;
	  }
	}


	/* ===== TUTORIAL COMPLETION HELPERS ===== */
	hasCompletedTutorial(sceneKey) {
	  try {
		return localStorage.getItem(sceneKey) === "true";
	  } catch {
		return false;
	  }
	}

	markTutorialCompleted(sceneKey) {
	  try {
		localStorage.setItem(sceneKey, "true");
	  } catch (e) {
		console.warn("Failed to save tutorial completion:", e);
	  }
	}
  
	editorCreate() {
	  const server_bg = this.add.image(643, 355, "server-bg");
	  server_bg.scaleX = 0.9599;
	  server_bg.scaleY = 0.9718;
	  server_bg.setDepth(1);
  
	  this.add.image(1185, 191, "t_blue").setScale(0.64, 0.56).setDepth(2);
	  this.add.image(1237, 360, "t_yellow").setScale(0.6, 0.45).setDepth(2);
	  this.add.image(63, 360, "t_red").setScale(0.57, 0.46).setDepth(2);
	  this.add.image(70, 191, "t_teal").setScale(0.78, 0.56).setDepth(2);
  
	  /* ===== LATENCY UI CONTAINER ===== */
	  this.latencyUI = this.add.container(0, 0).setDepth(8);



		this.add
		.image(970, -55, "latency_bar")
		.setScale(0.2, 0.2)
		.setDepth(8)
		.setOrigin(0, 0);
  
	  
  
		this.latencyBarReal = this.add
		.image(this.scale.width / 2, this.scale.height -15, "latency_bar_real")
		.setScale(.5, .38)
		.setOrigin(0.5, 1);
  
  
	  // Note: latencyScoreBar will be added in create() after it's created
  
	  this.events.emit("scene-awake");
	}
  
	create() {
	 
  
	  // 🔒 TEXTURE VALIDATION - Check for missing textures before creating objects
	  const requiredTextures = [
		"server-bg",
		"latency_bar",
		"latency_text",
		"latency_score_bar",
		"robot_text_box",
		"gameover",
		"menu_backdrop",
		"play_menu_buttons_sprite",
		"super_sprite",
		"robot_face_sprite",
		"packet_blue_magic",
		"packet_red_magic",
		"packet_purple_magic",
		"packet_yellow_magic",
		"explosion_blue",
		"explosion_red",
		"explosion_purple",
		"explosion_yellow",
		"score_badge_10",
	  ];
	  const missingTextures = requiredTextures.filter(
		(k) => !this.textures.exists(k)
	  );
	  if (missingTextures.length > 0) {
		console.error("Missing textures:", missingTextures);
	  }
  
	  this.editorCreate();

	  /* ===== ROUND TIMER (20s) ===== */
	  this.ROUND_DURATION = 30; // seconds
	  this.roundTimeLeft = this.ROUND_DURATION;
	  this.ROUND_ENDED = false;

	  /* ===== TIMER TRACKING ===== */
	  this.activeTimers = [];
  
	  this.spawnTimer = this.time.addEvent({
		delay: 50,
		loop: true,
		callback: () => this.trySpawnGlobal(),
	  });
	  this.activeTimers.push(this.spawnTimer);
  
	  /* ===== BACKLOG TEXT ===== */
	  WebFont.load({
		google: {families: ["DotGothic16"]},
		active: () => {
		  // Guard: don't create text if scene is no longer active
		  if (!this.scene.isActive()) return;
  
		  const y = 36;
  
		  this.backlogTextLabel = this.add
			.text(this.scale.width / 2 - 40, y, "BACKLOG:", {
			  fontFamily: '"DotGothic16"',
			  fontSize: "24px",
			  color: "#ffffff",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(10);
  
		  this.backlogTextValue = this.add
			.text(this.scale.width / 2 - 30, y, "LOW", {
			  fontFamily: '"DotGothic16"',
			  fontSize: "24px",
			  color: "#00ff66",
			})
			.setOrigin(-1.25, 0.5)
			.setDepth(10);
  
		  this.scoreLabel = this.add
			.text(1085, 42, "PIPELINE SCORE:", {
			  fontFamily: '"DotGothic16"',
			  fontSize: "24px",
			  color: "#ffffff",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(10);

		  // Round timer (top-left)
		  this.roundTimerText = this.add
			.text(40, 42, "30", {
			  fontFamily: '"DotGothic16"',
			  fontSize: "56px", // 🔥 BIG
			  color: "#ffffff",
			  stroke: "#000000",
			  strokeThickness: 4, // improves contrast on bright BG
			})
			.setOrigin(0, 0.5) // top-left anchor
			.setDepth(12);

		  // ✅ START INTRO ONLY AFTER FONT IS READY
		  this.startLevelIntro();
		},
	  });
  
	  /* ===== TUNABLES ===== */
	  this.WORKER_SCALE = 0.48;
	  this.WORKER_SPEED = 800;
  
	  this.Phase_1_End = 10;
	  this.Phase_2_End = 20;
	  this.Phase_3_End = 30;
  
	  this.phase_1_spawn_rate = 8;
	  this.phase_2_spawn_rate = 8;
	  this.phase_3_spawn_rate = 8;
	  // ✅ SCENE-LOCAL PHASE TIMER - Immune to global clock, tutorials, pauses
	  this.phaseElapsed = 0;
	  this.LEVEL_COMPLETED = false;
  
	  this.MAX_LATENCY_HEALTH = 70;
	  // this.MAX_LATENCY_HEALTH = 1;
  
	  this.IS_GAME_OVER = false;
	  this.IS_RESTARTING = false;
	  this.PLAYER_LOCKED = false;
	  this.PACKETS_ACTIVE = false; // ⛔ Gate packet spawning until intro completes
	  /* ===== PACKET TYPES ===== */
	  this.packetTypes = [
		{packet: "packet_blue_magic", explosion: "explosion_blue"},
		{packet: "packet_red_magic", explosion: "explosion_red"},
		{packet: "packet_purple_magic", explosion: "explosion_purple"},
		{packet: "packet_yellow_magic", explosion: "explosion_yellow"},
	  ];
  
	  /* ===== TUBES ===== */
	  this.tubes = [
		{x: 1010, y: 185, dir: -1},
		{x: 1080, y: 355, dir: -1},
		{x: 280, y: 192, dir: 1},
		{x: 220, y: 363, dir: 1},
	  ];
  
	  this.packetPool = [];
	  this.explosionPool = [];
	  this.badgePool = [];
  
	  // ===== SCORE =====
  
	  this.latencyScore = 0;
	  this.latencyHealth = 0;
  
	  // this is the scale value when the latency health is at the max
	  this.LATENCY_SCORE_BAR_MAX_WIDTH_SCALE = 0.398;
  
	  // Score fill (will be added to container)
	  this.latencyScoreBar = this.add
		.image(362, this.scale.height - 64, "latency_score_bar")
		.setScale(0, 0.32)
		.setOrigin(0, 0);
  
	  // Add latency UI elements to container (latencyBar added directly to scene, not container)
	  this.latencyUI.add([
		this.latencyBarReal,
		this.latencyScoreBar,

	  ]);
  
	  // ✅ Cache base transform (prevents drift during shake effects)
	  this.latencyUI.baseX = this.latencyUI.x;
	  this.latencyUI.baseY = this.latencyUI.y;
	  this.latencyUI.baseAngle = 0;
  
	  this.latencyScoreText = this.add
		.text(1200, 42, this.latencyScore.toString(), {
		  fontFamily: '"DotGothic16"',
		  fontSize: "24px",
		  color: "#A4DDEB",
		})
		.setOrigin(0.5, 0.5)
		.setDepth(10);
  
	 
	  /* ===== HERO ===== */
	  const frameHeight = 393;
	  const groundOffset = 80;
	  const heroY =
		this.scale.height - groundOffset - (frameHeight * this.WORKER_SCALE) / 2;

	  this.hero = this.add.sprite(
		this.scale.width / 2,
		heroY,
		"super_sprite",
		3 // idle
	  );
	  this.hero.setScale(this.WORKER_SCALE).setDepth(5);

	  this.hero.animTimer = 0;
	  this.hero.dir = 1; // 1 = right, -1 = left
	  this.hero.vy = 0;
	  this.hero.isGrounded = true;

	  // ===== FLIGHT JUMP CONFIG =====
	  this.JUMP_FORCE = 520; // upward boost per jump
	  this.GRAVITY = 1600; // floatier gravity
	  this.MAX_FALL_SPEED = 900;

	  this.JUMP_COOLDOWN = 140; // ms between air jumps
	  this.lastJumpTime = 0;

	  this.WORKER_CEILING_Y = 80; // distance from top of screen

	  this.cursors = this.input.keyboard.createCursorKeys();
	  this.keys = this.input.keyboard.addKeys("A,D");
	  this.jumpKey = this.input.keyboard.addKey(
		Phaser.Input.Keyboard.KeyCodes.SPACE
	  );
  
	  /* ===== ROBOT ===== */
	  this.robot = this.add.sprite(
		this.scale.width / 2,
		260,
		"robot_face_sprite",
		0
	  );
  
	  this.robot.setDepth(3);
	  this.robot.baseY = this.robot.y;
	  this.robotHoverTime = 0;
	  this.robotPhase = 0;
	  this.robot.setScale(0.3);
  
	  /* ===== ROBOT TEXT BOX ===== */
	  this.robotTextBoxContainer = this.add.container(640, this.scale.height / 2);
	  this.robotTextBoxContainer.setDepth(10);
	  this.robotTextBoxContainer.setScale(0.3);
  
	  /* ===== AUTOMATIC DESTRUCTION ON SHUTDOWN ===== */
	  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
		this.destroySceneObjects();
	  });
  
	  // ✅ Intro will start after WebFont.load completes (see WebFont.load block above)
	}

	startRoundTimer() {
	  // Set initial display
	  if (this.roundTimerText) {
		this.roundTimerText.setText(this.roundTimeLeft.toString());
	  }

	  this.roundTimerEvent = this.time.addEvent({
		delay: 1000,
		loop: true,
		callback: () => {
		  if (this.ROUND_ENDED) return;

		  this.roundTimeLeft--;

		  if (this.roundTimerText) {
			this.roundTimerText.setText(this.roundTimeLeft.toString());

			// Pulse every second (subtle, readable)
			this.tweens.add({
			  targets: this.roundTimerText,
			  scale: 1.1,
			  duration: 120,
			  yoyo: true,
			  ease: "Quad.easeOut",
			});

			// Red urgency at last 5 seconds
			if (this.roundTimeLeft <= 5) {
			  this.roundTimerText.setColor("#ff3b3b");
			}
		  }

		  if (this.roundTimeLeft <= 0) {
			this.endRound();
		  }
		},
	  });

	  this.activeTimers?.push(this.roundTimerEvent);
	}

	endRound() {
	  if (this.ROUND_ENDED) return;
	  this.ROUND_ENDED = true;

	  // Stop spawning
	  this.spawnTimer?.remove();
	  this.roundTimerEvent?.remove();

	  // Lock gameplay
	  this.PLAYER_LOCKED = true;
	  this.PACKETS_ACTIVE = false;

	  // Freeze player nicely
	  this.hero.vy = 0;
	  this.hero.setFrame(3);

	  // 🔥 Visual confirmation: grey out score to show it's locked
	  this.latencyScoreText?.setColor("#888888");

	  /* ===== SAVE SCENE 3 SCORE ===== */
	  // ✅ Save Scene 3 score (always, on win)
	  this.saveSceneScore("Scene3", this.latencyScore);

	  /* ===== CALCULATE + SAVE TOTAL ===== */
	  // ✅ Recompute total from pipelineScores
	  const total = this.getTotalScore();

	  // ✅ Compare total against pipelineHighScore
	  this.IS_NEW_HIGH_SCORE = this.saveHighScoreIfNeeded(total);
	  this.totalPipelineScore = total;

	  // Optional short pause for clarity
	  this.time.delayedCall(600, () => {
		if (!this.scene.isActive()) return;
		this.showMenu();
	  });
	}

	/* ===== STEPPED DIFFICULTY CURVE ===== */
	getCurrentSpawnRate() {
	  const t = this.phaseElapsed;
  
	  if (t < this.Phase_1_End) return this.phase_1_spawn_rate; // 0–15s
	  if (t < this.Phase_2_End) return this.phase_2_spawn_rate; // 15–39s
	  if (t < this.Phase_3_End) return this.phase_3_spawn_rate; // 39–45s
	  return 0; // STOP
	}
  
	trySpawnGlobal() {
	  if (this.IS_GAME_OVER) return;
	  if (!this.PACKETS_ACTIVE) return; // ⛔ Gated until intro completes
	  if (this.ROUND_ENDED) return; // ⛔ Stop spawning when round ends

	  const rate = this.getCurrentSpawnRate();
	  if (rate <= 0) return;
  
	  const chance = rate / 20; // 20 checks per second
  
	  if (Math.random() < chance) {
		const tube = Phaser.Math.RND.pick(this.tubes);
		this.spawnPacketFromTube(tube);
	  }
	}
  
	gameOverAnimation() {
	  this.blackBackground = this.add
		.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000)
		.setDepth(20);
	  this.blackBackground.setOrigin(0, 0);
	  this.blackBackground.setAlpha(0.5);
	  this.gameOverImage = this.add.image(
		this.scale.width / 2,
		this.scale.height / 2,
		"gameover"
	  );
  
	  // ✅ Set depth ONCE - always above robot text (20) but below menu (40+)
	  this.gameOverImage.setOrigin(0.5, 0.5).setScale(0).setAlpha(0).setDepth(30);
  
	  this.tweens.add({
		targets: this.gameOverImage,
		scale: 1,
		alpha: 1,
		duration: 900, // slow & deliberate
		ease: "Cubic.easeOut",
	  });
	  const destroyDelay = this.time.delayedCall(2000, () => {
		this.gameOverImage?.destroy();
		this.gameOverImage = null;
	  });
	  if (this.activeTimers) {
		this.activeTimers.push(destroyDelay);
	  }
	}
  
	levelSuccess() {
	  // 🔒 Safety guards
	  if (!this.scene.isActive()) return;
	  if (this.IS_GAME_OVER) return;
	  if (this.IS_RESTARTING) return;
	  if (this.LEVEL_COMPLETED) return;
  
	  this.LEVEL_COMPLETED = true;

	  /* ===== SAVE SCENE 3 SCORE ===== */
	  // ✅ Save Scene 3 score (always, on win)
	  this.saveSceneScore("Scene3", this.latencyScore);

	  /* ===== CALCULATE + SAVE TOTAL ===== */
	  // ✅ Recompute total from pipelineScores
	  const total = this.getTotalScore();

	  // ✅ Compare total against pipelineHighScore
	  this.IS_NEW_HIGH_SCORE = this.saveHighScoreIfNeeded(total);
	  this.totalPipelineScore = total;

	  this.robot.setFrame(0);
  
	  // Stop spawning immediately
	  this.spawnTimer?.remove();
  
	  // 🔔 IMMEDIATE feedback - show success message right away
	  this.showRobotTextBox(
		"SUCCESS!\nPIPELINE STABLE.\nFINAL SCORE CALCULATED."
	  );
  
	  // Slight pause before menu (feels intentional, not laggy)
	  const delay = this.time.delayedCall(3000, () => {
		if (!this.scene.isActive()) return;
		this.showMenu();
	  });
  
	  this.activeTimers?.push(delay);
	}
  
  
	  
	  /* ======================================================
		   ROBOT TYPING SOUND HELPERS
		====================================================== */
	  startRobotTypingSound() {
		const sfx = this.game.soundSFX?.robot_typing;
		if (!sfx || sfx.isPlaying) return;
		sfx.play();
	  }
  
	  stopRobotTypingSound() {
		const sfx = this.game.soundSFX?.robot_typing;
		if (!sfx || !sfx.isPlaying) return;
		sfx.stop();
	  }
  
	showRobotTextBox(fullText, disableSound = false) {
	  // ✨ Optional polish: Make success text type faster than failure
		this.stopRobotTypingSound();
  
	  const isSuccess = fullText.startsWith("SUCCESS");
  
	  // ✅ Stop previous timers FIRST (before destroying children)
	  this.robotTypingEvent?.remove();
	  this.robotTypingEvent = null;
  
	  this.robotCursorEvent?.remove();
	  this.robotCursorEvent = null;
  
	  // Remove previous input handler if it exists
	  if (this.skipTypingHandler) {
		this.input.off("pointerdown", this.skipTypingHandler);
		this.skipTypingHandler = null;
	  }
  
	  // ✅ Destroy Text objects explicitly (never use removeAll() on Text)
	  this.robotTextBoxText?.destroy();
	  this.robotTextBox?.destroy();
	  this.robotTextBoxText = null;
	  this.robotTextBox = null;
  
	  /* ===== BACKGROUND ===== */
	  this.robotTextBox = this.add.image(0, 0, "robot_text_box");
	  this.robotTextBox.setOrigin(0.5, 0.5);
  
	  const padding = 40;
	  const boxWidth = this.robotTextBox.width - padding * 2;
	  const boxHeight = this.robotTextBox.height - padding * 2;
  
	  /* ===== TEXT (TOP-ANCHORED) ===== */
	  this.robotTextBoxText = this.add.text(
		-boxWidth / 2, // left aligned
		-boxHeight / 2, // ⬆️ anchor to TOP of box
		"",
		{
		  fontFamily: '"PixelOperator-Bold"',
		fontSize: "66px",
		  color: "#ffffff",
		  align: "left",
		  lineSpacing: 16,
		  wordWrap: {width: boxWidth},
		}
	  );
  
	  // 🔒 TOP-LEFT anchor
	  this.robotTextBoxText.setOrigin(0, 0);
  
	  this.robotTextBoxContainer.add([this.robotTextBox, this.robotTextBoxText]);
  
	  /* ===== TYPING STATE ===== */
	  let charIndex = 0;
	  let cursorVisible = true;
  
	  /* ===== BLINKING CURSOR ===== */
	  this.robotCursorEvent = this.time.addEvent({
		delay: 400,
		loop: true,
		callback: () => {
		  // 🔒 Guard: Check Text object is valid before setText()
		  if (!this.robotTextBoxText || !this.robotTextBoxText.scene) return;
		  cursorVisible = !cursorVisible;
		  const baseText = this.robotTextBoxText.text.replace(/\|$/, "");
		  this.robotTextBoxText.setText(baseText + (cursorVisible ? "|" : ""));
		},
	  });
	  if (this.activeTimers) {
		this.activeTimers.push(this.robotCursorEvent);
	  }
		if (!disableSound) {
		  this.startRobotTypingSound();
		}
  
	  /* ===== TYPING EVENT ===== */
	  this.robotTypingEvent = this.time.addEvent({
		// Success feels snappy, failure feels deliberate
		delay: isSuccess ? 12 : Phaser.Math.Between(20, 50),
		loop: true,
		callback: () => {
		  // 🔒 Guard: Check Text object is valid before setText()
		  if (!this.robotTextBoxText || !this.robotTextBoxText.scene) return;
		  // Remove cursor before adding next char
		  let current = this.robotTextBoxText.text.replace(/\|$/, "");
  
		  current += fullText[charIndex];
		  this.robotTextBoxText.setText(current);
  
		  // 🔊 Optional robot tick sound
  
  
		  charIndex++;
  
		  if (charIndex >= fullText.length) {
			this.robotTypingEvent.remove();
			this.robotTypingEvent = null;
			  this.stopRobotTypingSound();
  
		  }
		},
	  });
	  if (this.activeTimers) {
		this.activeTimers.push(this.robotTypingEvent);
	  }
  
	  /* ===== CLICK TO SKIP TYPING ===== */
	  // Track handler for cleanup
	  this.skipTypingHandler = () => {
		this.robotTypingEvent?.remove();
		this.robotTypingEvent = null;
		// 🔒 Guard: Check Text object is valid before setText()
		if (this.robotTextBoxText && this.robotTextBoxText.scene) {
		  this.robotTextBoxText.setText(fullText);
		}
		this.stopRobotTypingSound();
	  };
	  this.input.once("pointerdown", this.skipTypingHandler);
	}
  
	hideRobotTextBox() {
	  // ✅ Stop typing timers
	  this.robotTypingEvent?.remove();
	  this.robotTypingEvent = null;
	  this.robotCursorEvent?.remove();
	  this.robotCursorEvent = null;
  
	  // Remove input handler
	  if (this.skipTypingHandler) {
		this.input.off("pointerdown", this.skipTypingHandler);
		this.skipTypingHandler = null;
	  }
  
	  // Destroy text objects
	  this.robotTextBoxText?.destroy();
	  this.robotTextBox?.destroy();
	  this.robotTextBoxText = null;
	  this.robotTextBox = null;
	}
  
	startLevelIntro() {
	  this.PLAYER_LOCKED = true;
  
	  this.robotTextBoxContainer.removeAll(true);
	  this.robotTextBoxContainer.setVisible(true);
	  this.robotTextBoxContainer.setAlpha(1);
	  this.robotTextBoxContainer.setDepth(20);
  
	  // Create textbox ONCE
	  this.showRobotTextBox("", true);
  
	  // 🔒 STOP typing + cursor immediately
	  this.robotTypingEvent?.remove();
	  this.robotCursorEvent?.remove();
	  this.robotTypingEvent = null;
	  this.robotCursorEvent = null;
  
	  const textObj = this.robotTextBoxText;
  
	  // ✅ Set LEVEL 3 instantly
	  textObj.setText("LEVEL 3: ");
  
	  const steps = ["READY,", " SET,", " GO!"];
	  let i = 0;
  
	  const appendNext = () => {
		if (!this.scene.isActive()) return;
  if(i == 0){
	const sfx = this.game.soundSFX?.countdown;
	sfx?.play({
	  volume: 0.6,
	  rate: 1,
	});
  }
		if (i >= steps.length) {
		 
		  this.tweens.add({
			targets: this.robotTextBoxContainer,
			alpha: 0,
			duration: 250,
			onComplete: () => {
			  this.robotTextBoxContainer.setAlpha(1);
			  this.hideRobotTextBox();
  
			  this.PLAYER_LOCKED = false;
			  this.PACKETS_ACTIVE = true;
			  this.phaseElapsed = 0;
			  this.startRoundTimer();
			},
		  });
		  return;
		}
  
		const value = steps[i];
		textObj.setText(textObj.text + "" + value);
  
		if (value === "BEGIN") {
		  this.cameras.main.shake(200, 0.003);
		  // this.sound.get("robot_confirm") &&
		  //   this.sound.play("robot_confirm", {volume: 0.4});
		}
  
		i++;
  
		const timer = this.time.delayedCall(
		  value === "BEGIN" ? 700 : 1000,
		  appendNext
		);
		this.activeTimers?.push(timer);
	  };
  
	  // Start countdown AFTER LEVEL 1 is visible
	 
	  this.time.delayedCall(800, appendNext);
	}
  
	updateLatencyScore(delta) {
	  // ⛔ HARD STOP: no score after round ends
	  if (this.ROUND_ENDED) return;

	  const newScore = this.latencyScore + delta;
  
	  // Optional clamp (recommended)
	  this.latencyScore = Math.max(0, newScore);
  
	  if (!this.latencyScoreText) return;
  
	  const newText = this.latencyScore.toString();
  
	  if (this.latencyScoreText.text !== newText) {
		this.latencyScoreText.setText(newText);
  
		// Optional feedback (tiny punch)
		this.tweens.add({
		  targets: this.latencyScoreText,
		  scale: 1.15,
		  duration: 80,
		  yoyo: true,
		  ease: "Quad.easeOut",
		});
	  }
	}
  
	makeButton(sprite, onClick) {
	  sprite.setInteractive({useHandCursor: true});
  
	  const baseScaleX = sprite.scaleX;
	  const baseScaleY = sprite.scaleY;
  
	  sprite.on("pointerover", () => {
		this.tweens.add({
		  targets: sprite,
		  scaleX: baseScaleX * 1.05,
		  scaleY: baseScaleY * 1.05,
		  duration: 120,
		  ease: "Quad.easeOut",
		});
	  });
  
	  sprite.on("pointerout", () => {
		this.tweens.add({
		  targets: sprite,
		  scaleX: baseScaleX,
		  scaleY: baseScaleY,
		  duration: 120,
		  ease: "Quad.easeOut",
		});
	  });
  
	  sprite.on("pointerdown", () => {
		this.tweens.add({
		  targets: sprite,
		  scaleX: baseScaleX * 0.95,
		  scaleY: baseScaleY * 0.95,
		  duration: 80,
		  yoyo: true,
		  ease: "Quad.easeInOut",
		});
  
		onClick();
	  });
	}
  
	showMenu() {
	  /* ===== BACKDROP ===== */
	  this.blackBackground = this.add
		.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000)
		.setOrigin(0, 0)
		.setAlpha(0.5)
		.setDepth(20);

	  this.menu = this.add
		.image(this.scale.width / 2, this.scale.height / 2, "menu_backdrop")
		.setScale(1, 1.2)
		.setDepth(21)
		.setOrigin(0.5);

	  /* ===== TOTAL SCORE ===== */
	  const totalScore = this.totalPipelineScore ?? this.getTotalScore();
	  const highScore = Number(localStorage.getItem("pipelineHighScore")) || 0;

	  this.menuScoreLabel = this.add
		.text(
		  this.scale.width / 2,
		  this.scale.height - 490,
		  `TOTAL PIPELINE SCORE: ${totalScore}`,
		  {
			fontFamily: '"DotGothic16"',
			fontSize: "34px",
			color: "#ffffff",
		  }
		)
		.setOrigin(0.5)
		.setDepth(22);

	  /* ===== HIGH SCORE ===== */
	  this.highScoreLabel = this.add
		.text(
		  this.scale.width / 2,
		  this.scale.height - 445,
		  `HIGH SCORE: ${highScore}`,
		  {
			fontFamily: '"DotGothic16"',
			fontSize: "26px",
			color: "#A4DDEB",
		  }
		)
		.setOrigin(0.5)
		.setDepth(22);

	  /* ===== NEW HIGH SCORE BADGE ===== */
	  if (this.IS_NEW_HIGH_SCORE) {
		this.newHighScoreLabel = this.add
		  .text(
			this.scale.width / 2 -100,
			this.scale.height - 463,
			"🏆 NEW HIGH SCORE",
			{
			  fontFamily: '"DotGothic16"',
			  fontSize: "12px",
			  color: "#ffd500",
			}
		  )
		  .setOrigin(0.5)
		  .setDepth(22)
		  this.newHighScoreLabel.setAngle(-5);

		this.tweens.add({
		  targets: this.newHighScoreLabel,
		  scale: 1.1,
		  duration: 600,
		  yoyo: true,
		  repeat: -1,
		  ease: "Sine.easeInOut",
		});
	  }

	  /* ===== PLAY AGAIN BUTTON (ONLY BUTTON) ===== */
	  this.playAgainButton = this.add
		.image(
		  this.scale.width / 2,
		  this.scale.height / 2 - 10,
		  "again_button"
		)
		.setScale(0.9)
		.setDepth(22)
		.setOrigin(0.5);

	  this.makeButton(this.playAgainButton, () => {
		this.cleanupScene();
		this.scene.start("Scene1");
	  });

	  this.artieCTAButton = this.add
  .image(
    this.scale.width / 2,
    this.scale.height / 2 + 100, // 👈 below Play Again
    "artie_cta_button"
  )
  .setScale(1)
  .setDepth(22)
  .setOrigin(0.5);


  
  // 💓 Soft pulse (slow, non-annoying)
  this.tweens.add({
	targets: this.artieCTAButton,
	scaleX: this.artieCTAButton.scaleX * 1.03,
	scaleY: this.artieCTAButton.scaleY * 1.03,
	duration: 900,
	yoyo: true,
	repeat: -1,
	ease: "Sine.easeInOut",
  });
  

this.makeButton(this.artieCTAButton, () => {
  window.open("https://www.artie.com/", "_blank");
});
	}
  

  
	gameOver() {
	  if (this.IS_GAME_OVER) return;
	  this.IS_GAME_OVER = true;
	  this.spawnTimer?.remove();
  
	  // 🔒 Lock player movement immediately
	  this.PLAYER_LOCKED = true;
  
	  // Hard stop movement
	  this.hero.animTimer = 0;
	  this.hero.setFrame(3);
  
	  // 🔒 Disable player input explicitly
	  this.cursors.left.enabled = false;
	  this.cursors.right.enabled = false;
	  this.keys.A.enabled = false;
	  this.keys.D.enabled = false;
  
	  this.gameOverSound = this.game.soundSFX?.game_over_song;
  
	  this.gameOverSound?.play({
		volume: 0.6,
		rate: 1,
	  });
	  this.showRobotTextBox(
		"SEARCHING... SEARCHING...\nAI AGENT: DATA STALE. CANNOT\nPROCEED WITH ACTION.", 
		true
	  );
  
	  const delay1 = this.time.delayedCall(4000, () => {
		// Hide robot textbox before showing game over image
		this.robotTextBoxContainer?.setVisible(false);
		const gameOverVoice = this.game.soundSFX?.game_over_voice;
		gameOverVoice?.play({
		  volume: 0.6,
		  rate: 1,
		});
		const boom = this.game.soundSFX?.damage_1;
		boom?.play({
		  volume: 0.6,
		  rate: 1,
		});
		this.gameOverAnimation();
  
		const delay2 = this.time.delayedCall(2000, () => {
		  this.showMenu();
		});
		if (this.activeTimers) {
		  this.activeTimers.push(delay2);
		}
	  });
	  if (this.activeTimers) {
		this.activeTimers.push(delay1);
	  }
	}
  
	cleanupScene() {
	  // Kill timers YOU created
	  if (this.activeTimers) {
		this.activeTimers.forEach((t) => t?.remove());
		this.activeTimers.length = 0;
	  }
  
	  // Kill tweens safely
	  this.tweens.killAll();
  
	  // Remove only your own pointer handler (don't nuke all input)
	  if (this.skipTypingHandler) {
		this.input.off("pointerdown", this.skipTypingHandler);
		this.skipTypingHandler = null;
	  }
  
	  // Stop typing events refs (already removed via timers, but clear refs)
	  this.robotTypingEvent = null;
	  this.robotCursorEvent = null;
  
	  // Clear pools (prefer deactivate instead of destroy for reuse)
	  this.packetPool?.forEach((p) => p.setActive(false).setVisible(false));
	  this.explosionPool?.forEach((e) => e.setActive(false).setVisible(false));
	  this.badgePool?.forEach((b) => b.setActive(false).setVisible(false));
  
	  // Hide menu UI (don't destroy during gameplay - only on shutdown)
	  this.menuScoreLabel?.setVisible(false);
	  this.highScoreLabel?.setVisible(false);
	  this.newHighScoreLabel?.setVisible(false);
	  this.playAgainButton?.setVisible(false);
	  this.menu?.setVisible(false);
	  this.blackBackground?.setVisible(false);
	  this.gameOverImage?.setVisible(false);
  
	  // Hide robot textbox (don't destroy - it's used in update)
	  this.robotTextBoxContainer?.setVisible(false);
	  this.robotTextBoxContainer?.removeAll(); // remove children but don't destroy container

	  // Round timer cleanup
	  this.roundTimerEvent?.remove();
	  this.roundTimerEvent = null;
	  this.roundTimerText?.setVisible(false);
  
	  // Note: Do NOT reset IS_GAME_OVER or IS_RESTARTING here
	  // They should only be reset in create() of the new scene
	}
  
	destroySceneObjects() {
	  // Kill timers
	  if (this.activeTimers) {
		this.activeTimers.forEach((t) => t?.remove());
		this.activeTimers.length = 0;
	  }
  
	  // Kill tweens
	  this.tweens.killAll();
  
	  // Remove input handlers
	  if (this.skipTypingHandler) {
		this.input.off("pointerdown", this.skipTypingHandler);
		this.skipTypingHandler = null;
	  }
  
	  // Clear pooled objects (Phaser will destroy them automatically on Scene destruction)
	  this.packetPool = [];
	  this.explosionPool = [];
	  this.badgePool = [];
  
	  // Destroy UI objects
	  this.robotTextBoxContainer?.destroy();
	  this.menuScoreLabel?.destroy();
	  this.highScoreLabel?.destroy();
	  this.newHighScoreLabel?.destroy();
	  this.playAgainButton?.destroy();
	  this.menu?.destroy();
	  this.blackBackground?.destroy();
	  this.gameOverImage?.destroy();
  
	  // 🔒 Kill Text object references to prevent update() from touching zombie objects
	  this.backlogTextValue = null;
	  this.backlogTextLabel = null;
	  this.scoreLabel = null;
	  this.latencyScoreText = null;
	  this.latencyHealthText = null;
	  this.robotTextBoxText = null;
	  this.robotTextBox = null;
	  this.roundTimerText = null;
	  this.highScoreLabel = null;
	  this.newHighScoreLabel = null;
	  this.playAgainButton = null;
	}
  
	restartLevel() {
	  if (this.IS_RESTARTING) return;
  
	  this.IS_RESTARTING = true;
	  this.IS_GAME_OVER = true;
  
	  // Stop spawning immediately
	  this.spawnTimer?.remove();
  
	  // Stop typing timers immediately (avoid them touching destroyed text)
	  this.robotTypingEvent?.remove();
	  this.robotTypingEvent = null;
	  this.robotCursorEvent?.remove();
	  this.robotCursorEvent = null;
  
	  // Defer restart one tick (lets current frame finish safely)
	  // SHUTDOWN will call destroySceneObjects()
	  this.time.delayedCall(0, () => {
		this.scene.restart();
	  });
	}
  
	getCurrentBacklogState() {
	  const t = this.phaseElapsed;
  
	  if (t < this.Phase_1_End) return {text: "LOW", color: "#00ff66"};
  
	  if (t < this.Phase_2_End) return {text: "MED", color: "#ffd500"};
  
	  if (t < this.Phase_3_End) return {text: "HIGH", color: "#ff3b3b"};
  
	  return {text: "EMPTY", color: "#888888"};
	}
	spawnPacketFromTube(tube) {
	  let packet = this.packetPool.find((p) => !p.active);
	  const type = Phaser.Math.RND.pick(this.packetTypes);
  
	  // 🔒 Guard: Check texture exists before using
	  if (!this.textures.exists(type.packet)) {
		console.warn("Missing packet texture:", type.packet);
		return;
	  }
  
	  if (!packet) {
		packet = this.add.image(0, 0, type.packet);
		packet.setScale(0.27).setDepth(2);
		this.packetPool.push(packet);
	  } else {
		packet.setTexture(type.packet);
	  }
  
	  packet.packetType = type;
	  packet.setActive(true );
	  packet.setVisible(true);
	  packet.x = tube.x;
	  packet.y = tube.y;
  
    // 🔥 CONSTANT VELOCITY (NO GRAVITY) — ricocheting data nodes
    const speed = Phaser.Math.Between(200, 360);
    const angle = Phaser.Math.FloatBetween(-0.6, 0.6);

    packet.vx = Math.cos(angle) * speed * tube.dir;
    packet.vy = Math.sin(angle) * speed;
    packet.rotationSpeed = Phaser.Math.FloatBetween(-2, 2);
	}
  
	spawnBadge(x, y) {
	  // ⛔ Do nothing if round is over
	  if (this.ROUND_ENDED) return;

	  this.updateLatencyScore(10);
  
	/* ===== SCORE SOUND ===== */
	const sfx = this.latencyScore % 2 === 0 ? this.game.soundSFX?.point_1 : this.game.soundSFX?.point_2;
	sfx?.play({
	  volume: 0.6,
	  rate: 1,
	});
  
	  let b = this.badgePool.find((e) => !e.active);
	  if (!b) {
		b = this.add.image(x, y, "score_badge_10").setDepth(10)
		this.badgePool.push(b);
	  }
  
	  b.setActive(true)
		.setVisible(true)
		.setPosition(x, y)
		.setScale(0.03)
		.setAlpha(1);
  
	  this.tweens.add({
		targets: b,
		y: y - 40,
		alpha: 0,
		duration: 500,
		onComplete: () => b.setActive(false).setVisible(false),
	  });
	}
  
	spawnExplosion(x, y, type) {

	  const sfx = this.latencyHealth % 2 === 0 ? this.game.soundSFX?.damage_1 : this.game.soundSFX?.damage_2;
		sfx?.play({
		  volume: 0.6,
		  rate: 1,
		});
	
	  this.playLatencyDamageEffect();
	  let boom = this.explosionPool.find((e) => !e.active);
  
	  // 🔒 Guard: Check texture exists before using
	  if (!this.textures.exists(type.explosion)) {
		console.warn("Missing explosion texture:", type.explosion);
		return;
	  }
  
	  if (!boom) {
		boom = this.add.image(x, y, type.explosion);
		boom.setDepth(4);
		this.explosionPool.push(boom);
	  } else {
		boom.setTexture(type.explosion);
	  }
  
	  boom.setActive(true);
	  boom.setVisible(true);
	  boom.setPosition(x, y);
	  boom.setScale(0.6);
	  boom.setAlpha(1);
  
	  this.tweens.add({
		targets: boom,
		scale: 1.3,
		alpha: 0,
		duration: 350,
		ease: "Quad.easeOut",
		onComplete: () => {
		  boom.setActive(false);
		  boom.setVisible(false);
		},
	  });
	}
  
	playLatencyDamageEffect() {
	  if (!this.latencyUI || !this.latencyScoreBar) return;
  
	  this.tweens.killTweensOf(this.latencyUI);
	  this.tweens.killTweensOf(this.latencyScoreBar);
  
	  // 🔴 flash fill
	  this.latencyScoreBar.setTint(0xff3b3b);
	  this.time.delayedCall(120, () => this.latencyScoreBar?.clearTint());
  
	  // 🔒 reset base transform
	  this.latencyUI.x = this.latencyUI.baseX;
	  this.latencyUI.y = this.latencyUI.baseY;
	  this.latencyUI.angle = this.latencyUI.baseAngle;
  
	  const jitterColors = [0xff3b3b, 0xff6666, 0xff9999];
	  let i = 0;
  
	  const jitter = this.time.addEvent({
		delay: 40,
		repeat: 3,
		callback: () => {
		  this.latencyScoreBar.setTint(jitterColors[i % jitterColors.length]);
		  i++;
		},
	  });
  
	  this.time.delayedCall(200, () => {
		jitter.remove();
		this.latencyScoreBar.clearTint();
	  });
  
	  // 📳 shake container (tiny)
	  this.tweens.add({
		targets: this.latencyUI,
		x: this.latencyUI.baseX + 4,
		duration: 40,
		yoyo: true,
		repeat: 2,
		ease: "Sine.easeInOut",
	  });
  
	  // if (this.sound.get("latency_hit")) {
	  //   this.sound.play("latency_hit", {volume: 0.25});
	  // }
	}
  
	update(time, delta) {
	  // Hard guard: prevent update from running if scene is inactive or restarting
	  if (!this.scene.isActive()) return;
	  if (this.IS_RESTARTING) return;
	  // 🔒 GLOBAL RENDER SAFETY
	  if (this.sys.isDestroyed || !this.sys.displayList) return;
	  // (packets should keep falling during game over)
  
	  // ✅ Increment scene-local phase timer ONLY when packets are active
	  // This ensures timer starts exactly when gameplay begins, not during intro
	  if (this.PACKETS_ACTIVE) {
		this.phaseElapsed += delta / 1000;
	  }
  
	  const dt = delta / 1000;
  
	  /* ===== PLAYER ===== */
	  let moving = false;

	  // Jump / flap (ground or air, rate-limited)
	  if (!this.PLAYER_LOCKED && this.jumpKey.isDown) {
		const now = time;

		if (now - this.lastJumpTime > this.JUMP_COOLDOWN) {
		  this.hero.vy = -this.JUMP_FORCE; // 🔥 BOOST UP
		  this.hero.isGrounded = false;
		  this.lastJumpTime = now;
		}
	  }

	  // Horizontal movement
	  if (!this.PLAYER_LOCKED) {
		if (this.cursors.left.isDown || this.keys.A.isDown) {
		  this.hero.x -= this.WORKER_SPEED * dt;
		  this.hero.dir = -1;
		  moving = true;
		} else if (this.cursors.right.isDown || this.keys.D.isDown) {
		  this.hero.x += this.WORKER_SPEED * dt;
		  this.hero.dir = 1;
		  moving = true;
		}
	  }

	  // Gravity
	  this.hero.vy += this.GRAVITY * dt;
	  this.hero.vy = Math.min(this.hero.vy, this.MAX_FALL_SPEED);
	  this.hero.y += this.hero.vy * dt;

	  // ⛔ Ceiling clamp (prevents flying off-screen)
	  if (this.hero.y <= this.WORKER_CEILING_Y) {
		this.hero.y = this.WORKER_CEILING_Y;
		this.hero.vy = 0;
	  }

	  // Ground collision
	  const groundY =
		this.scale.height -
		80 -
		this.hero.displayHeight / 2;

	  if (this.hero.y >= groundY) {
		this.hero.y = groundY;
		this.hero.vy = 0;
		this.hero.isGrounded = true;
	  }

	  // Clamp X
	  this.hero.x = Phaser.Math.Clamp(
		this.hero.x,
		50,
		this.scale.width - 50
	  );
  
	  this.hero.animTimer += delta;

	  // ✈️ Flying
	  if (!this.hero.isGrounded) {
		this.hero.setFrame(this.hero.dir === -1 ? 0 : 6);
		this.hero.animTimer = 0;
	  }
	  // 🚶 Walking
	  else if (moving && this.hero.animTimer > 120) {
		if (this.hero.dir === -1) {
		  // walk left: 1 ↔ 2
		  this.hero.setFrame(this.hero.frame.name === 1 ? 2 : 1);
		} else {
		  // walk right: 4 ↔ 5
		  this.hero.setFrame(this.hero.frame.name === 4 ? 5 : 4);
		}
		this.hero.animTimer = 0;
	  }
	  // 🧍 Idle
	  else if (!moving) {
		this.hero.setFrame(3);
	  }
  
	  /* ===== PACKETS ===== */
	  if (this.packetPool) {
		const left = 0;
		const right = this.scale.width;
		const top = 0;
		const bottom = this.scale.height;

		for (const p of this.packetPool) {
		  // 🔒 Bulletproof guard: Check texture and frame exist before rendering
		  if (!p || !p.active || !p.texture || !p.frame) continue;

		  // Move
		  p.x += p.vx * dt;
		  p.y += p.vy * dt;

		  // Rotate for a bit of life
		  p.rotation += p.rotationSpeed * dt;

		  // 🔁 BOUNCE OFF WALLS
		  if (p.x <= left || p.x >= right) {
			p.vx *= -1;
			p.x = Phaser.Math.Clamp(p.x, left + 4, right - 4);
		  }

		  if (p.y <= top || p.y >= bottom) {
			p.vy *= -1;
			p.y = Phaser.Math.Clamp(p.y, top + 4, bottom - 4);
		  }

		  // 🎯 COLLISION WITH HERO (ALWAYS DESPAWN)
		  if (
			Math.abs(p.x - this.hero.x) < 50 &&
			Math.abs(p.y - this.hero.y) < 60
		  ) {
			this.spawnBadge(this.hero.x, this.hero.y - 80);

			// 💥 ALWAYS DISAPPEAR
			p.setActive(false);
			p.setVisible(false);

			continue; // ⛔ stop processing this packet
		  }
		}
	  }
  
	  /* ===== ROBOT HOVER ===== */
	  this.robotHoverTime += delta;
	  this.robot.y =
		this.robot.baseY + Math.sin(this.robotHoverTime * 0.003) * 12;
  
	  // Safety check: only update if container exists and is active
	  if (this.robotTextBoxContainer?.active) {
		this.robotTextBoxContainer.y = this.robot.y + 120;
	  }
  
	  /* ===== ROBOT PHASE SWITCH ===== */
	  if (
		this.robotPhase === 0 &&
		this.latencyHealth >= this.MAX_LATENCY_HEALTH * 0.75
	  ) {
		this.robot.setFrame(2);
		this.robotPhase = 1;
	  } else if (
		this.robotPhase === 1 &&
		this.latencyHealth >= this.MAX_LATENCY_HEALTH
	  ) {
		this.robot.setFrame(1);
		this.robotPhase = 2;
	  }
  
	  // 🔒 Hard guard: Check Text object is valid (exists, has scene, has texture)
	  if (
		!this.backlogTextValue ||
		!this.backlogTextValue.scene ||
		!this.backlogTextValue.texture
	  ) {
		return;
	  }
  
	  const state = this.getCurrentBacklogState();
	  if (this.backlogTextValue.text !== state.text) {
		this.backlogTextValue.setText(state.text);
		this.backlogTextValue.setColor(state.color);
	  }
  
	  // ✅ Scene 3 ends only via timer, not phases
	  // (Phase-based levelSuccess removed for timer-based gameplay)
	}
  }
  /* END OF COMPILED CODE */
  