(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Renders the golden-hour sky, full-bleed reflecting pond base, glowing sun,
   * layered Shan-Shui distant mountains, valley mist, and diagonal sunlight washes.
   */
  class MountainSkyLayer {
    /**
     * @param {object} config JadeCatoptric.CONFIG
     */
    constructor(config) {
      this.config = config;
    }

    /**
     * Draws full-viewport sky and pond gradients anchored to the logical horizon line
     * so ultrawide, 16:9, 4:3, and portrait screens fill seamlessly with zero seams.
     * @param {CanvasRenderingContext2D} ctx
     * @param {Viewport} viewport
     */
    drawFullBleedBackground(ctx, viewport) {
      const { WORLD, SUN, THEME } = this.config;
      const w = viewport.cssWidth;
      const h = viewport.cssHeight;
      const horizonY = Math.max(1, Math.min(h - 1, viewport.offsetY + WORLD.HORIZON_Y * viewport.scale));
      const sunScreen = viewport.worldToScreen(SUN.X, SUN.Y);

      // 1. Upper sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, THEME.SKY_ZENITH);
      skyGrad.addColorStop(0.42, THEME.SKY_MID);
      skyGrad.addColorStop(0.76, THEME.SKY_WARM);
      skyGrad.addColorStop(1, THEME.SKY_HORIZON);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // 2. Solar atmospheric bloom across sky & upper horizon
      const bloomR = Math.max(w, h) * 0.45;
      const solarBloom = ctx.createRadialGradient(
        sunScreen.x,
        sunScreen.y,
        4,
        sunScreen.x,
        sunScreen.y,
        bloomR
      );
      solarBloom.addColorStop(0, 'rgba(255, 240, 192, 0.56)');
      solarBloom.addColorStop(0.22, 'rgba(248, 200, 114, 0.3)');
      solarBloom.addColorStop(0.58, 'rgba(218, 160, 88, 0.1)');
      solarBloom.addColorStop(1, 'rgba(22, 43, 47, 0)');
      ctx.fillStyle = solarBloom;
      ctx.fillRect(0, 0, w, horizonY + bloomR * 0.25);

      // 3. Lower jade reflecting pond gradient
      const pondGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      pondGrad.addColorStop(0, THEME.POND_LIGHT);
      pondGrad.addColorStop(0.26, THEME.POND_MID);
      pondGrad.addColorStop(0.68, THEME.POND_DARK);
      pondGrad.addColorStop(1, THEME.OUTER_DEEP);
      ctx.fillStyle = pondGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Warm horizon water glow beneath the sun pass
      const waterGlow = ctx.createRadialGradient(
        sunScreen.x,
        horizonY + 18 * viewport.scale,
        6,
        sunScreen.x,
        horizonY + 35 * viewport.scale,
        w * 0.42
      );
      waterGlow.addColorStop(0, 'rgba(245, 201, 116, 0.22)');
      waterGlow.addColorStop(0.45, 'rgba(130, 184, 152, 0.08)');
      waterGlow.addColorStop(1, 'rgba(16, 35, 30, 0)');
      ctx.fillStyle = waterGlow;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Soft perimeter vignette to keep focus centered on the imperial terrace
      const vignette = ctx.createRadialGradient(
        w * 0.5,
        h * 0.52,
        Math.min(w, h) * 0.34,
        w * 0.5,
        h * 0.5,
        Math.hypot(w, h) * 0.56
      );
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(5, 11, 9, 0.36)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);
    }

    /**
     * Draws the sun orb, distant mountain ridges, misty valleys, shoreline embankment,
     * and subtle sunlit shafts in logical world space.
     * @param {CanvasRenderingContext2D} ctx
     */
    drawWorldHorizon(ctx) {
      const { WORLD, SUN, THEME } = this.config;
      const horizonY = WORLD.HORIZON_Y;

      this._drawSolarDisc(ctx, SUN, THEME);

      // Extended X range ensures continuous mountain silhouettes on ultrawide screens
      const farPeaks = [
        [-420, 132], [-240, 84], [-80, 114], [85, 66], [225, 102],
        [360, 72], [472, 110], [585, 74], [735, 96], [890, 58],
        [1040, 102], [1195, 68], [1360, 106], [1540, 76], [1720, 132]
      ];
      this._drawMountainRidge(ctx, farPeaks, horizonY, THEME.MTN_FAR, 'rgba(255, 224, 158, 0.2)', 0.72);

      this._drawValleyMistBand(ctx, horizonY - 44, 40, 'rgba(248, 224, 174, 0.2)');

      const midPeaks = [
        [-420, 142], [-210, 102], [-35, 124], [125, 84], [275, 120],
        [415, 106], [525, 122], [670, 82], [810, 114], [975, 76],
        [1135, 110], [1310, 90], [1500, 122], [1720, 144]
      ];
      this._drawMountainRidge(ctx, midPeaks, horizonY, THEME.MTN_MID, THEME.MTN_RIM_GOLD, 0.9);

      this._drawValleyMistBand(ctx, horizonY - 24, 28, 'rgba(235, 214, 172, 0.16)');

      const nearFoothills = [
        [-420, 156], [-180, 132], [20, 144], [190, 128], [350, 148],
        [520, 138], [690, 132], [855, 144], [1020, 128], [1185, 142],
        [1390, 134], [1720, 158]
      ];
      this._drawMountainRidge(ctx, nearFoothills, horizonY, THEME.MTN_NEAR, 'rgba(236, 198, 124, 0.18)', 1);

      this._drawFarShoreBank(ctx, horizonY);
      this._drawStaticSunbeams(ctx, SUN);
    }

    _drawSolarDisc(ctx, sun, theme) {
      ctx.save();

      // Inner warm corona
      const glow = ctx.createRadialGradient(sun.X, sun.Y, sun.CORE_RADIUS * 0.4, sun.X, sun.Y, sun.GLOW_RADIUS);
      glow.addColorStop(0, 'rgba(255, 245, 206, 0.85)');
      glow.addColorStop(0.16, theme.SUN_HALO);
      glow.addColorStop(0.55, 'rgba(243, 189, 102, 0.14)');
      glow.addColorStop(1, 'rgba(243, 189, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sun.X, sun.Y, sun.GLOW_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      // Soft sun disc
      const orb = ctx.createRadialGradient(sun.X, sun.Y, 2, sun.X, sun.Y, sun.CORE_RADIUS);
      orb.addColorStop(0, theme.SUN_CORE);
      orb.addColorStop(0.7, theme.SUN_INNER);
      orb.addColorStop(1, 'rgba(255, 215, 130, 0)');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(sun.X, sun.Y, sun.CORE_RADIUS * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawMountainRidge(ctx, points, baseY, fillColor, rimColor, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Smooth curved karst-mountain ridge path
      ctx.beginPath();
      ctx.moveTo(points[0][0], baseY + 6);
      ctx.lineTo(points[0][0], points[0][1]);

      for (let i = 0; i < points.length - 1; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[i + 1];
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        ctx.quadraticCurveTo(x0, y0, mx, my);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.lineTo(last[0], baseY + 6);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, 65, 0, baseY);
      grad.addColorStop(0, fillColor);
      grad.addColorStop(1, 'rgba(22, 42, 37, 0.92)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Delicate golden rim highlight along mountain crests
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 0; i < points.length - 1; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[i + 1];
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        ctx.quadraticCurveTo(x0, y0, mx, my);
      }
      ctx.stroke();

      ctx.restore();
    }

    _drawValleyMistBand(ctx, y, height, color) {
      ctx.save();
      const mist = ctx.createLinearGradient(0, y, 0, y + height);
      mist.addColorStop(0, 'rgba(248, 224, 174, 0)');
      mist.addColorStop(0.5, color);
      mist.addColorStop(1, 'rgba(248, 224, 174, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(-420, y, 2140, height);
      ctx.restore();
    }

    _drawFarShoreBank(ctx, horizonY) {
      // Distant dark jade shoreline sill separating foothills from pond water
      ctx.save();
      ctx.fillStyle = '#152923';
      ctx.fillRect(-420, horizonY - 2, 2140, 8);

      ctx.strokeStyle = 'rgba(244, 212, 142, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-420, horizonY + 5);
      ctx.lineTo(1720, horizonY + 5);
      ctx.stroke();
      ctx.restore();
    }

    _drawStaticSunbeams(ctx, sun) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const shafts = [
        { spreadA: -0.06, spreadB: 0.12, len: 680, opacity: 0.055 },
        { spreadA: 0.22, spreadB: 0.44, len: 760, opacity: 0.06 },
        { spreadA: 0.56, spreadB: 0.78, len: 690, opacity: 0.045 }
      ];

      for (const s of shafts) {
        const a1 = Math.PI * 0.26 + s.spreadA;
        const a2 = Math.PI * 0.26 + s.spreadB;
        const x1 = sun.X + Math.cos(a1) * s.len;
        const y1 = sun.Y + Math.sin(a1) * s.len;
        const x2 = sun.X + Math.cos(a2) * s.len;
        const y2 = sun.Y + Math.sin(a2) * s.len;

        const grad = ctx.createLinearGradient(sun.X, sun.Y, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        grad.addColorStop(0, `rgba(255, 226, 154, ${s.opacity})`);
        grad.addColorStop(0.6, `rgba(245, 200, 118, ${(s.opacity * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(245, 200, 118, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sun.X, sun.Y);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  JadeCatoptric.MountainSkyLayer = MountainSkyLayer;
})(window);
