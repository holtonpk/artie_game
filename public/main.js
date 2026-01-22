window.addEventListener("load", function () {
  // ✅ Verify all scene classes are defined
  const requiredScenes = {
    Preload: typeof Preload !== 'undefined' ? Preload : null,
    Level: typeof Level !== 'undefined' ? Level : null,
    Scene1: typeof Scene1 !== 'undefined' ? Scene1 : null,
    Scene1Tutorial: typeof Scene1Tutorial !== 'undefined' ? Scene1Tutorial : null,
    Scene2: typeof Scene2 !== 'undefined' ? Scene2 : null,
    Scene2Tutorial: typeof Scene2Tutorial !== 'undefined' ? Scene2Tutorial : null,
    Intro: typeof Intro !== 'undefined' ? Intro : null,
    Scene3: typeof Scene3 !== 'undefined' ? Scene3 : null,
    Scene3Tutorial: typeof Scene3Tutorial !== 'undefined' ? Scene3Tutorial : null,
    Boot: typeof Boot !== 'undefined' ? Boot : null
  };
  
  const missingScenes = Object.entries(requiredScenes)
    .filter(([name, scene]) => scene === null)
    .map(([name]) => name);
  
  if (missingScenes.length > 0) {
    console.error("❌ Missing scene classes:", missingScenes);
    console.error("Available globals:", Object.keys(window).filter(k => k.includes('Scene') || k === 'Preload' || k === 'Level' || k === 'Intro' || k === 'Boot'));
    return;
  }

  var game = new Phaser.Game({
    width: 1280,
    height: 720,
    type: Phaser.AUTO,
    backgroundColor: "#171717",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    audio: {
      disableWebAudio: false, // ✅ Force WebAudio (required for proper audio)
    },
  });

  game.scene.add("Preload", Preload);
  game.scene.add("Level", Level);
  game.scene.add("Scene1", Scene1);
  game.scene.add("Scene1-Tutorial", Scene1Tutorial);
  game.scene.add("Scene2", Scene2);
  game.scene.add("Scene2-Tutorial", Scene2Tutorial);
  game.scene.add("Intro", Intro);
  game.scene.add("Boot", Boot, true);
  game.scene.add("Scene3", Scene3);
  game.scene.add("Scene3-Tutorial", Scene3Tutorial);
  // game.scene.add("Scene1Record", Scene1Record);
});

class Boot extends Phaser.Scene {
  preload() {
    this.load.pack("pack", "/assets/preload-asset-pack.json");
  }

  create() {
    // ✅ Audio context fix for deployed builds
    this.input.once("pointerdown", () => {
      if (this.sound.context && this.sound.context.state === "suspended") {
        this.sound.context.resume();
      }
    });
    this.input.keyboard.once("keydown", () => {
      if (this.sound.context && this.sound.context.state === "suspended") {
        this.sound.context.resume();
      }
    });
    
    this.scene.start("Preload");
  }
}
