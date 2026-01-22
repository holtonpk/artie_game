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
  
class Scene1Tutorial extends Phaser.Scene {
	constructor() {
	  super("Scene1-Tutorial");
	}
  
	/* ======================================================
		 CREATE
	  ====================================================== */
	create() {
	  this.WORKER_SCALE = 0.6;
	  this.WORKER_SPEED = 800;
  
	  this.PLAYER_LOCKED = true;
	  this.activeTimers = [];
	  this.activeTextGate = null;
	  this.activeMoveGate = null;
  
	  /* ===== TUNABLES ===== */
	  this.latencyHealth = 0;
	  this.MAX_LATENCY_HEALTH = 10; // tutorial-friendly
	  this.LATENCY_SCORE_BAR_MAX_WIDTH_SCALE = 0.398;
  
	  /* ===== BACKGROUND ===== */
	  this.add.image(643, 355, "server-bg").setScale(0.96, 0.97).setDepth(1);
  
	  /* ===== TUBES ===== */
	  this.tubeImages = [
		this.add.image(1185, 191, "t_blue").setScale(0.64, 0.56),
		this.add.image(1237, 360, "t_yellow").setScale(0.6, 0.45),
		this.add.image(63, 360, "t_red").setScale(0.57, 0.46),
		this.add.image(70, 191, "t_teal").setScale(0.78, 0.56),
	  ];
	  this.tubeImages.forEach((t) => t.setDepth(2));
  
	  this.tubes = [
		{x: 1010, y: 185, dir: -1},
		{x: 1080, y: 355, dir: -1},
		{x: 280, y: 192, dir: 1},
		{x: 220, y: 363, dir: 1},
	  ];
  
	  /* ===== WORKER ===== */
	  const frameHeight = 393;
	  const groundOffset = 80;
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
  
	  /* ===== ROBOT ===== */
	  this.robot = this.add.sprite(640, 260, "robot_face_sprite", 0);
	  this.robot.setScale(0.3).setDepth(3);
	  this.robot.baseY = this.robot.y;
  
	  /* ===== ROBOT TEXT BOX CONTAINER ===== */
	  this.robotTextBoxContainer = this.add
		.container(640, 360)
		.setDepth(10)
		.setScale(0.3);
  
	  /* ===== LATENCY UI (SCENE 1 PARITY) ===== */
	  // background bar (bottom center)
	  this.latencyBarBg = this.add
		.image(this.scale.width / 2, this.scale.height + 65, "latency_bar")
		.setScale(0.4, 0.2)
		.setOrigin(0.5, 1)
		.setDepth(8)
		.setVisible(false);
  
	  // top-right mini bar (optional, matches Scene1)
	  this.latencyBarMini = this.add
		.image(970, -55, "latency_bar")
		.setScale(0.2, 0.2)
		.setOrigin(0, 0)
		.setDepth(8)
		.setVisible(false);
  
	  // latency label text
	  this.latencyTextLabel = this.add
		.image(this.scale.width / 2, this.scale.height - 53, "latency_text")
		.setScale(0.3, 0.3)
		.setOrigin(0.5, 0)
		.setDepth(10)
		.setVisible(false);
  
	  // latency score fill bar
	  this.latencyScoreBar = this.add
		.image(362, this.scale.height - 64, "latency_score_bar")
		.setScale(0, 0.32) // start empty
		.setOrigin(0, 0)
		.setDepth(9)
		.setVisible(false);
  
	  // ===== SCORE (TUTORIAL) =====
	  this.latencyScore = 0;
  
	  this.scoreLabel = this.add
		.text(1085, 42, "PIPELINE SCORE:", {
		  fontFamily: '"DotGothic16"',
		  fontSize: "24px",
		  color: "#ffffff",
		})
		.setOrigin(0.5, 0.5)
		.setDepth(10)
		.setVisible(false);
  
	  this.latencyScoreText = this.add
		.text(1190, 42, "0", {
		  fontFamily: '"DotGothic16"',
		  fontSize: "24px",
		  color: "#A4DDEB",
		})
		.setOrigin(0.5, 0.5)
		.setDepth(10)
		.setVisible(false);
  
	  /* ===== PACKET POOL ===== */
	  this.packetPool = [];
	  this.explosionPool = [];
	  this.badgePool = [];
  
	  /* ======================================================
		   SCRIPTED TUTORIAL SEQUENCE
		====================================================== */
	  this.sequence = new ScriptedSequence(this, [
		{
		  lockPlayer: false,
		  action: (next) => {
			this.showRobotTextBox(
			  "WELCOME OPERATOR.\nUSE ← → TO MOVE\nAND CATCH PACKETS."
			);
			this.showMovePrompt();
  
			// Require: typing finished + moved + 2s visible
			this.waitForMoveAndMinTime(2000, () => {
			  this.hideMovePrompt();
			  next();
			});
		  },
		},
  
		{
		  lockPlayer: false,
		  action: (next) => {
			this.hideMovePrompt();
			this.showRobotTextBox(
			  "PACKETS ENTER THE SYSTEM\nFROM THESE TUBES. DON'T LET THEM HIT THE GROUND!"
			);
			this.highlightTubes();
  
			this.waitForTextMinTime(3500, () => {
			  this.clearTubeHighlights();
			  next();
			});
		  },
		},
  
		{
		  lockPlayer: false,
		  action: (next) => {
			this.showRobotTextBox(
			  "IF PACKETS HIT THE GROUND,\nLATENCY WILL INCREASE. DON'T LET LATENCY GET TOO HIGH!"
			);
  
			this.showLatencyUI();
  
			this.waitForTextMinTime(3500, () => {
			  next();
			});
		  },
		},
  
		{
		  lockPlayer: false,
		  action: (next) => {
			this.showRobotTextBox("Get ready to catch the \npackets!");
			this.waitForTextMinTime(2000, () => {
			  this.hideRobotTextBox();
			  next();
			});
		  },
		},
  
		{
		  lockPlayer: false,
		  action: (next) => {
			this.spawnTutorialPackets(5, () => {
			  next();
			});
		  },
		},
  
		{
		  lockPlayer: true,
		  action: (next) => {
			console.log("GOOD WORK.\n\nREAL TRAFFIC WILL BE FASTER.");
			this.showRobotTextBox("GOOD WORK.\n\nREAL TRAFFIC WILL BE FASTER.");
  
			this.waitForTextMinTime(2000, next);
		  },
		},
  
		{
		  action: () => {
			this.markTutorialCompleted("scene1_tutorial_complete");
			this.cleanupScene();
			this.scene.start("Scene1");
		  },
		},
	  ]);
  
	  this.sequence.start();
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

	/* ======================================================
		 ROBOT TEXT (SCENE 1 IDENTICAL)
	  ====================================================== */
	showRobotTextBox(fullText) {
	  // Ensure no zombie typing sound survives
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

	  this.startRobotTypingSound();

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
		this.stopRobotTypingSound();
	  };
	  this.input.once("pointerdown", this.skipTypingHandler);
	}
  
