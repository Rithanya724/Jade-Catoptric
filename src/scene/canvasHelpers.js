(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Shared deterministic math and Canvas 2D geometry utilities for scene layers.
   */
  const CanvasHelpers = {
    /**
     * Deterministic pseudo-random value in [0, 1) so resize re-bakes stay consistent.
     * @param {number} seed
     * @returns {number}
     */
    seededValue(seed) {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
      return x - Math.floor(x);
    },

    /**
     * Linearly interpolates between a and b using factor t.
     * @param {number} a
     * @param {number} b
     * @param {number} t
     * @returns {number}
     */
    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    /**
     * Traces a rounded rectangle path.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {number} r
     */
    traceRoundedRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    },

    /**
     * Traces a regular polygon centered at (cx, cy).
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx
     * @param {number} cy
     * @param {number} radius
     * @param {number} sides
     * @param {number} [rotation]
     */
    tracePolygon(ctx, cx, cy, radius, sides, rotation = 0) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = rotation + (i * Math.PI * 2) / sides;
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
    },

    /**
     * Draws a traditional upturned Chinese swept eave roof tier with ribbed tiles and golden ridge finials.
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} theme
     * @param {number} cx Center X
     * @param {number} baseY Bottom eave baseline Y
     * @param {number} halfWidth Half span of the eaves
     * @param {number} height Roof pitch height
     * @param {number} [topHalfWidth] Flat ridge width (0 for pointed pavilion spire)
     */
    drawChineseRoofTier(ctx, theme, cx, baseY, halfWidth, height, topHalfWidth = 0) {
      const topY = baseY - height;
      const tipLift = height * 0.24;

      // Soft underside eave shadow
      ctx.fillStyle = 'rgba(8, 14, 12, 0.42)';
      ctx.beginPath();
      ctx.moveTo(cx - halfWidth + 4, baseY - tipLift + 5);
      ctx.quadraticCurveTo(cx, baseY + 10, cx + halfWidth - 4, baseY - tipLift + 5);
      ctx.lineTo(cx + halfWidth * 0.72, baseY + 2);
      ctx.lineTo(cx - halfWidth * 0.72, baseY + 2);
      ctx.closePath();
      ctx.fill();

      // Main curved glazed-tile roof silhouette
      const roofGrad = ctx.createLinearGradient(cx - halfWidth, topY, cx + halfWidth, baseY);
      roofGrad.addColorStop(0, '#36524d');
      roofGrad.addColorStop(0.55, theme.ROOF_TILE);
      roofGrad.addColorStop(1, theme.ROOF_DARK);

      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(cx - topHalfWidth, topY);
      if (topHalfWidth > 0) {
        ctx.lineTo(cx + topHalfWidth, topY);
      }
      ctx.quadraticCurveTo(
        cx + halfWidth * 0.56,
        baseY - height * 0.28,
        cx + halfWidth,
        baseY - tipLift
      );
      ctx.quadraticCurveTo(cx, baseY + 4, cx - halfWidth, baseY - tipLift);
      ctx.quadraticCurveTo(
        cx - halfWidth * 0.56,
        baseY - height * 0.28,
        cx - topHalfWidth,
        topY
      );
      ctx.closePath();
      ctx.fill();

      // Subtle ceramic tile ribs
      ctx.strokeStyle = 'rgba(235, 215, 166, 0.14)';
      ctx.lineWidth = 1;
      const ribCount = Math.max(4, Math.floor(halfWidth / 11));
      for (let i = -ribCount; i <= ribCount; i++) {
        const t = i / ribCount;
        const rxTop = cx + t * topHalfWidth;
        const rxBot = cx + t * (halfWidth * 0.88);
        const ryBot = baseY - Math.abs(t) * tipLift * 0.45;
        ctx.beginPath();
        ctx.moveTo(rxTop, topY + 2);
        ctx.quadraticCurveTo((rxTop + rxBot) * 0.5, baseY - height * 0.35, rxBot, ryBot);
        ctx.stroke();
      }

      // Golden sunlit rim along left slope & upturned eaves
      ctx.strokeStyle = theme.ROOF_RIDGE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - halfWidth, baseY - tipLift);
      ctx.quadraticCurveTo(cx - halfWidth * 0.56, baseY - height * 0.28, cx - topHalfWidth, topY);
      if (topHalfWidth > 0) {
        ctx.lineTo(cx + topHalfWidth, topY);
      }
      ctx.stroke();

      // Eave trim line
      ctx.strokeStyle = 'rgba(244, 223, 169, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - halfWidth, baseY - tipLift);
      ctx.quadraticCurveTo(cx, baseY + 4, cx + halfWidth, baseY - tipLift);
      ctx.stroke();

      // Ornamental ridge finials / chiwen curls at corners
      ctx.fillStyle = theme.GOLD_LIGHT;
      ctx.beginPath();
      ctx.arc(cx - halfWidth, baseY - tipLift - 1, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + halfWidth, baseY - tipLift - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  JadeCatoptric.CanvasHelpers = CanvasHelpers;
})(window);
