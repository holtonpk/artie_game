// You can write more code here

/* START OF COMPILED CODE */

/* START-USER-IMPORTS */
/* END-USER-IMPORTS */

class Preload extends Phaser.Scene {
  constructor() {
    super("Preload");

    /* START-USER-CTR-CODE */
    // Write your code here.
    /* END-USER-CTR-CODE */
  }

  /** @returns {void} */
  editorPreload() {
    this.load.pack("asset-pack", "/assets/asset-pack.json");
  }

  /** @returns {void} */
  editorCreate() {
 

    this.events.emit("scene-awake");
  }

  /** @type {Phaser.GameObjects.Rectangle} */
  progressBar;

  /* START-USER-CODE */

  // Write your code here

  preload() {
    // Load assets FIRST
    this.editorPreload();
    this.load.audio("audio_unlock", "/assets/point_1.mp3");
  
    const { width, height } = this.scale;
  
    /* =========================
       CENTER POSITIONS
    ========================= */
    const centerX = width / 2;
    const centerY = height / 2;
  
    const BAR_WIDTH = 256;
    const BAR_HEIGHT = 20;
    const LOGO_OFFSET_Y = 50; // space between logo & bar
  
    /* =========================
       LOGO (CENTERED, ON TOP)
    ========================= */
    const logo = this.add.image(
      centerX,
      centerY - LOGO_OFFSET_Y,
      "logo"
    );
  
    logo.setScale(0.4);
    logo.setOrigin(0.5, 0.5);
  
    /* =========================
       PROGRESS BAR BG
    ========================= */
    const progressBarBg = this.add.rectangle(
      centerX - BAR_WIDTH / 2,
      centerY,
      BAR_WIDTH,
      BAR_HEIGHT
    );
  
    progressBarBg.setOrigin(0, 0.5);
    progressBarBg.isStroked = true;
    progressBarBg.strokeColor = 0xffffff;
    progressBarBg.lineWidth = 2;
  
    /* =========================
       PROGRESS BAR FILL
    ========================= */
    const progressBar = this.add.rectangle(
      centerX - BAR_WIDTH / 2,
      centerY,
      0,
      BAR_HEIGHT
    );
  
    progressBar.setOrigin(0, 0.5);
    progressBar.isFilled = true;
    progressBar.fillColor = 0xffffff;
  
    this.progressBar = progressBar;
  
    /* =========================
       LOAD PROGRESS
    ========================= */
    this.load.on("progress", (progress) => {
      if (this.progressBar) {
        this.progressBar.width = BAR_WIDTH * progress;
      }
    });
  }
  
  create() {
    // ✅ NOW create full UI (assets are loaded, robot_happy exists)
    this.editorCreate();

   
   
    this.scene.start("Intro");
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
