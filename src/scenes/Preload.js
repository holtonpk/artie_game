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
    const guapen = this.add.image(505.0120544433594, 360, "guapen");
    guapen.scaleX = 0.32715486817515643;
    guapen.scaleY = 0.32715486817515643;

    // progressBar
    const progressBar = this.add.rectangle(553, 361, 256, 20);
    progressBar.setOrigin(0, 0);
    progressBar.isFilled = true;
    progressBar.fillColor = 14737632;

    // progressBarBg
    const progressBarBg = this.add.rectangle(553.0120849609375, 361, 256, 20);
    progressBarBg.setOrigin(0, 0);
    progressBarBg.fillColor = 14737632;
    progressBarBg.isStroked = true;

    // loadingText
    const loadingText = this.add.text(600, 329, "", {});
    loadingText.text = "Loading...";
    loadingText.setStyle({
      color: "#e0e0e0",
      fontFamily: "arial",
      fontSize: "20px",
    });

    this.progressBar = progressBar;

    this.events.emit("scene-awake");
  }

  /** @type {Phaser.GameObjects.Rectangle} */
  progressBar;

  /* START-USER-CODE */

  // Write your code here

  preload() {
    // ✅ Load assets FIRST (before creating visuals)
    this.editorPreload();
    this.load.audio("audio_unlock", "/assets/point_1.mp3");

    // ✅ Create simple loading UI manually (assets don't exist yet)
    const progressBarBg = this.add.rectangle(553, 361, 256, 20);
    progressBarBg.setOrigin(0, 0);
    progressBarBg.fillColor = 14737632;
    progressBarBg.isStroked = true;

    const progressBar = this.add.rectangle(553, 361, 0, 20);
    progressBar.setOrigin(0, 0);
    progressBar.isFilled = true;
    progressBar.fillColor = 14737632;

    const loadingText = this.add.text(552, 329, "Loading...", {
      color: "#e0e0e0",
      fontFamily: "arial",
      fontSize: "20px",
    });

    this.progressBar = progressBar;

    // ✅ Update progress bar as assets load
    const width = 256;
    this.load.on("progress", (progress) => {
      if (this.progressBar) {
        this.progressBar.width = progress * width;
      }
    });
  }

  create() {
    // ✅ NOW create full UI (assets are loaded, robot_happy exists)
    this.editorCreate();

    // Debug: Verify robot_happy loaded
    console.log(
      "🖼 robot_happy loaded?",
      this.textures.exists("robot_happy")
    );
   
    this.scene.start("Intro");
  }

  /* END-USER-CODE */
}

/* END OF COMPILED CODE */

// You can write more code here
