window.addEventListener("load", function () {
  var game = new Phaser.Game({
    width: 1280,
    height: 720,
    type: Phaser.AUTO,
    backgroundColor: "#061330",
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

    this.scene.start("Preload");
  }
}
