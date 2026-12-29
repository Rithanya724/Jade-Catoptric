(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Fixed-timestep requestAnimationFrame game loop with clamped frame deltas,
   * tab-visibility protection, pause control, and smoothed FPS reporting.
   */
  class GameLoop {
    /**
     * @param {{
     *   fixedStep?: number,
     *   maxFrameDelta?: number,
     *   maxSubSteps?: number,
     *   metricsIntervalMs?: number,
     *   onUpdate: (fixedDt: number, simTime: number) => void,
     *   onRender: (alpha: number, frameDt: number, elapsedTime: number) => void,
     *   onMetrics?: (metrics: { fps: number, paused: boolean }) => void
     * }} options
     */
    constructor(options) {
      this.fixedStep = options.fixedStep || 1 / 60;
      this.maxFrameDelta = options.maxFrameDelta || 0.05;
      this.maxSubSteps = options.maxSubSteps || 4;
      this.metricsIntervalMs = options.metricsIntervalMs || 250;

      this.onUpdate = options.onUpdate;
      this.onRender = options.onRender;
      this.onMetrics = options.onMetrics || null;

      this._rafId = null;
      this._running = false;
      this._paused = false;
      this._lastTimestamp = null;
      this._accumulator = 0;
      this._simTime = 0;

      this._fps = 60;
      this._lastMetricsNotify = 0;

      this._boundTick = this._tick.bind(this);
      this._boundVisibilityChange = this._handleVisibilityChange.bind(this);
      document.addEventListener('visibilitychange', this._boundVisibilityChange);
    }

    get isRunning() {
      return this._running;
    }

    get isPaused() {
      return this._paused;
    }

    get fps() {
      return this._fps;
    }

    /**
     * Starts the requestAnimationFrame loop.
     */
    start() {
      if (this._running) {
        return;
      }
      this._running = true;
      this._lastTimestamp = null;
      this._lastMetricsNotify = performance.now();
      this._rafId = window.requestAnimationFrame(this._boundTick);
    }

    /**
     * Stops the loop completely and cancels any pending animation frame.
     */
    stop() {
      if (!this._running) {
        return;
      }
      this._running = false;
      if (this._rafId !== null) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      this._lastTimestamp = null;
    }

    /**
     * Pauses simulation updates while rendering a clean resting frame.
     */
    pause() {
      if (this._paused) {
        return;
      }
      this._paused = true;
      this._accumulator = 0;
      this._emitMetrics(true);
    }

    /**
     * Resumes simulation updates seamlessly without a time jump.
     */
    resume() {
      if (!this._paused) {
        return;
      }
      this._paused = false;
      this._lastTimestamp = null;
      this._emitMetrics(true);
    }

    /**
     * Toggles between paused and active simulation states.
     * @returns {boolean} New paused state
     */
    togglePause() {
      if (this._paused) {
        this.resume();
      } else {
        this.pause();
      }
      return this._paused;
    }

    /**
     * Releases listeners and halts the animation loop.
     */
    destroy() {
      this.stop();
      document.removeEventListener('visibilitychange', this._boundVisibilityChange);
    }

    _tick(timestamp) {
      if (!this._running) {
        return;
      }

      if (this._lastTimestamp === null) {
        this._lastTimestamp = timestamp;
      }

      const rawSeconds = Math.max(0, (timestamp - this._lastTimestamp) / 1000);
      const frameDt = Math.min(rawSeconds, this.maxFrameDelta);
      this._lastTimestamp = timestamp;

      if (rawSeconds > 0.0005) {
        const instantFps = Math.min(240, 1 / rawSeconds);
        this._fps = this._fps * 0.9 + instantFps * 0.1;
      }

      if (!this._paused) {
        this._accumulator += frameDt;
        let subSteps = 0;

        while (this._accumulator >= this.fixedStep && subSteps < this.maxSubSteps) {
          this._simTime += this.fixedStep;
          this.onUpdate(this.fixedStep, this._simTime);
          this._accumulator -= this.fixedStep;
          subSteps++;
        }

        // Drop excess backlog if the browser stalled beyond maxSubSteps
        if (subSteps >= this.maxSubSteps && this._accumulator > this.fixedStep) {
          this._accumulator = 0;
        }
      }

      const alpha = this._paused ? 0 : this._accumulator / this.fixedStep;
      this.onRender(alpha, this._paused ? 0 : frameDt, this._simTime);

      if (this.onMetrics && timestamp - this._lastMetricsNotify >= this.metricsIntervalMs) {
        this._lastMetricsNotify = timestamp;
        this._emitMetrics(false);
      }

      this._rafId = window.requestAnimationFrame(this._boundTick);
    }

    _emitMetrics(force) {
      if (!this.onMetrics) {
        return;
      }
      if (force) {
        this._lastMetricsNotify = performance.now();
      }
      this.onMetrics({
        fps: Math.round(this._fps),
        paused: this._paused
      });
    }

    _handleVisibilityChange() {
      // Reset timestamp on return so switching tabs never causes a time jump
      if (document.visibilityState === 'visible') {
        this._lastTimestamp = null;
      }
    }
  }

  JadeCatoptric.GameLoop = GameLoop;
})(window);
