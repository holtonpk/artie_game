/* START OF COMPILED CODE */
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

class Scene2 extends Phaser.Scene {
  constructor() {
    super("Scene2");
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

    this.editorCreate();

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

        // ✅ START INTRO ONLY AFTER FONT IS READY
        this.startLevelIntro();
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

    this.Phase_1_End = 15;
    this.Phase_2_End = 39;
    this.Phase_3_End = 45;

    this.phase_1_spawn_rate = 2;
    this.phase_2_spawn_rate = 8;
    this.phase_3_spawn_rate = 12;

    // ✅ SCENE-LOCAL PHASE TIMER - Immune to global clock, tutorials, pauses
    this.phaseElapsed = 0;
    this.LEVEL_COMPLETED = false;

    this.MAX_LATENCY_HEALTH = 70;
    // this.MAX_LATENCY_HEALTH = 1;

    this.IS_GAME_OVER = false;
    this.IS_RESTARTING = false;
    this.PLAYER_LOCKED = false;
    this.PACKETS_ACTIVE = false; // ⛔ Gate packet spawning until intro completes
    this.SUCCESS_TIMER_STARTED = false;
    /* ===== PACKET TYPES ===== */
    this.packetTypes = [
      {packet: "packet_blue", explosion: "explosion_blue"},
      {packet: "packet_red", explosion: "explosion_red"},
      {packet: "packet_purple", explosion: "explosion_purple"},
      {packet: "packet_yellow", explosion: "explosion_yellow"},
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

    this.latencyScoreText = this.add
      .text(1190, 42, this.latencyScore.toString(), {
        fontFamily: '"DotGothic16"',
        fontSize: "24px",
        color: "#A4DDEB",
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10);

   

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

    /* ===== AUTOMATIC DESTRUCTION ON SHUTDOWN ===== */
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.destroySceneObjects();
    });

    // ✅ Intro will start after WebFont.load completes (see WebFont.load block above)
  }

