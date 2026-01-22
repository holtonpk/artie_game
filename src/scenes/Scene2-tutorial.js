/* START OF COMPILED CODE */
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */


/* ======================================================
   GENERIC SCRIPTED SEQUENCE
====================================================== */
class ScriptedSequence {
	constructor(scene, steps = []) {
	  this.scene = scene;
	  this.steps = steps;
	  this.index = 0;
	}
  
	start() {
	  this.run();
	}
  
	run() {
	  if (this.index >= this.steps.length) return;
  
	  const step = this.steps[this.index];
  
	  if (step.lockPlayer !== undefined) {
		this.scene.PLAYER_LOCKED = step.lockPlayer;
	  }
  
	  step.action?.(() => {
		this.index++;
		this.run();
	  });
	}
  }

class Scene2Tutorial extends Phaser.Scene {
	constructor() {
	  super("Scene2-Tutorial");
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
  
	  // Background bar
	  this.latencyBar = this.add
		.image(this.scale.width / 2, this.scale.height + 65, "latency_bar")
		.setScale(0.4, 0.2)
		.setOrigin(0.5, 1);
  
	  this.add
		.image(970, -55, "latency_bar")
		.setScale(0.2, 0.2)
		.setDepth(8)
		.setOrigin(0, 0);
  
	  // Text label
	  this.latencyScoreBarText = this.add
		.image(this.scale.width / 2, this.scale.height - 53, "latency_text")
		.setScale(0.3, 0.3)
		.setOrigin(0.5, 0);
  
	  // Note: latencyScoreBar will be added in create() after it's created
  
	  this.events.emit("scene-awake");
	}
  
	create() {
	  /* ======================================================
		 IMMEDIATE TUTORIAL START (NO INTRO GATE)
	  ====================================================== */

	  this.TUTORIAL_STARTED = true;

	  // Initial state
	  this.PLAYER_LOCKED = true;
	  this.PACKETS_ACTIVE = false;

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
		"worker_sprite",
		"robot_face_sprite",
		"packet_blue",
		"packet_red",
		"packet_purple",
		"packet_yellow",
		"explosion_blue",
		"explosion_red",
		"explosion_purple",
		"explosion_yellow",
		"score_badge",
	  ];
	  const missingTextures = requiredTextures.filter(
		(k) => !this.textures.exists(k)
	  );
	  if (missingTextures.length > 0) {
		console.error("Missing textures:", missingTextures);
	  }
  
