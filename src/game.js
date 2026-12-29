(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Central coordinator for Jade Catoptric (Phase 4).
   * Orchestrates the responsive scene, interactive catoptric system, HUD, and game loop.
   */
  class Game {
    /**
     * @param {{
     *   stageEl: HTMLElement,
     *   canvasEl: HTMLCanvasElement,
     *   toggleLoopBtn?: HTMLButtonElement | null,
     *   loopBtnLabelEl?: HTMLElement | null,
     *   fpsReadoutEl?: HTMLElement | null
     * }} elements
     * @param {object} [config]
     */
    constructor(elements, config = JadeCatoptric.CONFIG) {
      this.elements = elements;
      this.config = config;
      this.state = 'sanctuary';

      this.viewport = new JadeCatoptric.Viewport(elements.canvasEl, elements.stageEl, {
        worldWidth: config.WORLD.WIDTH,
        worldHeight: config.WORLD.HEIGHT,
        maxDpr: config.LOOP.MAX_DPR
      });

      this.backdrop = new JadeCatoptric.TerraceBackdrop(config);
      this.ambience = new JadeCatoptric.GardenAmbience(
        config,
        this.backdrop.getLanternAnchors(),
        this.backdrop.getPavilionLanternAnchors()
      );
      this.catoptric = new JadeCatoptric.CatoptricSystem(
        config,
        elements.canvasEl,
        this.viewport
      );

      this.loop = new JadeCatoptric.GameLoop({
        fixedStep: config.LOOP.FIXED_STEP,
        maxFrameDelta: config.LOOP.MAX_FRAME_DELTA,
        maxSubSteps: config.LOOP.MAX_SUB_STEPS,
        metricsIntervalMs: config.LOOP.METRICS_INTERVAL_MS,
        onUpdate: this._update.bind(this),
        onRender: this._render.bind(this),
        onMetrics: this._handleMetrics.bind(this)
      });

      this._unsubscribeResize = this.viewport.onResize(() => {
        this.backdrop.bake(this.viewport);
      });

      this._boundTogglePause = this.togglePause.bind(this);
      this._boundKeyDown = this._handleKeyDown.bind(this);
      this._bindControls();
    }

    /**
     * Initializes the scene, renders the opening frame, and starts requestAnimationFrame.
     */
    start() {
      this.backdrop.bake(this.viewport);
      this._render(0);
      this.elements.canvasEl.classList.add('is-ready');
      this.elements.canvasEl.setAttribute(
        'aria-label',
        'Jade Catoptric terrace. Drag either reflector to redirect sunlight, or press 1 or 2 to select one and use the arrow keys to tilt it.'
      );
      this.loop.start();
    }

    pause() {
      this.loop.pause();
      this._syncLoopUi(true);
    }

    resume() {
      this.loop.resume();
      this._syncLoopUi(false);
    }

    togglePause() {
      const paused = this.loop.togglePause();
      this._syncLoopUi(paused);
      return paused;
    }

    /**
     * Cleanly tears down listeners, loop, and viewport observers.
     */
    destroy() {
      this.loop.destroy();
      if (this._unsubscribeResize) {
        this._unsubscribeResize();
      }
      this.viewport.destroy();
      this.catoptric.destroy();
      this._unbindControls();
    }

    _update(fixedDt) {
      this.ambience.update(fixedDt);
    }

    _render(alpha) {
      const ctx = this.viewport.ctx;

      // Blit pre-rendered full-bleed pond + imperial terrace architecture
      this.backdrop.draw(ctx, this.viewport);

      // Render animated garden ambience inside logical 1280x720 world coordinates
      this.viewport.applyWorldTransform(ctx);
      this.ambience.render(ctx, alpha);
      this.catoptric.render(ctx);
    }

    _handleMetrics({ fps, paused }) {
      const fpsEl = this.elements.fpsReadoutEl;
      if (fpsEl) {
        fpsEl.textContent = paused ? 'Paused' : `${fps} FPS`;
      }
    }

    _syncLoopUi(paused) {
      const { toggleLoopBtn, loopBtnLabelEl, fpsReadoutEl } = this.elements;
      if (toggleLoopBtn) {
        toggleLoopBtn.setAttribute('aria-pressed', String(paused));
      }
      if (loopBtnLabelEl) {
        loopBtnLabelEl.textContent = paused ? 'Resume' : 'Pause';
      }
      if (fpsReadoutEl && paused) {
        fpsReadoutEl.textContent = 'Paused';
      }
    }

    _bindControls() {
      if (this.elements.toggleLoopBtn) {
        this.elements.toggleLoopBtn.addEventListener('click', this._boundTogglePause);
      }
      window.addEventListener('keydown', this._boundKeyDown);
    }

    _unbindControls() {
      if (this.elements.toggleLoopBtn) {
        this.elements.toggleLoopBtn.removeEventListener('click', this._boundTogglePause);
      }
      window.removeEventListener('keydown', this._boundKeyDown);
    }

    _handleKeyDown(event) {
      if (event.repeat) {
        return;
      }
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }
      if (this.catoptric.handleKeyDown(event)) {
        event.preventDefault();
        return;
      }
      if (event.code === 'KeyP') {
        event.preventDefault();
        this.togglePause();
      }
    }
  }

  JadeCatoptric.Game = Game;
})(window);
