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
      loopBtnLabelEl: document.getElementById('loop-btn-label'),
      fpsReadoutEl: document.getElementById('fps-readout')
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