	  /* ===== TIMER TRACKING ===== */
	  this.activeTimers = [];
  
	 
  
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
  

		},
	  });
  
	  /* ===== CHARACTER TOGGLES ===== */
	  this.ENABLE_WIZARD = true;
	  this.ENABLE_HACKER = true;
  
	  /* ===== TUNABLES ===== */
	  this.WORKER_SCALE = 0.6;
	  this.WORKER_SPEED = 800;
  
	  this.WIZARD_SPEED = 300;
	  this.WIZARD_REACTION = 100;
	  this.WIZARD_MIN_X = 20;
	  this.WIZARD_MAX_X = 640;
  
	  this.HACKER_SPEED = 340;
	  this.HACKER_REACTION = 180;
	  this.HACKER_MIN_X = 540;
	  this.HACKER_MAX_X = 1250;
  
  
	  // ✅ SCENE-LOCAL PHASE TIMER - Immune to global clock, tutorials, pauses
	  this.phaseElapsed = 0;
	  this.LEVEL_COMPLETED = false;
  
	  this.MAX_LATENCY_HEALTH = 70;
	  // this.MAX_LATENCY_HEALTH = 1;
  
	  this.IS_GAME_OVER = false;
	  this.IS_RESTARTING = false;
	  
  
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

	  // Build scene visuals immediately
	  this.startActualTutorial();
	}

	startActualTutorial() {
	  // Build scene visuals now
	  this.editorCreate();

	  // Score fill (will be added to container)
	  this.latencyScoreBar = this.add
		.image(362, this.scale.height - 64, "latency_score_bar")
		.setScale(0, 0.32)
		.setOrigin(0, 0);
  
	  // Add all latency UI elements to container
	  this.latencyUI.add([
		this.latencyBar,
		this.latencyScoreBar,
		this.latencyScoreBarText,
	  ]);
  
	  // ✅ Cache base transform (prevents drift during shake effects)
	  this.latencyUI.baseX = this.latencyUI.x;
	  this.latencyUI.baseY = this.latencyUI.y;
	  this.latencyUI.baseAngle = 0;
    
	 
  
	  /* ===== WORKER ===== */
	  const frameHeight = 393;
	  const groundOffset = 80;
	  const groundY =
		this.scale.height - groundOffset - (frameHeight * this.WORKER_SCALE) / 2;
  
	  const workerY =
		this.scale.height - groundOffset - (frameHeight * this.WORKER_SCALE) / 2;
  
	  this.worker = this.add.sprite(
		this.scale.width / 2,
		workerY,
		"worker_sprite",
		2
	  );
	  this.worker.setScale(this.WORKER_SCALE).setDepth(5);
	  this.worker.animTimer = 0;
	  this.worker.dir = 1;
  
	  this.cursors = this.input.keyboard.createCursorKeys();
	  this.keys = this.input.keyboard.addKeys("A,D");
  
	  /* ===== WIZARD ===== */
	  if (this.ENABLE_WIZARD) {
		this.wizard = this.add.sprite(450, groundY, "Wizard_sprite", 2);
		this.wizard.setScale(this.WORKER_SCALE).setDepth(4);
		this.wizard.animTimer = 0;
		this.wizard.dir = -1;
		this.wizard.target = null;
		this.wizard.nextThink = 0;
	  }
  
	  /* ===== HACKER ===== */
	  if (this.ENABLE_HACKER) {
		this.hacker = this.add.sprite(850, groundY, "Hacker_sprite", 2);
		this.hacker.setScale(this.WORKER_SCALE).setDepth(4);
		this.hacker.animTimer = 0;
		this.hacker.dir = 1;
		this.hacker.target = null;
		this.hacker.nextThink = 0;
	  }
  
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
  	

/* ======================================================
	   SCRIPTED TUTORIAL SEQUENCE
	====================================================== */
	  this.sequence = new ScriptedSequence(this, [
			{
			  lockPlayer: false,
			  action: (next) => {
				this.showRobotTextBox(
				  "YOUR ENGINEERING TEAM HAS GROWN. YOU ARE NOW THE TEAM LEADER."
				);
				this.waitForTextMinTime(2000, next);
			  },
			},
			{
			  lockPlayer: true,
			  action: (next) => {

				this.showRobotTextBox("THE DISTRIBUTED SYSTEMS ENG AND THE PLATFORM ENG WILL HELP YOU MANAGE THE SYSTEM");
	  
				this.waitForTextMinTime(2000, next);
			  },
			},

			{
				lockPlayer: true,
				action: (next) => {
  
				  this.showRobotTextBox("THERE WILL BE MUCH MORE TO MANAGE. GOOD LUCK!");
		
				  this.waitForTextMinTime(2000, next);
				},
			  },
	  
			{
			  action: () => {
				this.markTutorialCompleted("scene2_tutorial_complete");
				this.cleanupScene();
				this.scene.start("Scene2");
			  },
			},
		  ]);
	  
	  // Start scripted tutorial
	  this.sequence.start();
	}
  
	// unified clock: simNow in record mode, real time otherwise
	nowMS() {
	  return this.RENDER_MODE ? this.simNow : this.time.now;
	}
  
	/* ===== STEPPED DIFFICULTY CURVE ===== */
	/* ======================================================
		 GENERIC TEXT MIN TIME GATE (TYPING + MIN VISIBLE TIME)
	  ====================================================== */
	waitForTextMinTime(minMs, onContinue) {
	  // cancel any previous gate
	  if (this.activeTextGate) {
		this.events.off("update", this.activeTextGate);
		this.activeTextGate = null;
	  }
  
	  let typingDoneAt = null;
	  let finished = false;
  
	  const check = () => {
		if (finished) return;
  
		// latch typing completion time
		if (this.robotTypingFinished && typingDoneAt === null) {
		  typingDoneAt = this.time.now;
		}
  
		// enforce minimum visible time
		if (typingDoneAt !== null && this.time.now - typingDoneAt >= minMs) {
		  finished = true;
		  this.events.off("update", check);
		  this.activeTextGate = null;
		  onContinue();
		}
	  };
  
	  this.activeTextGate = check;
	  this.events.on("update", check);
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
		this.stopRobotTypingSound();
		const isSuccess = fullText.startsWith("SUCCESS");
	
		this.robotTypingFinished = false;
	
		this.robotTypingEvent?.remove();
		this.robotTypingEvent = null;
	
		this.robotCursorEvent?.remove();
		this.robotCursorEvent = null;
	
		if (this.skipTypingHandler) {
		  this.input.off("pointerdown", this.skipTypingHandler);
		  this.skipTypingHandler = null;
		}
	
		this.robotTextBoxText?.destroy();
		this.robotTextBox?.destroy();
		this.robotTextBoxText = null;
		this.robotTextBox = null;
	
		this.robotTextBox = this.add.image(0, 0, "robot_text_box");
		this.robotTextBox.setOrigin(0.5, 0.5);
	
		const padding = 40;
		const boxWidth = this.robotTextBox.width - padding * 2;
		const boxHeight = this.robotTextBox.height - padding * 2;
	
		this.robotTextBoxText = this.add.text(-boxWidth / 2, -boxHeight / 2, "", {
		  fontFamily: '"PixelOperator-Bold"',
		  fontSize: "66px",
		  color: "#ffffff",
		  align: "left",
		  lineSpacing: 16,
		  wordWrap: {width: boxWidth},
		});
		this.robotTextBoxText.setOrigin(0, 0);
	
		this.robotTextBoxContainer.add([this.robotTextBox, this.robotTextBoxText]);
	
		let charIndex = 0;
		let cursorVisible = true;
	
		this.robotCursorEvent = this.time.addEvent({
		  delay: 400,
		  loop: true,
		  callback: () => {
			if (!this.robotTextBoxText?.scene) return;
			cursorVisible = !cursorVisible;
			const base = this.robotTextBoxText.text.replace(/\|$/, "");
			this.robotTextBoxText.setText(base + (cursorVisible ? "|" : ""));
		  },
		});
		this.activeTimers.push(this.robotCursorEvent);
		if (!disableSound) {
			this.startRobotTypingSound();
		  }
	
		this.robotTypingEvent = this.time.addEvent({
		  delay: isSuccess ? 12 : Phaser.Math.Between(20, 50),
		  loop: true,
		  callback: () => {
			if (!this.robotTextBoxText?.scene) return;
	
			let current = this.robotTextBoxText.text.replace(/\|$/, "");
			current += fullText[charIndex];
			this.robotTextBoxText.setText(current);
	
			charIndex++;
	
			const h = this.robotTextBoxText.height;
			if (h > boxHeight) {
			  this.robotTextBoxText.setScale(boxHeight / h);
			}
	
			if (charIndex >= fullText.length) {
			  this.robotTypingEvent.remove();
			  this.robotTypingEvent = null;
			  this.robotTypingFinished = true;
			  this.stopRobotTypingSound();
			}
		  },
		});
		this.activeTimers.push(this.robotTypingEvent);
	
		this.skipTypingHandler = () => {
		  this.robotTypingEvent?.remove();
		  this.robotTypingEvent = null;
		  if (this.robotTextBoxText?.scene) {
			this.robotTextBoxText.setText(fullText);
		  }
		  this.robotTypingFinished = true;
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
  
	startLevelIntro() {
	  this.PLAYER_LOCKED = true;
  
	  this.robotTextBoxContainer.removeAll(true);
	  this.robotTextBoxContainer.setVisible(true);
	  this.robotTextBoxContainer.setAlpha(1);
	  this.robotTextBoxContainer.setDepth(20);
  
	  // Create textbox ONCE
	  this.showRobotTextBox("");
  
	  // 🔒 STOP typing + cursor immediately
	  this.robotTypingEvent?.remove();
	  this.robotCursorEvent?.remove();
	  this.robotTypingEvent = null;
	  this.robotCursorEvent = null;
  
	  const textObj = this.robotTextBoxText;
  
	  // ✅ Set LEVEL 2 instantly
	  textObj.setText("LEVEL 2: ");
  
	  const steps = ["READY,", " SET,", " GO!"];
	  let i = 0;
  
	  const appendNext = () => {
		if (!this.scene.isActive()) return;
  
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
			},
		  });
		  return;
		}
  
		const value = steps[i];
		textObj.setText(textObj.text + "" + value);
  
		if (value === "BEGIN") {
		  this.cameras.main.shake(200, 0.003);
		  this.sound.get("robot_confirm") &&
			this.sound.play("robot_confirm", {volume: 0.4});
		}
  
		i++;
  
		const timer = this.time.delayedCall(
		  value === "BEGIN" ? 700 : 1000,
		  appendNext
		);
		this.activeTimers?.push(timer);
	  };
  
	  // Start countdown AFTER LEVEL 2 is visible
	  this.time.delayedCall(800, appendNext);
	}
  

  
	update(time, delta) {
	  // ⛔ Do nothing until tutorial actually starts
	  if (!this.TUTORIAL_STARTED) return;

	  /* ===== ROBOT HOVER ===== */
	  if (!this.robot) return;

	  this.robotHoverTime += delta;
	  this.robot.y =
		this.robot.baseY + Math.sin(this.robotHoverTime * 0.003) * 12;
  
	  // Safety check: only update if container exists and is active
	  if (this.robotTextBoxContainer?.active) {
		this.robotTextBoxContainer.y = this.robot.y + 120;
	  }
  
	 
	}

	/* ======================================================
		 CLEANUP
	  ====================================================== */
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
	
		// Clear container children (don't destroy container)
		this.robotTextBoxContainer?.removeAll();
	
		// Remove keyboard listeners added by tutorial
		this.input.keyboard.removeAllListeners();
	  }
  }
  /* END OF COMPILED CODE */
  