	/* ======================================================
		 HIDE ROBOT TEXT BOX
	  ====================================================== */
	hideRobotTextBox() {
	  // cancel any active text gate
	  if (this.activeTextGate) {
		this.events.off("update", this.activeTextGate);
		this.activeTextGate = null;
	  }
  
	  // cancel any active move gate
	  if (this.activeMoveGate) {
		this.events.off("update", this.activeMoveGate);
		this.activeMoveGate = null;
	  }
  
	  // Stop typing timers
	  this.robotTypingEvent?.remove();
	  this.robotTypingEvent = null;
  
	  this.robotCursorEvent?.remove();
	  this.robotCursorEvent = null;
  
	  // Remove click-to-skip handler
	  if (this.skipTypingHandler) {
		this.input.off("pointerdown", this.skipTypingHandler);
		this.skipTypingHandler = null;
	  }
  
	  // Destroy visuals
	  this.robotTextBoxText?.destroy();
	  this.robotTextBox?.destroy();
  
	  this.robotTextBoxText = null;
	  this.robotTextBox = null;
  
	  // Clear container (safe even if already empty)
	  this.robotTextBoxContainer?.removeAll();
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

	/* ======================================================
		 LATENCY UI HELPERS
	  ====================================================== */
	showLatencyUI() {
	  this.latencyBarBg?.setVisible(true);
	  this.latencyBarMini?.setVisible(true);
	  this.latencyTextLabel?.setVisible(true);
	  this.latencyScoreBar?.setVisible(true);
  
	  this.scoreLabel?.setVisible(true);
	  this.latencyScoreText?.setVisible(true);
  
	  // optional: show a little fill so users understand it
	  this.latencyScoreBar.setScale(0.15, 0.32);
	}
  
	hideLatencyUI() {
	  this.latencyBarBg?.setVisible(false);
	  this.latencyBarMini?.setVisible(false);
	  this.latencyTextLabel?.setVisible(false);
	  this.latencyScoreBar?.setVisible(false);
	}
  
	/* ======================================================
		 LATENCY HEALTH
	  ====================================================== */
	updateLatencyHealth(delta) {
	  this.latencyHealth = Math.max(0, this.latencyHealth + delta);
  
	  const pct = this.latencyHealth / this.MAX_LATENCY_HEALTH;
	  this.latencyScoreBar.scaleX =
		Phaser.Math.Clamp(pct, 0, 1) * this.LATENCY_SCORE_BAR_MAX_WIDTH_SCALE;
	}
  
	/* ======================================================
		 EXPLOSION
	  ====================================================== */
	spawnExplosion(x, y) {
	  let boom = this.explosionPool.find((e) => !e.active);

	  
// this should alternate between damage_1 and damage_2

	  const sfx = this.latencyHealth % 2 === 0 ? this.game.soundSFX?.damage_1 : this.game.soundSFX?.damage_2;
	  sfx?.play({
		volume: 0.6,
		rate: 1,
	  });
  
	  if (!boom) {
		boom = this.add.image(x, y, "explosion_blue").setDepth(4);
		this.explosionPool.push(boom);
	  }
  
	  boom
		.setActive(true)
		.setVisible(true)
		.setPosition(x, y)
		.setScale(0.6)
		.setAlpha(1);
  
	  this.tweens.add({
		targets: boom,
		scale: 1.3,
		alpha: 0,
		duration: 350,
		ease: "Quad.easeOut",
		onComplete: () => boom.setActive(false).setVisible(false),
	  });
  
	  this.updateLatencyHealth(1);
	}
  
	/* ======================================================
		 SCORE BADGE
	  ====================================================== */
	spawnBadge(x, y) {
	  this.latencyScore += 1;
	  const sfx = this.latencyScore % 2 === 0 ? this.game.soundSFX?.point_1 : this.game.soundSFX?.point_2;
	  sfx?.play({
		volume: 0.6,
		rate: 1,
	  });
	  this.latencyScoreText.setText(this.latencyScore.toString());
  
	  let b = this.badgePool.find((e) => !e.active);
	  if (!b) {
		b = this.add.image(x, y, "score_badge").setDepth(10);
		this.badgePool.push(b);
	  }
  
	  b.setActive(true)
		.setVisible(true)
		.setPosition(x, y)
		.setScale(0.5)
		.setAlpha(1);
  
	  this.tweens.add({
		targets: b,
		y: y - 40,
		alpha: 0,
		duration: 500,
		onComplete: () => b.setActive(false).setVisible(false),
	  });
	}
  
	/* ======================================================
		 INPUT GATE
	  ====================================================== */
	waitForArrowKey(onContinue) {
	  const handler = () => {
		this.input.keyboard.off("keydown-RIGHT", handler);
		this.input.keyboard.off("keydown-LEFT", handler);
		onContinue();
	  };
  
	  this.input.keyboard.on("keydown-RIGHT", handler);
	  this.input.keyboard.on("keydown-LEFT", handler);
	}
  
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
		 DUAL-CONDITION GATE (TYPING + MOVEMENT + MIN TIME)
	  ====================================================== */
	waitForMoveAndMinTime(minVisibleMs, onContinue) {
	  // cancel any previous move gate
	  if (this.activeMoveGate) {
		this.events.off("update", this.activeMoveGate);
		this.activeMoveGate = null;
	  }
  
	  let moved = false;
	  let typingDoneAt = null;
	  let finished = false;
  
	  const left = this.cursors.left;
	  const right = this.cursors.right;
	  const a = this.keys.A;
	  const d = this.keys.D;
  
	  const updateCheck = () => {
		if (finished) return;
  
		if (!moved && (left.isDown || right.isDown || a.isDown || d.isDown)) {
		  moved = true;
		}
  
		if (this.robotTypingFinished && typingDoneAt === null) {
		  typingDoneAt = this.time.now;
		}
  
		if (
		  moved &&
		  typingDoneAt !== null &&
		  this.time.now - typingDoneAt >= minVisibleMs
		) {
		  finished = true;
		  this.events.off("update", updateCheck);
		  this.activeMoveGate = null;
		  onContinue();
		}
	  };
  
	  this.activeMoveGate = updateCheck;
	  this.events.on("update", updateCheck);
	}
  
	/* ======================================================
		 VISUAL PROMPTS
	  ====================================================== */
	showMovePrompt() {
	  this.movePrompt = this.add
		.text(640, 650, "←   MOVE   →", {
		  fontFamily: '"DotGothic16"',
		  fontSize: "28px",
		  color: "#ffffff",
		})
		.setOrigin(0.5)
		.setDepth(12);
  
	  this.tweens.add({
		targets: this.movePrompt,
		alpha: 0.4,
		duration: 600,
		yoyo: true,
		repeat: -1,
	  });
	}
  
	hideMovePrompt() {
	  this.movePrompt?.destroy();
	}
  
	/* ======================================================
		 TUBE HIGHLIGHT
	  ====================================================== */
	highlightTubes() {
	  this.tubeTweens = [];
  
	  this.tubeImages.forEach((tube) => {
		tube.setTint(0x88ccff);
		const t = this.tweens.add({
		  targets: tube,
		  alpha: 0.5,
		  yoyo: true,
		  repeat: -1,
		  duration: 500,
		});
		this.tubeTweens.push(t);
	  });
	}
  
	clearTubeHighlights() {
	  this.tubeTweens?.forEach((t) => t.stop());
	  this.tubeImages.forEach((tube) => {
		tube.clearTint();
		tube.setAlpha(1);
	  });
	}
  
	/* ======================================================
		 TUTORIAL PACKETS
	  ====================================================== */
	spawnTutorialPackets(count, onComplete) {
	  let spawned = 0;
  
	  const timer = this.time.addEvent({
		delay: 1000,
		loop: true,
		callback: () => {
		  const tube = Phaser.Math.RND.pick(this.tubes);
		  this.spawnGhostPacket(tube);
  
		  spawned++;
  
		  if (spawned >= count) {
			timer.remove();
			setTimeout(() => {
			  onComplete?.();
			}, 2000);
		  }
		},
	  });
  
	  this.activeTimers.push(timer);
	}
  
	spawnGhostPacket(tube) {
	  const p = this.add
		.image(tube.x, tube.y, "packet_blue")
		.setScale(0.4)
		.setDepth(2);
  
	  p.vx = 260 * tube.dir;
	  p.vy = -180;
	  p.gravity = 1100;
	  p.resolved = false;
  
	  this.packetPool.push(p);
	}
  
	/* ======================================================
		 UPDATE
	  ====================================================== */
	update(_, delta) {
	  const dt = delta / 1000;
  
	  /* ===== PLAYER ===== */
	  let moving = false;
  
	  if (!this.PLAYER_LOCKED) {
		if (this.cursors.left.isDown || this.keys.A.isDown) {
		  this.worker.x -= this.WORKER_SPEED * dt;
		  this.worker.dir = -1;
		  moving = true;
		} else if (this.cursors.right.isDown || this.keys.D.isDown) {
		  this.worker.x += this.WORKER_SPEED * dt;
		  this.worker.dir = 1;
		  moving = true;
		}
	  }
  
	  // Clamp position
	  this.worker.x = Phaser.Math.Clamp(this.worker.x, 50, 1230);
  
	  // ===== FRAME ANIMATION (IDENTICAL TO SCENE1) =====
	  this.worker.animTimer += delta;
	  const frame = Number(this.worker.frame.name);
  
	  if (moving) {
		if (this.worker.dir === -1 && this.worker.animTimer > 100) {
		  this.worker.setFrame(frame === 0 ? 1 : 0);
		  this.worker.animTimer = 0;
		} else if (this.worker.dir === 1 && this.worker.animTimer > 100) {
		  this.worker.setFrame(frame === 3 ? 4 : 3);
		  this.worker.animTimer = 0;
		}
	  } else {
		this.worker.setFrame(2); // idle
	  }
  
	  const groundY = this.worker.y + this.worker.displayHeight / 2;
  
	  this.packetPool.forEach((p) => {
		if (!p || p.resolved) return;
  
		p.vy += p.gravity * dt;
		p.x += p.vx * dt;
		p.y += p.vy * dt;
  
		// CAUGHT
		if (
		  Math.abs(p.x - this.worker.x) < 50 &&
		  Math.abs(p.y - this.worker.y) < 60
		) {
		  p.resolved = true;
		  this.spawnBadge(this.worker.x, this.worker.y - 80);
		  p.destroy();
		}
  
		// HIT GROUND
		else if (p.y > groundY) {
		  p.resolved = true;
		  this.spawnExplosion(p.x, groundY);
		  p.destroy();
		}
	  });
  
	  this.robot.y = this.robot.baseY + Math.sin(this.time.now * 0.003) * 12;
	  this.robotTextBoxContainer.y = this.robot.y + 120;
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
  