/* START OF COMPILED CODE */
/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

export default class Scene2 extends Phaser.Scene {
  constructor() {
    super("Scene2");
  }

  editorCreate() {
    const bg = this.add.image(643, 355, "server-bg");
    bg.setScale(0.96, 0.97).setDepth(1);

    this.add.image(1185, 191, "t_blue").setScale(0.64, 0.56).setDepth(2);
    this.add.image(1237, 360, "t_yellow").setScale(0.6, 0.45).setDepth(2);
    this.add.image(63, 360, "t_red").setScale(0.57, 0.46).setDepth(2);
    this.add.image(70, 191, "t_teal").setScale(0.78, 0.56).setDepth(2);

    this.events.emit("scene-awake");
  }

  create() {
    this.editorCreate();

    /* ===== CHARACTER TOGGLES ===== */
    this.ENABLE_WIZARD = false;
    this.ENABLE_HACKER = false;

    /* ===== START DELAY ===== */
    this.START_DELAY = 5;

    /* ===== TUNABLES ===== */
    this.WORKER_SCALE = 0.6;
    this.WORKER_SPEED = 560;

    this.WIZARD_SPEED = 300;
    this.WIZARD_REACTION = 100;
    this.WIZARD_MIN_X = 20;
    this.WIZARD_MAX_X = 640;

    this.HACKER_SPEED = 340;
    this.HACKER_REACTION = 180;
    this.HACKER_MIN_X = 540;
    this.HACKER_MAX_X = 1250;

    this.PHASE_1_END = 6;
    this.PHASE_2_END = 10;
    this.PHASE_3_END = 16;

    this.gameStartTime = this.time.now;
    this.spawnAccumulator = 0;

    this.packetTypes = [
      {packet: "packet_blue", explosion: "explosion_blue"},
      {packet: "packet_red", explosion: "explosion_red"},
      {packet: "packet_purple", explosion: "explosion_purple"},
      {packet: "packet_yellow", explosion: "explosion_yellow"},
    ];

    this.tubes = [
      {x: 1010, y: 185, dir: -1},
      {x: 1080, y: 355, dir: -1},
      {x: 280, y: 192, dir: 1},
      {x: 220, y: 363, dir: 1},
    ];

    this.packetPool = [];
    this.explosionPool = [];
    this.badgePool = [];

    const frameHeight = 347;
    const groundOffset = 80;
    const groundY =
      this.scale.height - groundOffset - (frameHeight * this.WORKER_SCALE) / 2;

    /* ===== WORKER ===== */
    this.worker = this.add.sprite(
      this.scale.width / 2,
      groundY,
      "worker_sprite",
      2
    );
    this.worker.setScale(this.WORKER_SCALE).setDepth(6);
    this.worker.animTimer = 0;
    this.worker.dir = 1;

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
    this.robot = this.add.sprite(this.scale.width / 2, 260, "robot_sprite", 0);
    this.robot.setDepth(3);
    this.robot.baseY = this.robot.y;
    this.robotHoverTime = 0;
    this.robotPhaseChanged = false;
    this.robot.setScale(1.4);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys("A,D");
  }

  getGameplayTime() {
    return (this.time.now - this.gameStartTime) / 1000 - this.START_DELAY;
  }

  getCurrentSpawnRate() {
    const t = this.getGameplayTime();
    if (t < 0) return 0;
    if (t < this.PHASE_1_END) return 1;
    if (t < this.PHASE_2_END) return 4;
    if (t < this.PHASE_3_END) return 16;
    return 0;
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

    const power = Phaser.Math.FloatBetween(0.8, 1.6);
    p.vx = Phaser.Math.Between(220, 360) * power * tube.dir;
    p.vy = Phaser.Math.Between(-80, -220) * power;
    p.gravity = Phaser.Math.Between(900, 1300);
    p.rotationSpeed = Phaser.Math.FloatBetween(-4, 4);
  }

  spawnExplosion(x, y, type) {
    let b = this.explosionPool.find((e) => !e.active);
    if (!b) {
      b = this.add.image(x, y, type.explosion).setDepth(5);
      this.explosionPool.push(b);
    } else {
      b.setTexture(type.explosion);
    }

    b.setActive(true)
      .setVisible(true)
      .setPosition(x, y)
      .setScale(0.6)
      .setAlpha(1);

    this.tweens.add({
      targets: b,
      scale: 1.3,
      alpha: 0,
      duration: 350,
      onComplete: () => b.setActive(false).setVisible(false),
    });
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
    if (this.time.now > char.nextThink) {
      char.nextThink = this.time.now + reaction;
      char.target = this.findTargetPacketInZone(minX, maxX, char.y);
    }
  }

  runAI(char, speed, minX, maxX, delta) {
    if (!char) return;

    if (char.target) {
      const dx = char.target.x - char.x;
      if (Math.abs(dx) > Phaser.Math.Between(25, 60)) {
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

  update(time, delta) {
    const dt = delta / 1000;
    const groundY = this.worker.y + this.worker.displayHeight / 2;

    const rate = this.getCurrentSpawnRate();
    this.spawnAccumulator += rate * dt;
    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator--;
      this.spawnPacket();
    }

    this.robotHoverTime += delta;
    this.robot.y =
      this.robot.baseY + Math.sin(this.robotHoverTime * 0.003) * 12;

    if (!this.robotPhaseChanged && this.getGameplayTime() >= this.PHASE_3_END) {
      this.robot.setFrame(1);
      this.robotPhaseChanged = true;
    }

    /* ===== WORKER ===== */
    let moving = false;
    if (this.cursors.left.isDown || this.keys.A.isDown) {
      this.worker.x -= this.WORKER_SPEED * dt;
      this.worker.dir = -1;
      moving = true;
    }
    if (this.cursors.right.isDown || this.keys.D.isDown) {
      this.worker.x += this.WORKER_SPEED * dt;
      this.worker.dir = 1;
      moving = true;
    }

    this.worker.x = Phaser.Math.Clamp(this.worker.x, 50, this.scale.width - 50);

    this.worker.animTimer += delta;
    if (moving && this.worker.animTimer > 120) {
      this.worker.setFrame(
        this.worker.dir === -1
          ? this.worker.frame.name == 0
            ? 1
            : 0
          : this.worker.frame.name == 3
          ? 4
          : 3
      );
      this.worker.animTimer = 0;
    }
    if (!moving) this.worker.setFrame(2);

    /* ===== AI ===== */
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
    for (const p of this.packetPool) {
      if (!p.active) continue;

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
}
/* END OF COMPILED CODE */
