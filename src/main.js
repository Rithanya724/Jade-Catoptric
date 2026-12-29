(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  function bootstrap() {
    const stageEl = document.getElementById('game-stage');
    const canvasEl = document.getElementById('game-canvas');

    if (!stageEl || !canvasEl) {
      return;
    }

    const game = new JadeCatoptric.Game({
      stageEl,
      canvasEl,
      toggleLoopBtn: document.getElementById('btn-toggle-loop'),
      toggleBeamBtn: document.getElementById('btn-toggle-beam'),
      toggleSoundBtn: document.getElementById('btn-toggle-sound'),
      restartBtn: document.getElementById('btn-restart'),
      victoryOverlayEl: document.getElementById('victory-overlay'),
      mainMenuOverlayEl: document.getElementById('main-menu-overlay'),
      pauseOverlayEl: document.getElementById('pause-overlay'),
      gameoverOverlayEl: document.getElementById('gameover-overlay'),
      gameoverMessageEl: document.getElementById('gameover-message'),
      startGameBtn: document.getElementById('btn-start-game'),
      resumeGameBtn: document.getElementById('btn-resume-game'),
      pauseRestartBtn: document.getElementById('btn-pause-restart'),
      pauseMenuBtn: document.getElementById('btn-pause-menu'),
      gameoverRestartBtn: document.getElementById('btn-gameover-restart'),
      gameoverMenuBtn: document.getElementById('btn-gameover-menu'),
      victoryEyebrowEl: document.getElementById('victory-eyebrow'),
      victoryTitleEl: document.getElementById('victory-title'),
      victoryMessageEl: document.getElementById('victory-message'),
      continueLevelBtn: document.getElementById('btn-continue-level'),
      replayLevelBtn: document.getElementById('btn-replay-level'),
      loopBtnLabelEl: document.getElementById('loop-btn-label'),
      fpsReadoutEl: document.getElementById('fps-readout'),
      gameplayHud: {
        levelEl: document.getElementById('level-readout'),
        subtitleEl: document.getElementById('level-subtitle'),
        captionEl: document.getElementById('level-caption'),
        playerStatusEl: document.getElementById('player-status'),
        objectiveEl: document.getElementById('objective-copy'),
        receiverCountEl: document.getElementById('receiver-count'),
        timerEl: document.getElementById('timer-readout'),
        energyMeterEl: document.getElementById('energy-meter'),
        energyFillEl: document.getElementById('energy-meter-fill'),
        energyValueEl: document.getElementById('energy-value'),
        objectiveMeterEl: document.getElementById('objective-meter'),
        objectiveFillEl: document.getElementById('objective-meter-fill'),
        beamLabelEl: document.getElementById('beam-btn-label'),
        stabilityMeters: [
          {
            meter: document.getElementById('reflector-1-stability'),
            fill: document.getElementById('reflector-1-stability-fill'),
            value: document.getElementById('reflector-1-stability-value')
          },
          {
            meter: document.getElementById('reflector-2-stability'),
            fill: document.getElementById('reflector-2-stability-fill'),
            value: document.getElementById('reflector-2-stability-value')
          },
          {
            meter: document.getElementById('reflector-3-stability'),
            fill: document.getElementById('reflector-3-stability-fill'),
            value: document.getElementById('reflector-3-stability-value')
          },
          {
            meter: document.getElementById('reflector-4-stability'),
            fill: document.getElementById('reflector-4-stability-fill'),
            value: document.getElementById('reflector-4-stability-value')
          }
        ]
      }
    });

    game.start();
    global.jadeCatoptricGame = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
