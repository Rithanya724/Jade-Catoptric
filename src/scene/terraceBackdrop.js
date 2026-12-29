(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Composes and caches the static Phase 2 imperial terrace garden backdrop
   * (MountainSkyLayer + ArchitectureLayer + FloraLayer) onto a DPR-matched offscreen canvas.
   */
  class TerraceBackdrop {
    /**
     * @param {object} config JadeCatoptric.CONFIG
     */
    constructor(config) {
      this.config = config;
      this.mountainSky = new JadeCatoptric.MountainSkyLayer(config);
      this.architecture = new JadeCatoptric.ArchitectureLayer(config);
      this.flora = new JadeCatoptric.FloraLayer(config);

      this._canvas = document.createElement('canvas');
      this._ctx = this._canvas.getContext('2d', { alpha: false });
      this._cssWidth = 0;
      this._cssHeight = 0;
      this._dpr = 1;
    }

    /**
     * Returns the canonical anchor positions of the four terrace corner lanterns.
     * @returns {Array<{ x: number, y: number, phase: number }>}
     */
    getLanternAnchors() {
      return this.architecture.getLanternAnchors();
    }

    /**
     * Returns the canonical anchor positions of the pavilion hanging silk lanterns.
     * @returns {Array<{ x: number, y: number, phase: number }>}
     */
    getPavilionLanternAnchors() {
      return this.architecture.getPavilionLanternAnchors();
    }

    /**
     * Re-bakes the static environment layers if viewport dimensions or DPR changed.
     * @param {Viewport} viewport
     */
    bake(viewport) {
      if (
        this._cssWidth === viewport.cssWidth &&
        this._cssHeight === viewport.cssHeight &&
        this._dpr === viewport.dpr
      ) {
        return;
      }

      this._cssWidth = viewport.cssWidth;
      this._cssHeight = viewport.cssHeight;
      this._dpr = viewport.dpr;

      this._canvas.width = Math.max(1, Math.round(viewport.cssWidth * viewport.dpr));
      this._canvas.height = Math.max(1, Math.round(viewport.cssHeight * viewport.dpr));

      const ctx = this._ctx;

      // 1. Full-bleed golden sky & reflecting pond extending seamlessly across any aspect ratio
      viewport.applyCssTransform(ctx);
      this.mountainSky.drawFullBleedBackground(ctx, viewport);

      // 2. Centered logical world layers (mountains -> architecture -> ornamental flora)
      viewport.applyWorldTransform(ctx);
      this.mountainSky.drawWorldHorizon(ctx);
      this.architecture.draw(ctx);
      this.flora.draw(ctx);
    }

    /**
     * Blits the pre-rendered static backdrop onto the main canvas.
     * @param {CanvasRenderingContext2D} targetCtx
     * @param {Viewport} viewport
     */
    draw(targetCtx, viewport) {
      this.bake(viewport);
      viewport.applyCssTransform(targetCtx);
      targetCtx.drawImage(this._canvas, 0, 0, viewport.cssWidth, viewport.cssHeight);
    }
  }

  JadeCatoptric.TerraceBackdrop = TerraceBackdrop;
})(window);
