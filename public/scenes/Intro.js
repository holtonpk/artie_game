class Intro extends Phaser.Scene {
	constructor() {
	  super("Intro");
	}
  
	create() {
		

		  
	  const { width, height } = this.scale;
  
	  /* ======================================================
		 INTRO BORDER (BEHIND VIDEO)
	  ====================================================== */
  
	  this.border = this.add
		.image(width / 2, height / 2, "intro_border_2")
		.setDepth(1);
  
	  // Fit border to screen (no aspect assumptions)
	  this.border.setDisplaySize(width , height );
  
	  /* ======================================================
		 VIDEO (FULLSCREEN LOOP, ABOVE BORDER)
	  ====================================================== */
  
	  this.video = this.add.video(
		width / 2,
		height / 2 -30,
		"intro_video"
	  );
	  this.video.setDepth(0);
	  this.video.setMute(true);
	  this.video.play();
	  this.video.setLoop(true);


	  this.video.once("play", () => {
		const vw = this.video.video.videoWidth;
		const vh = this.video.video.videoHeight;
	  
		if (!vw || !vh) return;
	  
		// Fit INSIDE screen (no crop)
		const scale = Math.min(
		  (width * 0.70) / vw,
		  (height * 0.70) / vh
		);
	  
		this.video.setScale(scale);
	  });
  
	  /* ======================================================
		 OVERLAY PROMPT (TOP LAYER)
	  ====================================================== */
  
	  this.prompt = this.add.text(
		width / 2,
		height - 230,
		"PRESS ANY KEY TO PLAY",
		{
		  fontFamily: '"PixelOperator-Bold"',
		  fontSize: "28px",
		  color: "#ffffff",
		}
	  )
		.setOrigin(0.5)
		.setDepth(2);
  
	  this.tweens.add({
		targets: this.prompt,
		alpha: 0,
		duration: 700,
		yoyo: true,
		repeat: -1,
	  });
  
	  /* ======================================================
		 INPUT → AUDIO UNLOCK → CONTINUE
	  ====================================================== */
  
	  this.startHandler = () => {
		this.unlockAudioOnce();
		this.cleanupAndContinue();
	  };
  
	  this.input.keyboard.once("keydown", this.startHandler);
	  this.input.once("pointerdown", this.startHandler);
	}

	
	  
  
	/* ======================================================
	   TUTORIAL COMPLETION CHECK
	====================================================== */
	hasCompletedTutorial(sceneKey) {
	  try {
		return localStorage.getItem(sceneKey) === "true";
	  } catch {
		return false;
	  }
	}
  
	/* ======================================================
	   AUDIO UNLOCK + SOUND CREATION (ONCE)
	====================================================== */
	unlockAudioOnce() {
	  if (this.game.soundUnlocked) return;
  
	  if (this.sound.context?.state === "suspended") {
		this.sound.context.resume();
	  }
  
	  this.game.soundSFX = {
		point_1: this.sound.add("point_1"),
		point_2: this.sound.add("point_2"),
		damage_1: this.sound.add("damage_1"),
		damage_2: this.sound.add("damage_2"),
		game_over_song: this.sound.add("game_over_song"),
		game_over_voice: this.sound.add("game_over_voice"),
		robot_typing: this.sound.add("robot_typing_sound", {
		  loop: true,
		  volume: 0.15,
		}),
		countdown: this.sound.add("countdown"),
	  };
  
	  // Prime audio (browser policy)
	  this.game.soundSFX.point_1.play({ volume: 0 });
  
	  this.game.soundUnlocked = true;
	  console.log("🔊 Audio unlocked + SFX created");
	}
  
	/* ======================================================
	   CLEANUP + SCENE TRANSITION
	====================================================== */
	cleanupAndContinue() {
	  this.video.stop();
	  this.video.destroy();
	  this.border.destroy();
	  this.prompt.destroy();
  
	  this.input.keyboard.removeAllListeners();
	  this.input.removeAllListeners();
  
	  // 🎓 Tutorial-aware entry point
	  const didScene1Tutorial = this.hasCompletedTutorial(
		"scene1_tutorial_complete"
	  );

  
	  if (didScene1Tutorial) {
		this.scene.start("Scene1");
	  } else {
		this.scene.start("Scene1-Tutorial");
	  }
	  }
  }