  // unified clock: simNow in record mode, real time otherwise
  nowMS() {
    return this.RENDER_MODE ? this.simNow : this.time.now;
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

    // ✅ SAVE SCORE (Scene2)
    this.saveSceneScore("Scene2", this.latencyScore);

    this.robot.setFrame(0);

    // Stop spawning immediately
    this.spawnTimer?.remove();

    // 🔔 IMMEDIATE feedback - show success message right away
    this.showRobotTextBox(
      "SUCCESS!\nYOU KEPT LATENCY LOW\nAND THE PIPELINE RUNNING."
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

    // ✅ Set LEVEL 2 instantly
    textObj.setText("LEVEL 2: ");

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

  updateLatencyScore(delta) {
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

  didPlayerWin() {
    return this.LEVEL_COMPLETED && !this.IS_GAME_OVER;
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
  
      // ✅ Always save score on win (last successful run per scene)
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

  showMenu() {
    const didWin = this.didPlayerWin?.() ?? this.LEVEL_COMPLETED;

    /* ===== BACKDROP ===== */
    this.blackBackground = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x000000)
      .setOrigin(0, 0)
      .setAlpha(0.5)
      .setDepth(20);

    this.menu = this.add
      .image(this.scale.width / 2, this.scale.height / 2, "menu_backdrop")
      .setScale(1, 0.8)
      .setDepth(21)
      .setOrigin(0.5);

    /* ===== SCORE ===== */
    this.menuScoreLabel = this.add
      .text(
        this.scale.width / 2,
        this.scale.height - 430,
        `PIPELINE SCORE: ${this.latencyScore}`,
        {
          fontFamily: '"DotGothic16"',
          fontSize: "32px",
          color: "#ffffff",
        }
      )
      .setOrigin(0.5)
      .setDepth(22);

    /* ===== CONDITIONAL BUTTON ===== */

    if (didWin) {
      // ✅ NEXT LEVEL ONLY
      this.nextLevelButton = this.add
        .sprite(
          this.scale.width / 2,
          this.scale.height / 2 + 20,
          "play_menu_buttons_sprite",
          0 // Next level frame
        )
        .setScale(1, 0.8)
        .setDepth(22)
        .setOrigin(0.5);

      this.makeButton(this.nextLevelButton, () => {
        this.cleanupScene();

        const didScene3Tutorial = this.hasCompletedTutorial(
          "scene3_tutorial_complete"
        );

        if (didScene3Tutorial) {
          this.scene.start("Scene3");
        } else {
          this.scene.start("Scene3-Tutorial");
        }
      });
    } else {
      // 🔁 RESTART ONLY
      this.tryAgainButton = this.add
        .sprite(
          this.scale.width / 2,
          this.scale.height / 2 + 20,
          "play_menu_buttons_sprite",
          1 // Try again frame
        )
        .setScale(1, 0.8)
        .setDepth(22)
        .setOrigin(0.5);

      this.makeButton(this.tryAgainButton, () => {
        this.restartLevel();
      });
    }
  }

  updateLatencyHealth(delta) {
    if (this.latencyHealth + delta >= this.MAX_LATENCY_HEALTH) {
      this.gameOver();
    }

    const newHealth = this.latencyHealth + delta;

    this.latencyHealth = Math.max(0, newHealth);

    // when the latency health is at the max, the latency score bar will be at the max width
    const healthPercent = this.latencyHealth / this.MAX_LATENCY_HEALTH;

    this.latencyScoreBar.scaleX =
      Phaser.Math.Clamp(healthPercent, 0, 1) *
      this.LATENCY_SCORE_BAR_MAX_WIDTH_SCALE;

  
  }

  gameOver() {
    if (this.IS_GAME_OVER) return;
    this.IS_GAME_OVER = true;
    this.spawnTimer?.remove();

    // 🔒 Lock player movement immediately
    this.PLAYER_LOCKED = true;

    // Hard stop movement
    this.worker.animTimer = 0;
    this.worker.setFrame(2);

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
      "SEARCHING... SEARCHING...\nAI AGENT: DATA STALE. CANNOT\nPROCEED WITH ACTION."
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
    this.nextLevelButton?.setVisible(false);
    this.tryAgainButton?.setVisible(false);
    this.menu?.setVisible(false);
    this.blackBackground?.setVisible(false);
    this.gameOverImage?.setVisible(false);

    // Hide robot textbox (don't destroy - it's used in update)
    this.robotTextBoxContainer?.setVisible(false);
    this.robotTextBoxContainer?.removeAll(); // remove children but don't destroy container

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
    this.nextLevelButton?.destroy();
    this.tryAgainButton?.destroy();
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
      packet.setScale(0.4).setDepth(2);
      this.packetPool.push(packet);
    } else {
      packet.setTexture(type.packet);
    }

    packet.packetType = type;
    packet.setActive(true);
    packet.setVisible(true);
    packet.x = tube.x;
    packet.y = tube.y;

    const power = Phaser.Math.FloatBetween(0.8, 1.3);
    packet.vx = Phaser.Math.Between(220, 360) * power * tube.dir;
    packet.vy = Phaser.Math.Between(-80, -220) * power;
    packet.gravity = Phaser.Math.Between(900, 1300);
    packet.rotationSpeed = Phaser.Math.FloatBetween(-4, 4);
  }

  spawnBadge(x, y) {
    this.updateLatencyScore(1);
      /* ===== SCORE SOUND ===== */
  const sfx = this.latencyScore % 2 === 0 ? this.game.soundSFX?.point_1 : this.game.soundSFX?.point_2;
  sfx?.play({
    volume: 0.6,
    rate: 1,
  });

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

  findTargetPacketInZone(minX, maxX, seekerY) {
    let best = null;
    let bestDist = 999999;

    for (const p of this.packetPool) {
      if (!p.active) continue;
      if (p.y > seekerY - 40) continue;
      if (p.x < minX || p.x > maxX) continue;

      const d = Math.abs(p.x - (minX + maxX) * 0.5) + (seekerY - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }

    return Math.random() < 0.7 ? best : null;
  }

  aiThink(char, reaction, minX, maxX) {
    const now = this.nowMS();
    if (now > char.nextThink) {
      char.nextThink = now + reaction;
      char.target = this.findTargetPacketInZone(minX, maxX, char.y);
    }
  }

  runAI(char, speed, minX, maxX, delta) {
    if (!char) return;

    if (char.target) {
      const dx = char.target.x - char.x;
      if (Math.abs(dx) > 30) {
        char.dir = Math.sign(dx);
        char.x += char.dir * speed * (delta / 1000);
      }
    }

    char.x = Phaser.Math.Clamp(char.x, minX, maxX);

    char.animTimer += delta;
    if (char.target && char.animTimer > 140) {
      char.setFrame(
        char.dir === -1
          ? char.frame.name == 0
            ? 1
            : 0
          : char.frame.name == 3
          ? 4
          : 3
      );
      char.animTimer = 0;
    }
    if (!char.target) char.setFrame(2);
  }

  spawnExplosion(x, y, type) {
    this.updateLatencyHealth(1);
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

    // Kill previous tweens cleanly
    this.tweens.killTweensOf(this.latencyUI);
    this.tweens.killTweensOf(this.latencyScoreBar);

    // 🔴 FLASH RED (only the fill)
    this.latencyScoreBar.setTint(0xff3b3b);

    this.time.delayedCall(120, () => {
      if (this.latencyScoreBar) {
        this.latencyScoreBar.clearTint();
      }
    });

    // 🔒 HARD RESET to base transform (prevents drift)
    this.latencyUI.x = this.latencyUI.baseX;
    this.latencyUI.y = this.latencyUI.baseY;
    this.latencyUI.angle = this.latencyUI.baseAngle;

    // 📳 SHAKE RELATIVE TO BASE
    this.tweens.add({
      targets: this.latencyUI,
      x: this.latencyUI.baseX + 2,
      duration: 40,
      yoyo: true,
      repeat: 2,
      ease: "Sine.easeInOut",
    });

    // 🔊 Optional: Subtle error tick sound
    if (this.sound.get("latency_hit")) {
      this.sound.play("latency_hit", {volume: 0.25});
    }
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
    const groundY = this.worker.y + this.worker.displayHeight / 2;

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

    this.worker.x = Phaser.Math.Clamp(this.worker.x, 50, this.scale.width - 50);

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
      this.worker.setFrame(2);
    }

    /* ===== AI (optional) ===== */
    if (this.ENABLE_WIZARD) {
      this.aiThink(
        this.wizard,
        this.WIZARD_REACTION,
        this.WIZARD_MIN_X,
        this.WIZARD_MAX_X
      );
      this.runAI(
        this.wizard,
        this.WIZARD_SPEED,
        this.WIZARD_MIN_X,
        this.WIZARD_MAX_X,
        delta
      );
    }

    if (this.ENABLE_HACKER) {
      this.aiThink(
        this.hacker,
        this.HACKER_REACTION,
        this.HACKER_MIN_X,
        this.HACKER_MAX_X
      );
      this.runAI(
        this.hacker,
        this.HACKER_SPEED,
        this.HACKER_MIN_X,
        this.HACKER_MAX_X,
        delta
      );
    }
    /* ===== PACKETS ===== */
    if (this.packetPool) {
      for (const p of this.packetPool) {
        // 🔒 Bulletproof guard: Check texture and frame exist before rendering
        if (!p || !p.active || !p.texture || !p.frame) continue;

        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (
          Math.abs(p.x - this.worker.x) < 50 &&
          Math.abs(p.y - this.worker.y) < 60
        ) {
          this.spawnBadge(this.worker.x, this.worker.y - 80);
          p.setActive(false).setVisible(false);
        } else if (
          this.ENABLE_WIZARD &&
          Math.abs(p.x - this.wizard.x) < 50 &&
          Math.abs(p.y - this.wizard.y) < 60
        ) {
          this.spawnBadge(this.wizard.x, this.wizard.y - 80);
          p.setActive(false).setVisible(false);
        } else if (
          this.ENABLE_HACKER &&
          Math.abs(p.x - this.hacker.x) < 50 &&
          Math.abs(p.y - this.hacker.y) < 60
        ) {
          this.spawnBadge(this.hacker.x, this.hacker.y - 80);
          p.setActive(false).setVisible(false);
        } else if (p.y > groundY) {
          this.spawnExplosion(p.x, groundY, p.packetType);
          p.setActive(false).setVisible(false);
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

    // ✅ Phase completed & player survived
    if (
      this.phaseElapsed >= this.Phase_3_End &&
      !this.IS_GAME_OVER &&
      !this.LEVEL_COMPLETED &&
      !this.SUCCESS_TIMER_STARTED
    ) {
      this.SUCCESS_TIMER_STARTED = true;

      this.time.delayedCall(2000, () => {
        this.levelSuccess();
      });
    }
  }
}
/* END OF COMPILED CODE */
