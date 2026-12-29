(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Manages responsive single-screen canvas sizing, devicePixelRatio scaling,
   * and centered uniform containment of the logical game world.
   */
  class Viewport {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {HTMLElement} container
     * @param {{ worldWidth: number, worldHeight: number, maxDpr?: number }} options
     */
    constructor(canvas, container, options) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext('2d', { alpha: false });

      this.worldWidth = options.worldWidth;
      this.worldHeight = options.worldHeight;
      this.maxDpr = options.maxDpr || 2.5;

      this.cssWidth = 0;
      this.cssHeight = 0;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this._resizeListeners = new Set();
      this._boundHandleResize = this._handleResize.bind(this);
      this._resizeObserver = null;

      this._bindEvents();
      this.measure();
    }

    /**
     * Subscribes a callback invoked whenever canvas dimensions or DPR change.
     * @param {(viewport: Viewport) => void} callback
     * @returns {() => void} Unsubscribe function
     */
    onResize(callback) {
      this._resizeListeners.add(callback);
      return () => this._resizeListeners.delete(callback);
    }

    /**
     * Measures container bounds, updates backing store resolution, and recomputes
     * centered uniform scaling for the logical world.
     * @returns {boolean} True if dimensions or DPR changed
     */
    measure() {
      const rect = this.container.getBoundingClientRect();
      const cssWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
      const cssHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);

      const unchanged =
        cssWidth === this.cssWidth &&
        cssHeight === this.cssHeight &&
        dpr === this.dpr;

      if (unchanged) {
        return false;
      }

      this.cssWidth = cssWidth;
      this.cssHeight = cssHeight;
      this.dpr = dpr;

      this.canvas.width = Math.max(1, Math.round(cssWidth * dpr));
      this.canvas.height = Math.max(1, Math.round(cssHeight * dpr));

      // Fit the entire logical world inside the viewport without distortion
      this.scale = Math.min(cssWidth / this.worldWidth, cssHeight / this.worldHeight);
      this.offsetX = (cssWidth - this.worldWidth * this.scale) * 0.5;
      this.offsetY = (cssHeight - this.worldHeight * this.scale) * 0.5;

      for (const listener of this._resizeListeners) {
        listener(this);
      }

      return true;
    }

    /**
     * Sets transform to full-viewport CSS pixel coordinates scaled by DPR.
     * @param {CanvasRenderingContext2D} [ctx]
     */
    applyCssTransform(ctx = this.ctx) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /**
     * Sets transform to centered logical world coordinates (0..worldWidth, 0..worldHeight).
     * @param {CanvasRenderingContext2D} [ctx]
     */
    applyWorldTransform(ctx = this.ctx) {
      const s = this.dpr * this.scale;
      ctx.setTransform(s, 0, 0, s, this.dpr * this.offsetX, this.dpr * this.offsetY);
    }

    /**
     * Converts client pointer coordinates (e.g. MouseEvent.clientX/Y) into logical world space.
     * @param {number} clientX
     * @param {number} clientY
     * @returns {{ x: number, y: number }}
     */
    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      return {
        x: (localX - this.offsetX) / this.scale,
        y: (localY - this.offsetY) / this.scale
      };
    }

    /**
     * Converts logical world coordinates into CSS pixel coordinates inside the canvas.
     * @param {number} worldX
     * @param {number} worldY
     * @returns {{ x: number, y: number }}
     */
    worldToScreen(worldX, worldY) {
      return {
        x: worldX * this.scale + this.offsetX,
        y: worldY * this.scale + this.offsetY
      };
    }

    _bindEvents() {
      if (typeof ResizeObserver === 'function') {
        this._resizeObserver = new ResizeObserver(this._boundHandleResize);
        this._resizeObserver.observe(this.container);
      }
      window.addEventListener('resize', this._boundHandleResize, { passive: true });
      window.addEventListener('orientationchange', this._boundHandleResize, { passive: true });
    }

    _handleResize() {
      this.measure();
    }

    destroy() {
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }
      window.removeEventListener('resize', this._boundHandleResize);
      window.removeEventListener('orientationchange', this._boundHandleResize);
      this._resizeListeners.clear();
    }
  }

  JadeCatoptric.Viewport = Viewport;
})(window);
