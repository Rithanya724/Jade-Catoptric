(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Renders traditional Chinese garden architecture, ancient stepped stone platforms,
   * jade decorative monuments, marble balustrades, and corner stone lanterns.
   */
  class ArchitectureLayer {
    /**
     * @param {object} config JadeCatoptric.CONFIG
     */
    constructor(config) {
      this.config = config;
    }

    /**
     * Canonical world positions of the four terrace corner stone lanterns.
     * @returns {Array<{ x: number, y: number, phase: number }>}
     */
    getLanternAnchors() {
      const t = this.config.TERRACE;
      const pad = t.BALUSTRADE_OFFSET + 10;
      return [
        { x: t.X - pad, y: t.Y - pad, phase: 0.0 },
        { x: t.X + t.WIDTH + pad, y: t.Y - pad, phase: 1.6 },
        { x: t.X - pad, y: t.Y + t.HEIGHT + pad, phase: 3.1 },
        { x: t.X + t.WIDTH + pad, y: t.Y + t.HEIGHT + pad, phase: 4.7 }
      ];
    }

    /**
     * Canonical anchor points for warm hanging silk lanterns under pavilion eaves.
     * @returns {Array<{ x: number, y: number, phase: number }>}
     */
    getPavilionLanternAnchors() {
      return [
        { x: 162, y: 126, phase: 0.9 },
        { x: 1118, y: 128, phase: 2.5 }
      ];
    }

    /**
     * Draws background shoreline pavilions, arched stone causeways, flanking jade-crowned
     * stone platforms, and the central ancient stone terrace courtyard.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      this._drawShorelinePavilionLeft(ctx);
      this._drawShorelineVerandaRight(ctx);
      this._drawCausewaysAndSteppingStones(ctx);
      this._drawSideStonePlatforms(ctx);
      this._drawMainTerracePlinthAndSteps(ctx);
      this._drawCourtyardFloor(ctx);
      this._drawCentralJadeMedallion(ctx);
      this._drawBalustrade(ctx);
      this._drawCornerLanterns(ctx);
    }

    _drawShorelinePavilionLeft(ctx) {
      const { THEME } = this.config;
      const { traceRoundedRect, drawChineseRoofTier } = JadeCatoptric.CanvasHelpers;
      const cx = 162;
      const deckY = 164;

      ctx.save();

      // Water reflection silhouette beneath stone promontory
      ctx.fillStyle = 'rgba(10, 22, 18, 0.45)';
      traceRoundedRect(ctx, cx - 72, deckY + 6, 144, 34, 6);
      ctx.fill();

      // Ancient stone headland platform
      const cliffGrad = ctx.createLinearGradient(0, deckY - 6, 0, deckY + 26);
      cliffGrad.addColorStop(0, THEME.MARBLE_MID);
      cliffGrad.addColorStop(0.55, THEME.MARBLE_DARK);
      cliffGrad.addColorStop(1, THEME.PLINTH_SIDE);
      ctx.fillStyle = cliffGrad;
      ctx.strokeStyle = THEME.MARBLE_SEAM;
      ctx.lineWidth = 1.2;
      traceRoundedRect(ctx, cx - 68, deckY - 4, 136, 26, 4);
      ctx.fill();
      ctx.stroke();

      // Vermilion lacquered pavilion columns
      const colOffsets = [-34, -13, 13, 34];
      for (const ox of colOffsets) {
        ctx.fillStyle = THEME.TIMBER_SHADOW;
        ctx.fillRect(cx + ox - 3, deckY - 54, 6, 50);
        ctx.fillStyle = THEME.TIMBER_VERMILION;
        ctx.fillRect(cx + ox - 3, deckY - 54, 3.5, 50);

        // White marble column plinth bases
        ctx.fillStyle = THEME.MARBLE_LIGHT;
        ctx.fillRect(cx + ox - 4.5, deckY - 7, 9, 4);
      }

      // Traditional timber balustrade between outer columns
      ctx.strokeStyle = THEME.TIMBER_VERMILION;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 34, deckY - 17);
      ctx.lineTo(cx - 13, deckY - 17);
      ctx.moveTo(cx + 13, deckY - 17);
      ctx.lineTo(cx + 34, deckY - 17);
      ctx.stroke();

      // Double-eave upturned Chinese pavilion roofs
      drawChineseRoofTier(ctx, THEME, cx, deckY - 48, 60, 18, 22);
      drawChineseRoofTier(ctx, THEME, cx, deckY - 68, 40, 21, 0);

      // Golden gourd finial spire (Bao Ding)
      ctx.fillStyle = THEME.GOLD_LIGHT;
      ctx.beginPath();
      ctx.arc(cx, deckY - 91, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 2.2, deckY - 91);
      ctx.lineTo(cx, deckY - 98);
      ctx.lineTo(cx + 2.2, deckY - 91);
      ctx.closePath();
      ctx.fill();

      // Hanging red silk lantern under center eaves
      this._drawSilkLantern(ctx, cx, deckY - 38);

      ctx.restore();
    }

    _drawShorelineVerandaRight(ctx) {
      const { THEME } = this.config;
      const { traceRoundedRect, drawChineseRoofTier } = JadeCatoptric.CanvasHelpers;
      const cx = 1118;
      const deckY = 166;

      ctx.save();

      // Stone terrace embankment above eastern pond shore
      ctx.fillStyle = 'rgba(10, 22, 18, 0.44)';
      traceRoundedRect(ctx, cx - 86, deckY + 6, 172, 32, 6);
      ctx.fill();

      const bankGrad = ctx.createLinearGradient(0, deckY - 5, 0, deckY + 24);
      bankGrad.addColorStop(0, THEME.MARBLE_MID);
      bankGrad.addColorStop(1, THEME.PLINTH_SIDE);
      ctx.fillStyle = bankGrad;
      ctx.strokeStyle = THEME.MARBLE_SEAM;
      ctx.lineWidth = 1.2;
      traceRoundedRect(ctx, cx - 82, deckY - 4, 164, 24, 4);
      ctx.fill();
      ctx.stroke();

      // Back garden wall with golden-lit Moon Gate (Yue Dong Men) opening
      ctx.fillStyle = '#d3cdbc';
      ctx.fillRect(cx - 64, deckY - 52, 128, 48);

      // Moon Gate arch revealing warm golden mist behind
      const gateGrad = ctx.createRadialGradient(cx, deckY - 26, 2, cx, deckY - 24, 20);
      gateGrad.addColorStop(0, '#f7d893');
      gateGrad.addColorStop(1, '#58695e');
      ctx.fillStyle = gateGrad;
      ctx.beginPath();
      ctx.arc(cx, deckY - 25, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.TIMBER_VERMILION;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Flanking lattice windows & lacquered columns
      for (const side of [-1, 1]) {
        const wx = cx + side * 38;
        ctx.fillStyle = '#243a33';
        ctx.fillRect(wx - 12, deckY - 42, 24, 22);
        ctx.strokeStyle = THEME.SCREEN_LATTICE;
        ctx.lineWidth = 1;
        ctx.strokeRect(wx - 12, deckY - 42, 24, 22);
        ctx.beginPath();
        ctx.moveTo(wx, deckY - 42);
        ctx.lineTo(wx, deckY - 20);
        ctx.moveTo(wx - 12, deckY - 31);
        ctx.lineTo(wx + 12, deckY - 31);
        ctx.stroke();
      }

      for (const ox of [-64, -22, 22, 64]) {
        ctx.fillStyle = THEME.TIMBER_VERMILION;
        ctx.fillRect(cx + ox - 3, deckY - 54, 6, 50);
      }

      // Sweeping Xieshan-style veranda roof
      drawChineseRoofTier(ctx, THEME, cx, deckY - 51, 86, 32, 34);
      this._drawSilkLantern(ctx, cx, deckY - 40);

      ctx.restore();
    }

    _drawSilkLantern(ctx, x, y) {
      const { THEME } = this.config;
      ctx.strokeStyle = THEME.GOLD_DARK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x, y - 5);
      ctx.stroke();

      ctx.fillStyle = THEME.SILK_LANTERN;
      ctx.beginPath();
      ctx.ellipse(x, y, 4.8, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.LANTERN_CORE;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.GOLD_MID;
      ctx.fillRect(x - 3, y - 6.5, 6, 1.8);
      ctx.fillRect(x - 2.5, y + 5, 5, 1.6);
    }

    _drawCausewaysAndSteppingStones(ctx) {
      const { THEME } = this.config;
      const { traceRoundedRect } = JadeCatoptric.CanvasHelpers;

      // Subtle arched stone bridges / water stepping stones linking side islands & shores
      const stones = [
        // Northwest stone stepping path from pavilion promontory toward terrace
        { x: 224, y: 186, w: 22, h: 11, rot: 0.25 },
        { x: 245, y: 202, w: 21, h: 11, rot: 0.35 },
        // Northeast stepping stones from veranda embankment
        { x: 1034, y: 186, w: 22, h: 11, rot: -0.25 },
        { x: 1014, y: 202, w: 21, h: 11, rot: -0.35 },
        // Left platform bridge stones to central courtyard
        { x: 224, y: 429, w: 22, h: 18, rot: 0 },
        { x: 250, y: 429, w: 22, h: 18, rot: 0 },
        // Right platform bridge stones to central courtyard
        { x: 1008, y: 429, w: 22, h: 18, rot: 0 },
        { x: 1034, y: 429, w: 22, h: 18, rot: 0 }
      ];

      ctx.save();
      for (const s of stones) {
        ctx.save();
        ctx.translate(s.x + s.w * 0.5, s.y + s.h * 0.5);
        ctx.rotate(s.rot);

        ctx.fillStyle = THEME.PLINTH_SHADOW;
        traceRoundedRect(ctx, -s.w * 0.5 + 1, -s.h * 0.5 + 4, s.w, s.h, 4);
        ctx.fill();

        ctx.fillStyle = THEME.MARBLE_MID;
        ctx.strokeStyle = THEME.MARBLE_SEAM;
        ctx.lineWidth = 1;
        traceRoundedRect(ctx, -s.w * 0.5, -s.h * 0.5, s.w, s.h, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(244, 223, 169, 0.28)';
        ctx.fillRect(-s.w * 0.42, -s.h * 0.42, s.w * 0.84, 1.5);
        ctx.restore();
      }
      ctx.restore();
    }

    _drawSideStonePlatforms(ctx) {
      const { LEFT, RIGHT } = this.config.SIDE_PLATFORMS;

      this._drawAncientStoneIsland(ctx, LEFT);
      this._drawJadeBiDiscMonument(ctx, LEFT.x + LEFT.width * 0.5, LEFT.y + LEFT.height * 0.5);

      this._drawAncientStoneIsland(ctx, RIGHT);
      this._drawJadeCenserMonument(ctx, RIGHT.x + RIGHT.width * 0.5, RIGHT.y + RIGHT.height * 0.5);
    }

    _drawAncientStoneIsland(ctx, box) {
      const { THEME } = this.config;
      const { traceRoundedRect } = JadeCatoptric.CanvasHelpers;

      ctx.save();

      // Pond cast shadow & turquoise water ring
      ctx.fillStyle = THEME.PLINTH_SHADOW;
      traceRoundedRect(ctx, box.x - 5, box.y + 8, box.width + 10, box.height + 14, 10);
      ctx.fill();

      ctx.strokeStyle = 'rgba(138, 206, 182, 0.18)';
      ctx.lineWidth = 1.6;
      traceRoundedRect(ctx, box.x - 2, box.y - 1, box.width + 4, box.height + 14, 10);
      ctx.stroke();

      // Carved stone plinth elevation
      const plinthGrad = ctx.createLinearGradient(0, box.y + box.height - 6, 0, box.y + box.height + 12);
      plinthGrad.addColorStop(0, THEME.MARBLE_DARK);
      plinthGrad.addColorStop(1, THEME.PLINTH_SIDE);
      ctx.fillStyle = plinthGrad;
      traceRoundedRect(ctx, box.x, box.y + box.height - 8, box.width, 20, 6);
      ctx.fill();

      // Top carved marble frame
      const deckGrad = ctx.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
      deckGrad.addColorStop(0, THEME.MARBLE_LIGHT);
      deckGrad.addColorStop(0.55, THEME.MARBLE_MID);
      deckGrad.addColorStop(1, THEME.MARBLE_DARK);
      ctx.fillStyle = deckGrad;
      traceRoundedRect(ctx, box.x, box.y, box.width, box.height, 8);
      ctx.fill();

      // Inner sunken stone platform surface
      const pad = 11;
      ctx.fillStyle = THEME.STONE_BASE;
      ctx.strokeStyle = THEME.GOLD_MID;
      ctx.lineWidth = 1.2;
      traceRoundedRect(ctx, box.x + pad, box.y + pad, box.width - pad * 2, box.height - pad * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Four corner Wangzhu stone finials
      const corners = [
        [box.x + 5, box.y + 5],
        [box.x + box.width - 5, box.y + 5],
        [box.x + 5, box.y + box.height - 5],
        [box.x + box.width - 5, box.y + box.height - 5]
      ];
      for (const [px, py] of corners) {
        this._drawBalustradePost(ctx, px, py);
      }

      ctx.restore();
    }

    _drawJadeBiDiscMonument(ctx, cx, cy) {
      const { THEME } = this.config;
      const { traceRoundedRect } = JadeCatoptric.CanvasHelpers;

      ctx.save();
      ctx.translate(cx, cy + 4);

      // Stone & bronze lotus pedestal
      ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
      ctx.beginPath();
      ctx.ellipse(2, 18, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.GOLD_DARK;
      traceRoundedRect(ctx, -22, 9, 44, 10, 3);
      ctx.fill();
      ctx.strokeStyle = THEME.GOLD_MID;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Upright carved Nephrite Jade Bi-Disc
      const jadeGrad = ctx.createRadialGradient(-8, -14, 3, 0, -8, 28);
      jadeGrad.addColorStop(0, THEME.JADE_GLOW);
      jadeGrad.addColorStop(0.45, THEME.JADE_LIGHT);
      jadeGrad.addColorStop(1, THEME.JADE_DEEP);

      ctx.fillStyle = jadeGrad;
      ctx.beginPath();
      ctx.arc(0, -10, 24, 0, Math.PI * 2);
      ctx.arc(0, -10, 7.5, 0, Math.PI * 2, true);
      ctx.fill('evenodd');

      // Gold rim & inner aperture ring
      ctx.strokeStyle = THEME.GOLD_LIGHT;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -10, 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 223, 169, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -10, 7.5, 0, Math.PI * 2);
      ctx.stroke();

      // Concentric engraved spiral marks
      ctx.strokeStyle = 'rgba(244, 223, 169, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -10, 15.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    _drawJadeCenserMonument(ctx, cx, cy) {
      const { THEME } = this.config;
      const { tracePolygon } = JadeCatoptric.CanvasHelpers;

      ctx.save();
      ctx.translate(cx, cy + 4);

      // Octagonal jade plinth
      ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
      ctx.beginPath();
      ctx.ellipse(2, 14, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      tracePolygon(ctx, 0, 6, 22, 8, Math.PI / 8);
      ctx.fillStyle = THEME.JADE_DEEP;
      ctx.fill();
      ctx.strokeStyle = THEME.GOLD_MID;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Imperial Jade Tripod Censer (Yu Ding)
      ctx.fillStyle = THEME.GOLD_DARK;
      ctx.fillRect(-13, 3, 4, 8);
      ctx.fillRect(9, 3, 4, 8);
      ctx.fillRect(-2, 5, 4, 8);

      const bowlGrad = ctx.createRadialGradient(-5, -8, 2, 0, -4, 18);
      bowlGrad.addColorStop(0, THEME.JADE_GLOW);
      bowlGrad.addColorStop(0.55, THEME.JADE_MID);
      bowlGrad.addColorStop(1, THEME.JADE_DEEP);
      ctx.fillStyle = bowlGrad;
      ctx.beginPath();
      ctx.ellipse(0, -4, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = THEME.GOLD_LIGHT;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Side ear handles
      ctx.strokeStyle = THEME.GOLD_MID;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-16, -6, 4.5, Math.PI * 0.4, Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, -6, 4.5, -Math.PI * 0.6, Math.PI * 0.6);
      ctx.stroke();

      // Pierced dome lid & golden finial
      ctx.fillStyle = THEME.JADE_LIGHT;
      ctx.beginPath();
      ctx.ellipse(0, -14, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = THEME.GOLD_LIGHT;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = THEME.GOLD_LIGHT;
      ctx.beginPath();
      ctx.arc(0, -20, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawMainTerracePlinthAndSteps(ctx) {
      const t = this.config.TERRACE;
      const { THEME } = this.config;
      const { traceRoundedRect, tracePolygon } = JadeCatoptric.CanvasHelpers;
      const pad = t.BALUSTRADE_OFFSET;
      const rx = t.X - pad;
      const ry = t.Y - pad;
      const rw = t.WIDTH + pad * 2;
      const rh = t.HEIGHT + pad * 2;

      // Soft cast shadow onto the pond water (directional from upper-left sun)
      ctx.fillStyle = THEME.PLINTH_SHADOW;
      traceRoundedRect(ctx, rx - 5, ry + 9, rw + 18, rh + t.PLINTH_DEPTH + 12, 14);
      ctx.fill();

      // Subtle turquoise water contact rim around the marble plinth
      ctx.strokeStyle = 'rgba(138, 206, 182, 0.18)';
      ctx.lineWidth = 2;
      traceRoundedRect(ctx, rx - 3, ry - 2, rw + 6, rh + t.PLINTH_DEPTH + 4, 12);
      ctx.stroke();

      // Corner stone pier foundations supporting the four terrace lanterns
      for (const l of this.getLanternAnchors()) {
        ctx.fillStyle = THEME.PLINTH_SHADOW;
        tracePolygon(ctx, l.x + 3, l.y + 8, 22, 8, Math.PI / 8);
        ctx.fill();

        ctx.fillStyle = THEME.PLINTH_SIDE;
        tracePolygon(ctx, l.x, l.y + 6, 20, 8, Math.PI / 8);
        ctx.fill();

        ctx.fillStyle = THEME.MARBLE_DARK;
        ctx.strokeStyle = THEME.MARBLE_SEAM;
        ctx.lineWidth = 1;
        tracePolygon(ctx, l.x, l.y, 20, 8, Math.PI / 8);
        ctx.fill();
        ctx.stroke();
      }

      // South vertical marble plinth elevation with subtle carved panel reliefs
      const plinthGrad = ctx.createLinearGradient(0, ry + rh - 6, 0, ry + rh + t.PLINTH_DEPTH);
      plinthGrad.addColorStop(0, THEME.MARBLE_DARK);
      plinthGrad.addColorStop(1, THEME.PLINTH_SIDE);
      ctx.fillStyle = plinthGrad;
      traceRoundedRect(ctx, rx, ry + rh - 10, rw, t.PLINTH_DEPTH + 10, 8);
      ctx.fill();

      // Top terrace marble deck slab bathed in directional warm sunlight
      const deckGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
      deckGrad.addColorStop(0, '#eee7d6');
      deckGrad.addColorStop(0.45, THEME.MARBLE_LIGHT);
      deckGrad.addColorStop(0.8, THEME.MARBLE_MID);
      deckGrad.addColorStop(1, THEME.MARBLE_DARK);
      ctx.fillStyle = deckGrad;
      traceRoundedRect(ctx, rx, ry, rw, rh, 10);
      ctx.fill();

      // South ceremonial entrance steps centered on the terrace axis
      const centerX = t.X + t.WIDTH * 0.5;
      const stepWidth = 148;
      const stepBaseY = t.Y + t.HEIGHT + pad;
      for (let i = 0; i < 3; i++) {
        const w = stepWidth + i * 16;
        const sx = centerX - w * 0.5;
        const sy = stepBaseY + i * 9;
        ctx.fillStyle = i === 0 ? THEME.MARBLE_LIGHT : i === 1 ? THEME.MARBLE_MID : THEME.MARBLE_DARK;
        ctx.strokeStyle = THEME.MARBLE_SEAM;
        ctx.lineWidth = 1;
        traceRoundedRect(ctx, sx, sy, w, 10, 2);
        ctx.fill();
        ctx.stroke();
      }

      // Threshold landing slab bridging courtyard edge to top stair
      ctx.fillStyle = THEME.MARBLE_LIGHT;
      ctx.strokeStyle = THEME.MARBLE_SEAM;
      ctx.lineWidth = 1;
      traceRoundedRect(ctx, centerX - 72, t.Y + t.HEIGHT, 144, pad + 2, 2);
      ctx.fill();
      ctx.stroke();
    }

    _drawCourtyardFloor(ctx) {
      const t = this.config.TERRACE;
      const { THEME } = this.config;
      const { seededValue, traceRoundedRect, tracePolygon } = JadeCatoptric.CanvasHelpers;

      ctx.save();
      traceRoundedRect(ctx, t.X, t.Y, t.WIDTH, t.HEIGHT, t.CORNER_RADIUS);
      ctx.clip();

      // Grout base
      ctx.fillStyle = THEME.STONE_GROUT;
      ctx.fillRect(t.X, t.Y, t.WIDTH, t.HEIGHT);

      const tileSize = t.TILE_SIZE;
      const gap = 1.5;

      for (let row = 0; row < t.ROWS; row++) {
        for (let col = 0; col < t.COLS; col++) {
          const tx = t.X + col * tileSize + gap * 0.5;
          const ty = t.Y + row * tileSize + gap * 0.5;
          const tw = tileSize - gap;
          const th = tileSize - gap;

          const noise = seededValue(row * 31 + col * 17);
          const isAlt = (row + col) % 2 === 0;
          ctx.fillStyle = isAlt ? THEME.STONE_BASE : THEME.STONE_ALT;
          ctx.fillRect(tx, ty, tw, th);

          if (noise > 0.62) {
            ctx.fillStyle = 'rgba(156, 206, 184, 0.025)';
            ctx.fillRect(tx, ty, tw, th);
          } else if (noise < 0.25) {
            ctx.fillStyle = 'rgba(8, 16, 13, 0.08)';
            ctx.fillRect(tx, ty, tw, th);
          }

          // Top and left warm golden sunlight bevel
          ctx.fillStyle = THEME.STONE_HIGHLIGHT;
          ctx.fillRect(tx, ty, tw, 1.5);
          ctx.fillRect(tx, ty, 1.5, th);

          // Delicate moss accent along outer perimeter flagstones only
          const onPerimeter = row === 0 || row === t.ROWS - 1 || col === 0 || col === t.COLS - 1;
          if (onPerimeter && noise > 0.72) {
            ctx.fillStyle = THEME.MOSS_TINT;
            ctx.beginPath();
            ctx.arc(tx + tw * (0.2 + noise * 0.5), ty + th * 0.2, 4.5 + noise * 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Warm golden sunlight wash slanting across the upper-left courtyard
      const sunWash = ctx.createLinearGradient(t.X, t.Y, t.X + t.WIDTH, t.Y + t.HEIGHT);
      sunWash.addColorStop(0, 'rgba(247, 211, 138, 0.14)');
      sunWash.addColorStop(0.45, 'rgba(156, 224, 199, 0.05)');
      sunWash.addColorStop(1, 'rgba(7, 14, 12, 0.14)');
      ctx.fillStyle = sunWash;
      ctx.fillRect(t.X, t.Y, t.WIDTH, t.HEIGHT);

      // Flush bronze-gold & jade inlaid framing border
      const inset = 12;
      ctx.strokeStyle = 'rgba(207, 168, 97, 0.36)';
      ctx.lineWidth = 1.4;
      traceRoundedRect(ctx, t.X + inset, t.Y + inset, t.WIDTH - inset * 2, t.HEIGHT - inset * 2, 6);
      ctx.stroke();

      this._drawFretworkCorners(ctx, t.X + inset, t.Y + inset, t.WIDTH - inset * 2, t.HEIGHT - inset * 2);

      // Subtle inlaid jade corner medallions flush with stone floor
      const cornerOffsets = [
        [t.X + 30, t.Y + 30],
        [t.X + t.WIDTH - 30, t.Y + 30],
        [t.X + 30, t.Y + t.HEIGHT - 30],
        [t.X + t.WIDTH - 30, t.Y + t.HEIGHT - 30]
      ];
      for (const [jx, jy] of cornerOffsets) {
        ctx.fillStyle = 'rgba(66, 135, 113, 0.45)';
        ctx.strokeStyle = 'rgba(207, 168, 97, 0.42)';
        ctx.lineWidth = 1;
        tracePolygon(ctx, jx, jy, 11, 8, Math.PI / 8);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();

      ctx.strokeStyle = 'rgba(12, 22, 19, 0.55)';
      ctx.lineWidth = 2;
      traceRoundedRect(ctx, t.X, t.Y, t.WIDTH, t.HEIGHT, t.CORNER_RADIUS);
      ctx.stroke();
    }

    _drawFretworkCorners(ctx, x, y, w, h) {
      const { THEME } = this.config;
      const arm = 20;
      const inner = 7;
      const corners = [
        { cx: x, cy: y, sx: 1, sy: 1 },
        { cx: x + w, cy: y, sx: -1, sy: 1 },
        { cx: x, cy: y + h, sx: 1, sy: -1 },
        { cx: x + w, cy: y + h, sx: -1, sy: -1 }
      ];

      ctx.strokeStyle = THEME.GOLD_MID;
      ctx.globalAlpha = 0.54;
      ctx.lineWidth = 1.4;

      for (const c of corners) {
        ctx.beginPath();
        ctx.moveTo(c.cx + c.sx * arm, c.cy + c.sy * 4);
        ctx.lineTo(c.cx + c.sx * 4, c.cy + c.sy * 4);
        ctx.lineTo(c.cx + c.sx * 4, c.cy + c.sy * arm);
        ctx.lineTo(c.cx + c.sx * inner, c.cy + c.sy * arm);
        ctx.lineTo(c.cx + c.sx * inner, c.cy + c.sy * inner);
        ctx.lineTo(c.cx + c.sx * arm, c.cy + c.sy * inner);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    _drawCentralJadeMedallion(ctx) {
      const t = this.config.TERRACE;
      const { THEME } = this.config;
      const { tracePolygon } = JadeCatoptric.CanvasHelpers;
      const cx = t.X + t.WIDTH * 0.5;
      const cy = t.Y + t.HEIGHT * 0.5;

      ctx.save();
      ctx.globalAlpha = 0.78;

      tracePolygon(ctx, cx, cy, 52, 8, Math.PI / 8);
      ctx.fillStyle = 'rgba(26, 48, 41, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 168, 97, 0.5)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const jadeGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 39);
      jadeGrad.addColorStop(0, THEME.JADE_MID);
      jadeGrad.addColorStop(0.65, THEME.JADE_DEEP);
      jadeGrad.addColorStop(1, '#19352d');
      ctx.fillStyle = jadeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 39, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(169, 233, 207, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 223, 169, 0.36)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * 14, cy + Math.sin(angle) * 14);
        ctx.lineTo(cx + Math.cos(angle) * 35, cy + Math.sin(angle) * 35);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(116, 189, 163, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 223, 169, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    }

    _drawBalustrade(ctx) {
      const t = this.config.TERRACE;
      const { THEME } = this.config;
      const railOffset = 10;
      const left = t.X - railOffset;
      const right = t.X + t.WIDTH + railOffset;
      const top = t.Y - railOffset;
      const bottom = t.Y + t.HEIGHT + railOffset;
      const centerX = t.X + t.WIDTH * 0.5;
      const gateHalfWidth = 72;

      const segments = [
        [left, top, right, top],
        [left, top, left, bottom],
        [right, top, right, bottom],
        [left, bottom, centerX - gateHalfWidth, bottom],
        [centerX + gateHalfWidth, bottom, right, bottom]
      ];

      ctx.lineCap = 'round';

      ctx.strokeStyle = 'rgba(8, 16, 13, 0.35)';
      ctx.lineWidth = 9;
      for (const [x1, y1, x2, y2] of segments) {
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 2);
        ctx.lineTo(x2, y2 + 2);
        ctx.stroke();
      }

      ctx.strokeStyle = THEME.MARBLE_MID;
      ctx.lineWidth = 7;
      for (const [x1, y1, x2, y2] of segments) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.strokeStyle = THEME.MARBLE_LIGHT;
      ctx.lineWidth = 2.5;
      for (const [x1, y1, x2, y2] of segments) {
        ctx.beginPath();
        ctx.moveTo(x1, y1 - 1);
        ctx.lineTo(x2, y2 - 1);
        ctx.stroke();
      }

      const posts = [];
      for (let col = 0; col <= t.COLS; col += 2) {
        const px = t.X + col * t.TILE_SIZE;
        posts.push({ x: px, y: top });
        if (Math.abs(px - centerX) >= gateHalfWidth - 6) {
          posts.push({ x: px, y: bottom });
        }
      }
      posts.push({ x: centerX - gateHalfWidth, y: bottom });
      posts.push({ x: centerX + gateHalfWidth, y: bottom });

      for (let row = 1; row < t.ROWS; row += 2) {
        const py = t.Y + row * t.TILE_SIZE;
        posts.push({ x: left, y: py });
        posts.push({ x: right, y: py });
      }

      for (const p of posts) {
        this._drawBalustradePost(ctx, p.x, p.y);
      }
    }

    _drawBalustradePost(ctx, x, y) {
      const { THEME } = this.config;
      const { traceRoundedRect } = JadeCatoptric.CanvasHelpers;

      ctx.fillStyle = 'rgba(6, 13, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(x + 1.5, y + 3, 7.2, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.MARBLE_LIGHT;
      ctx.strokeStyle = THEME.MARBLE_SEAM;
      ctx.lineWidth = 1;
      traceRoundedRect(ctx, x - 6.2, y - 6.2, 12.4, 12.4, 2.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME.GOLD_MID;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawCornerLanterns(ctx) {
      const { THEME } = this.config;
      const { tracePolygon } = JadeCatoptric.CanvasHelpers;

      for (const l of this.getLanternAnchors()) {
        ctx.save();
        ctx.translate(l.x, l.y);

        ctx.fillStyle = 'rgba(4, 10, 8, 0.5)';
        ctx.beginPath();
        ctx.ellipse(2, 5, 16, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        tracePolygon(ctx, 0, 0, 15.5, 8, Math.PI / 8);
        ctx.fillStyle = THEME.MARBLE_MID;
        ctx.fill();
        ctx.strokeStyle = THEME.MARBLE_SEAM;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Carved jade collar beneath lantern flame
        tracePolygon(ctx, 0, 0, 11.2, 8, Math.PI / 8);
        ctx.fillStyle = THEME.JADE_DEEP;
        ctx.fill();

        ctx.fillStyle = THEME.LANTERN_AMBER;
        ctx.beginPath();
        ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.LANTERN_CORE;
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();

        tracePolygon(ctx, 0, 0, 10.2, 8, Math.PI / 8);
        ctx.strokeStyle = THEME.GOLD_MID;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = THEME.GOLD_LIGHT;
        ctx.beginPath();
        ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }
  }

  JadeCatoptric.ArchitectureLayer = ArchitectureLayer;
})(window);
