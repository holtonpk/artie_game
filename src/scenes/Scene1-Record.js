/* START OF COMPILED CODE */
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

export default class Scene1Record extends Phaser.Scene {
  constructor() {
    super("Scene1-Record");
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

    this.RENDER_MODE = true
    this.RECORD_FPS = 60;
    this.RECORD_TOTAL_FRAMES = 1600;
    this.initSimClock();

    // Reduce timing jitter during heavy snapshotting
    if (this.RENDER_MODE) {
      this.sound.mute = true;
    }

    /* ===== START DELAY ===== */
    this.START_DELAY = 3;
    this.GAME_STARTED = false;
    this.SYSTEMS_HALTED = false;
    this.ENABLE_WIZARD = false
    this.ENABLE_HACKER = false;
    this.SUCCESS_DELAY = 2; // seconds (sim time)
    this.successDelayElapsed = 0;



    this.WIZARD_SPEED = 200;
    this.WIZARD_REACTION = 80;
    this.WIZARD_MIN_X = 20;
    this.WIZARD_MAX_X = 640;

    this.HACKER_SPEED = 140;
    this.HACKER_REACTION = 180;
    this.HACKER_MIN_X = 540;
    this.HACKER_MAX_X = 1250;


    this.WORKER_SCALE = 0.6;
    this.WORKER_SPEED = 660;
    this.WORKER_REACTION = 680;
    this.WORKER_MIN_X = 0;
    this.WORKER_MAX_X = this.scale.width;



    this.frameIndex = 0;
    this.simNow = 0;
    this.captureInProgress = false;
    this.RENDER_FINISHED = false;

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

        // ✅ Gameplay will start after START_DELAY (not immediately)
        this.PLAYER_LOCKED = true;
        this.PACKETS_ACTIVE = false;
        this.phaseElapsed = 0;
      },
    });


    /* ===== TUNABLES ===== */
    this.WORKER_SCALE = 0.6;

    // this.Phase_1_End = 6;
    // this.Phase_2_End = 10;
    // this.Phase_3_End = 16;


    this.Phase_1_End = 4
    this.Phase_2_End = 8;
    this.Phase_3_End = 12;

    this.phase_1_spawn_rate = 2;
    this.phase_2_spawn_rate = 8;
    this.phase_3_spawn_rate = 12;

    // this.phase_1_spawn_rate = 4;
    // this.phase_2_spawn_rate = 8;
    // this.phase_3_spawn_rate = 15;

    this.gameStartTime = null; // lazily initialized on first update tick
    this.spawnAccumulator = 0;


    // ✅ SCENE-LOCAL PHASE TIMER - Immune to global clock, tutorials, pauses
    this.phaseElapsed = 0;
    this.LEVEL_COMPLETED = false;

    this.MAX_LATENCY_HEALTH = 40;
    // this.MAX_LATENCY_HEALTH = 1;

    this.IS_GAME_OVER = false;
    this.IS_RESTARTING = false;
    this.PLAYER_LOCKED = false;
    this.PACKETS_ACTIVE = false; // ⛔ Gate packet spawning until intro completes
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

    const frameHeight = 347;
    const groundOffset = 80;
    const groundY =
      this.scale.height - groundOffset - (frameHeight * this.WORKER_SCALE) / 2;
    /* ===== WORKER (AI) ===== */
    this.worker = this.add.sprite(
      this.scale.width / 2,
      groundY,
      "worker_sprite",
      2
    );
    this.worker.setScale(this.WORKER_SCALE).setDepth(6);
    this.worker.animTimer = 0;
    this.worker.dir = 1;
    this.worker.target = null;
    this.worker.nextThink = 0;
    // Idle wandering state
    this.worker.idleDir = Phaser.Math.RND.sign();
    this.worker.idleTimer = 0;
    this.worker.lastX = this.worker.x;
    this.worker.stuckTime = 0;


     /* ===== WIZARD ===== */
     if (this.ENABLE_WIZARD) {
      this.wizard = this.add.sprite(450, groundY, "Wizard_sprite", 2);
      this.wizard.setScale(this.WORKER_SCALE).setDepth(4);
      this.wizard.animTimer = 0;
      this.wizard.dir = -1;
      this.wizard.target = null;
      this.wizard.nextThink = 0;
      // Idle wandering state
      this.wizard.idleDir = Phaser.Math.RND.sign();
      this.wizard.idleTimer = 0;
      this.wizard.lastX = this.wizard.x;
      this.wizard.stuckTime = 0;
    }

    /* ===== HACKER ===== */
    if (this.ENABLE_HACKER) {
      this.hacker = this.add.sprite(850, groundY, "Hacker_sprite", 2);
      this.hacker.setScale(this.WORKER_SCALE).setDepth(4);
      this.hacker.animTimer = 0;
      this.hacker.dir = 1;
      this.hacker.target = null;
      this.hacker.nextThink = 0;
      // Idle wandering state
      this.hacker.idleDir = Phaser.Math.RND.sign();
      this.hacker.idleTimer = 0;
      this.hacker.lastX = this.hacker.x;
      this.hacker.stuckTime = 0;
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
    this.robotTextBoxContainer.setVisible(false); // Hidden until game over/success

   

    // ✅ Intro will start after WebFont.load completes (see WebFont.load block above)
  }

  // Unified simulation clock (seconds-based) for record mode
  initSimClock() {
    this.sim = {
      time: 0, // seconds
      delta: 0, // seconds per step
      fps: this.RECORD_FPS,
      frame: 0,
    };
    this.latencyFX = {
      active: false,
      time: 0,
      duration: 0.22,
    };
  }

  getNowSeconds() {
    return this.RENDER_MODE ? this.sim.time : this.time.now / 1000;
  }

  nowMS() {
    return this.RENDER_MODE ? this.simNow : this.time.now;
  }

  // gameplay time in seconds AFTER delay
  getGameplayTime() {
    if (this.gameStartTime === null) return -this.START_DELAY;
    return this.getNowSeconds() - this.gameStartTime - this.START_DELAY;
  }

  /* ===== STEPPED DIFFICULTY CURVE ===== */
  getCurrentSpawnRate() {
    const t = this.getGameplayTime();
    if (t < 0) return 0;

    if (t < this.Phase_1_End) return this.phase_1_spawn_rate; // 0–15s
    if (t < this.Phase_2_End) return this.phase_2_spawn_rate; // 15–39s
    if (t < this.Phase_3_End) return this.phase_3_spawn_rate; // 39–45s
    return 0; // STOP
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
    if (!this.RENDER_MODE) {
    const destroyDelay = this.time.delayedCall(2000, () => {
      this.gameOverImage?.destroy();
      this.gameOverImage = null;
    });
    if (this.activeTimers) {
      this.activeTimers.push(destroyDelay);
      }
    }
  }

  levelSuccess() {
    // 🔒 Safety guards
    if (!this.scene.isActive()) return;
    if (this.IS_GAME_OVER) return;
    if (this.IS_RESTARTING) return;
    if (this.LEVEL_COMPLETED) return;

    this.LEVEL_COMPLETED = true;
    this.robot.setFrame(0);

    // 🔔 IMMEDIATE feedback - show success message right away
    this.showRobotTextBox(
      "SUCCESS!\nYOU KEPT LATENCY LOW\nAND THE PIPELINE RUNNING."
    );

  }

  showRobotTextBox(fullText) {
    // 🔴 CRITICAL FIX: Make container visible (it may be hidden from intro)
    this.robotTextBoxContainer.setVisible(true);
    this.robotTextBoxContainer.setAlpha(1);
    this.robotTextBoxContainer.setDepth(20);

    // ✨ Optional polish: Make success text type faster than failure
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
    this.robotCursorVisible = true;
    this.robotCursorAccumulator = 0;
    this.robotCursorInterval = 0.4; // seconds

    // Typing state driven by sim-time (delta), never real-time timers
    this.robotTypingActive = true;
    this.robotTypeAccumulator = 0;
    this.robotTypeInterval = isSuccess ? 0.012 : 0.03; // seconds per char
    this.robotCharIndex = 0;
    this.robotFullText = fullText;

    // In render mode, keep typing (sim-time), but disable cursor blink/sound
    if (this.RENDER_MODE) {
      this.robotCursorVisible = false;
      this.robotCursorInterval = 0;
    }

    /* ===== CLICK TO SKIP TYPING ===== */
    // Track handler for cleanup
    this.skipTypingHandler = () => {
      this.robotTypingActive = false;
      this.robotCharIndex = this.robotFullText?.length || 0;
      // 🔒 Guard: Check Text object is valid before setText()
      if (this.robotTextBoxText && this.robotTextBoxText.scene) {
        this.robotTextBoxText.setText(fullText);
      }
    };
    this.input.once("pointerdown", this.skipTypingHandler);
  }

  hideRobotTextBox() {
    this.robotTypingActive = false;
    this.robotFullText = null;
    this.robotCharIndex = 0;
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

 
  updateLatencyHealth(delta) {
    // 1️⃣ Clamp state first
    this.latencyHealth = Phaser.Math.Clamp(
      this.latencyHealth + delta,
      0,
      this.MAX_LATENCY_HEALTH
    );

    // 2️⃣ Always update the bar using the clamped value
    const healthPercent = this.latencyHealth / this.MAX_LATENCY_HEALTH;
    this.latencyScoreBar.scaleX =
      healthPercent * this.LATENCY_SCORE_BAR_MAX_WIDTH_SCALE;

    // 3️⃣ Trigger failure after UI is correct
    if (this.latencyHealth >= this.MAX_LATENCY_HEALTH && !this.IS_GAME_OVER) {
      this.SYSTEMS_HALTED = true;
      this.gameOver();
      return;
    }

    // DELETE WHEN CONFIG IS DONE===============================
    if (!this.latencyHealthText) return;

    const newText = this.latencyHealth.toString();

    if (this.latencyHealthText.text !== newText) {
      this.latencyHealthText.setText(newText);
    }
    // DELETE WHEN CONFIG IS DONE========================================
  }

  gameOver() {
    if (this.IS_GAME_OVER) return;
    this.SYSTEMS_HALTED = true;
    this.IS_GAME_OVER = true;

    // Freeze AI
    this.PLAYER_LOCKED = true;
    this.worker.animTimer = 0;
    this.worker.target = null;
    this.worker.setFrame(2);

    // 🎬 Cinematic polish: make existing packets feel heavier (systems failing)
    for (const p of this.packetPool) {
      if (p.active) {
        p.vx *= 0.3; // reduce sideways motion
        p.gravity *= 1.2; // heavier fall
      }
    }

    // No input disabling — AI-only scene

    this.showRobotTextBox(
      "SEARCHING... SEARCHING...\nAI AGENT: DATA STALE. CANNOT\nPROCEED WITH ACTION."
    );

    // const delay = this.time.delayedCall(5000, () => {
    //   this.robotTextBoxContainer?.setVisible(false);
    //   this.gameOverAnimation();
    // });

    // this.activeTimers?.push(delay);s
  }

  getCurrentBacklogState() {
    const t = this.getGameplayTime();


    if (t < this.Phase_1_End) return {text: "LOW", color: "#00ff66"};

    if (t < this.Phase_2_End) return {text: "MED", color: "#ffd500"};

    if (t > this.Phase_2_End) return {text: "HIGH", color: "#ff3b3b"};

    // return {text: "EMPTY", color: "#888888"};
  }

  spawnPacket() {
    const tube = Phaser.Math.RND.pick(this.tubes);
    const type = Phaser.Math.RND.pick(this.packetTypes);

    let p = this.packetPool.find((p) => !p.active);
    if (!p) {
      p = this.add.image(0, 0, type.packet).setScale(0.4).setDepth(3);
      this.packetPool.push(p);
    } else {
      p.setTexture(type.packet);
    }

    p.packetType = type;
    p.setActive(true).setVisible(true);
    p.x = tube.x;
    p.y = tube.y;

    const power = Phaser.Math.FloatBetween(.8, 1.4);
    // const power = Phaser.Math.FloatBetween(0.8, 1.6);
    p.vx = Phaser.Math.Between(220, 360) * power * tube.dir;
    p.vy = Phaser.Math.Between(-80, -220) * power;
    p.gravity = Phaser.Math.Between(900, 1300);
  }
  spawnBadge(x, y) {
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

    // ---- SIM-TIME ANIMATION STATE ----
    b.startY = y;
    b.elapsed = 0;
    b.duration = 0.5; // seconds
  }

  spawnExplosion(x, y, type) {
    // During game over, don't apply additional damage/effects
    if (!this.IS_GAME_OVER && !this.SYSTEMS_HALTED) {
      this.updateLatencyHealth(1);
      this.playLatencyDamageEffect();
    }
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

    boom.setActive(true)
      .setVisible(true)
      .setPosition(x, y)
      .setScale(0.6)
      .setAlpha(1);

    // ---- SIM-TIME EXPLOSION STATE ----
    boom.elapsed = 0;
    boom.duration = 0.35; // seconds
    boom.startScale = 0.6;
    boom.endScale = 1.3;
  }

  playLatencyDamageEffect() {
    if (!this.latencyUI || !this.latencyScoreBar) return;

    // restart sim-time FX state
    this.latencyFX = this.latencyFX || {};
    this.latencyFX.active = true;
    this.latencyFX.time = 0;
    this.latencyFX.duration = 0.22; // seconds

    // immediate flash + reset transform
    this.latencyScoreBar.setTint(0xff3b3b);
    this.latencyUI.x = this.latencyUI.baseX;
    this.latencyUI.y = this.latencyUI.baseY;
    this.latencyUI.angle = this.latencyUI.baseAngle;

    if (!this.RENDER_MODE && this.sound.get("latency_hit")) {
      this.sound.play("latency_hit", {volume: 0.25});
    }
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

    // 🔁 Force rethink if target disappeared or expired
    if (
      !char.target ||
      !char.target.active ||
      now > char.nextThink
    ) {
      char.nextThink = now + reaction;
      char.target = this.findTargetPacketInZone(minX, maxX, char.y);
    }
  }

  runAI(char, speed, minX, maxX, delta) {
    if (!char) return;

    const dt = delta / 1000;

    // ===== TARGETED MOVEMENT =====
    if (char.target && char.target.active) {
      const dx = char.target.x - char.x;

      if (Math.abs(dx) > 30) {
        char.dir = Math.sign(dx);
        char.x += char.dir * speed * dt;
      }

      char.stuckTime = 0;
    }
    // ===== IDLE WANDER (HUMAN BEHAVIOR) =====
    else {
      char.idleTimer += dt;

      // Change direction occasionally
      if (char.idleTimer > 0.6 + Math.random() * 0.8) {
        char.idleDir = Phaser.Math.RND.sign();
        char.idleTimer = 0;
      }

      // Gentle drift
      char.x += char.idleDir * speed * 0.15 * dt;
      char.dir = char.idleDir; // Update dir for animation
    }

    // ===== STUCK DETECTION =====
    if (Math.abs(char.x - char.lastX) < 0.5) {
      char.stuckTime += dt;
    } else {
      char.stuckTime = 0;
    }

    // If stuck too long → force rethink + nudge
    if (char.stuckTime > 0.4) {
      char.nextThink = 0;
      char.idleDir *= -1;
      char.stuckTime = 0;
    }

    char.lastX = char.x;

    // ===== BOUNDS =====
    char.x = Phaser.Math.Clamp(char.x, minX, maxX);

    // ===== ANIMATION =====
    char.animTimer += delta;

    if (char.animTimer > 140) {
      if (char.dir === -1) {
        char.setFrame(char.frame.name === 0 ? 1 : 0);
      } else {
        char.setFrame(char.frame.name === 3 ? 4 : 3);
      }
      char.animTimer = 0;
    }
  }

  update(time, delta) {
    if (this.RENDER_FINISHED) return;

    // ⛔ FRAME-LOCK: do not advance simulation while a snapshot is in flight
    // This prevents GPU readback/PNG/download backlog from drifting filenames.
    if (this.RENDER_MODE && this.captureInProgress) {
      return;
    }

    // deterministic clock + fixed delta in record mode
    if (this.RENDER_MODE) {
      this.sim.frame += 1;
      const fixedDelta = 1 / this.sim.fps; // seconds
      this.sim.delta = fixedDelta;
      this.sim.time = this.sim.frame * fixedDelta;

      delta = fixedDelta * 1000; // ms for legacy code paths
      this.simNow = this.sim.time * 1000;
      time = this.simNow;
    }

    const dt = delta / 1000;
    const groundY = this.worker.y + this.worker.displayHeight / 2;

    // ✅ UI updates (hover + typing) run even during START_DELAY
    /* ===== ROBOT HOVER ===== */
    this.robotHoverTime += delta;
    this.robot.y =
      this.robot.baseY + Math.sin(this.robotHoverTime * 0.003) * 12;

    // Safety check: only update if container exists and is active
    if (this.robotTextBoxContainer?.active) {
      this.robotTextBoxContainer.y = this.robot.y + 120;
    }

    /* ===== ROBOT TYPING (SIM TIME) ===== */
    if (this.robotTextBoxText && this.robotTextBoxText.scene) {
      // Typing characters
      if (this.robotTypingActive && this.robotFullText) {
        this.robotTypeAccumulator += delta / 1000;
        while (
          this.robotTypeAccumulator >= this.robotTypeInterval &&
          this.robotTypingActive
        ) {
          this.robotTypeAccumulator -= this.robotTypeInterval;

          const base = this.robotTextBoxText.text.replace(/\|$/, "");
          const nextChar = this.robotFullText[this.robotCharIndex++];
          const newText = base + nextChar;

          this.robotTextBoxText.setText(
            newText + (this.robotCursorVisible ? "|" : "")
          );

          if (!this.RENDER_MODE && this.sound.get("robot_tick")) {
            this.sound.play("robot_tick", {volume: 0.15});
          }

          if (this.robotCharIndex >= this.robotFullText.length) {
            this.robotTypingActive = false;
            break;
          }
        }
      }

      // Cursor blink
      if (this.robotCursorInterval) {
        this.robotCursorAccumulator += delta / 1000;
        if (this.robotCursorAccumulator >= this.robotCursorInterval) {
          this.robotCursorAccumulator -= this.robotCursorInterval;
          this.robotCursorVisible = !this.robotCursorVisible;
          const base = this.robotTextBoxText.text.replace(/\|$/, "");
          this.robotTextBoxText.setText(
            base + (this.robotCursorVisible ? "|" : "")
          );
        }
      }
    }

    // Initialize gameplay clock on first tick (works in both modes)
    if (this.gameStartTime === null) {
      this.gameStartTime = this.getNowSeconds();
    }

    // START_DELAY gating (uses unified gameplay time) — blocks gameplay only
    const gameplayActive = this.getGameplayTime() >= 0;
    if (gameplayActive && !this.GAME_STARTED) {
      this.GAME_STARTED = true;
      this.PACKETS_ACTIVE = true;
      this.robotTypeAccumulator = 0;
    }

    // Phase timer only while systems are live AND gameplay is active
    if (gameplayActive && !this.SYSTEMS_HALTED) {
      this.phaseElapsed += delta / 1000;
    }

    /* ===== SPAWN ===== */
    if (
      gameplayActive &&
      !this.SYSTEMS_HALTED &&
      this.PACKETS_ACTIVE &&
      this.GAME_STARTED
    ) {
      const rate = this.getCurrentSpawnRate();
      this.spawnAccumulator += rate * dt;
      while (this.spawnAccumulator >= 1) {
        this.spawnAccumulator--;
        this.spawnPacket();
      }
    }
    /* ===== LATENCY DAMAGE FX (SIM-TIME, RENDER-SAFE) ===== */
    if (this.latencyFX?.active && this.latencyUI && this.latencyScoreBar) {
      const fxDt = delta / 1000;
      this.latencyFX.time += fxDt;

      const tNorm = Phaser.Math.Clamp(
        this.latencyFX.time / this.latencyFX.duration,
        0,
        1
      );

      // jitter tint
      const jitterColors = [0xff3b3b, 0xff6666, 0xff9999];
      const jitterIndex = Math.floor(this.latencyFX.time * 30) % jitterColors.length;
      this.latencyScoreBar.setTint(jitterColors[jitterIndex]);

      // tiny shake on x
      const strength = this.RENDER_MODE ? 6 : 4;
      const freq = 45;
      const shake =
        Math.sin(this.latencyFX.time * freq) *
        strength *
        (1 - tNorm); // decay over time

      this.latencyUI.x = this.latencyUI.baseX + shake;

      if (this.latencyFX.time >= this.latencyFX.duration) {
        this.latencyFX.active = false;
        this.latencyUI.x = this.latencyUI.baseX;
        this.latencyScoreBar.clearTint();
      }
    }

    /* ===== SCORE BADGE FX (SIM-TIME, RENDER-SAFE) ===== */
    if (this.badgePool) {
      for (const b of this.badgePool) {
        if (!b || !b.active) continue;

        b.elapsed = (b.elapsed ?? 0) + dt;
        const dur = b.duration ?? 0.5;
        const t = Phaser.Math.Clamp(b.elapsed / dur, 0, 1);
        const eased = Phaser.Math.Easing.Quadratic.Out(t);

        const startY = b.startY ?? b.y;
        b.y = startY - 40 * eased;
        b.alpha = 1 - eased;

        if (t >= 1) {
          b.setActive(false).setVisible(false);
        }
      }
    }

    /* ===== EXPLOSION FX (SIM-TIME, RENDER-SAFE) ===== */
    if (this.explosionPool) {
      for (const boom of this.explosionPool) {
        if (!boom || !boom.active) continue;

        boom.elapsed = (boom.elapsed ?? 0) + dt;
        const dur = boom.duration ?? 0.35;
        const t = Phaser.Math.Clamp(boom.elapsed / dur, 0, 1);
        const eased = Phaser.Math.Easing.Quadratic.Out(t);

        const startScale = boom.startScale ?? 0.6;
        const endScale = boom.endScale ?? 1.3;
        const scale = startScale + (endScale - startScale) * eased;

        boom.setScale(scale);
        boom.alpha = 1 - eased;

        if (t >= 1) {
          boom.setActive(false).setVisible(false);
        }
      }
    }

    /* ===== AI WORKER ===== */
    // 🔒 AI logic only runs when gameplay is active
    if (
      gameplayActive &&
      !this.SYSTEMS_HALTED &&
      this.GAME_STARTED &&
      !this.IS_GAME_OVER
    ) {
    this.aiThink(
      this.worker,
      this.WORKER_REACTION,
      this.WORKER_MIN_X,
      this.WORKER_MAX_X
    );
    this.runAI(
      this.worker,
      this.WORKER_SPEED,
      this.WORKER_MIN_X,
      this.WORKER_MAX_X,
      delta
    );
    }
    if (gameplayActive && this.ENABLE_WIZARD && !this.SYSTEMS_HALTED && !this.IS_GAME_OVER) {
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
    if (gameplayActive && this.ENABLE_HACKER && !this.SYSTEMS_HALTED && !this.IS_GAME_OVER) {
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

        // ✅ Physics always runs (gravity, movement)
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // ✅ Collision detection (badges only during active gameplay, explosions always)
        if (gameplayActive && !this.IS_GAME_OVER) {
          // Badge spawning only during active gameplay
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
        } else {
          // During game over: only ground explosions (no badges, no scoring)
          if (p.y > groundY) {
            this.spawnExplosion(p.x, groundY, p.packetType);
            p.setActive(false).setVisible(false);
          }
        }
      }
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

    /* ===== FRAME EXPORT (SAFE) ===== */
    if (this.RENDER_MODE && !this.captureInProgress && !this.RENDER_FINISHED) {
      if (this.frameIndex >= this.RECORD_TOTAL_FRAMES) {
        console.log("🏁 Render complete");
        this.RENDER_FINISHED = true;
        this.scene.pause();
        return;
      }

      this.captureInProgress = true;
      const fi = this.frameIndex;

      this.game.renderer.snapshot((image) => {
        const canvas =
          typeof OffscreenCanvas !== "undefined"
            ? new OffscreenCanvas(image.width, image.height)
            : document.createElement("canvas");
      
        canvas.width = image.width;
        canvas.height = image.height;
      
        const ctx = canvas.getContext("2d", { alpha: false });
        ctx.drawImage(image, 0, 0);
      
        const done = (blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `frame_${String(fi).padStart(5, "0")}.jpg`;
          a.click();
          URL.revokeObjectURL(url);
      
          this.frameIndex++;
          this.captureInProgress = false;
        };
      
        if (canvas.convertToBlob) {
          canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 }).then(done);
        } else {
          canvas.toBlob(done, "image/jpeg", 0.85);
        }
      });

     
    }

    // ✅ Phase completed & player survived
    if (!this.IS_GAME_OVER && !this.LEVEL_COMPLETED) {
      if (this.phaseElapsed >= this.Phase_3_End) {
        this.successDelayElapsed += delta / 1000;
        if (this.successDelayElapsed >= this.SUCCESS_DELAY) {
        this.levelSuccess();
        }
      } else {
        // reset accumulator if player drops below threshold (unlikely, but safe)
        this.successDelayElapsed = 0;
      }
    }
  }
}
/* END OF COMPILED CODE */
