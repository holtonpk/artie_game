/* ======================================================
   GENERIC SCRIPTED SEQUENCE
   (Defined once, used by all tutorial scenes)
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
