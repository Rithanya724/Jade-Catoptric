(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Renders ornamental Chinese garden plants: blossoming plum branches,
   * sculpted scholar pine and Taihu rockery, bamboo culms, lotus clusters,
   * shoreline reeds, and bonsai rock islands.
   */
  class FloraLayer {
    /**
     * @param {object} config JadeCatoptric.CONFIG
     */
    constructor(config) {
      this.config = config;
    }

    /**
     * Draws all static ornamental vegetation across shorelines, pond pockets, and outer wings.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      this._drawPondLotusClusters(ctx);
      this._drawShorelineReeds(ctx);
      this._drawTaihuRockAndPineRight(ctx);
      this._drawPlumTreeLeft(ctx);
      this._drawBonsaiIslands(ctx);
      this._drawBambooCulms(ctx);
    }

    _drawPondLotusClusters(ctx) {
      const { THEME } = this.config;
      const pads = [
        { x: 96, y: 274, r: 22, notch: 0.5, flower: true },
        { x: 136, y: 304, r: 16, notch: 2.2, flower: false },
        { x: 184, y: 288, r: 14, notch: -0.9, flower: false },
        { x: 102, y: 568, r: 24, notch: -0.5, flower: true },
        { x: 148, y: 602, r: 17, notch: 1.4, flower: false },
        { x: 1178, y: 278, r: 22, notch: 2.5, flower: false },
        { x: 1142, y: 308, r: 17, notch: 0.8, flower: true },
        { x: 1176, y: 572, r: 23, notch: -2.1, flower: true },
        { x: 1128, y: 604, r: 16, notch: 0.3, flower: false }
      ];

      for (const pad of pads) {
        ctx.fillStyle = 'rgba(5, 14, 11, 0.46)';
        ctx.beginPath();
        ctx.arc(pad.x + 2, pad.y + 4, pad.r, pad.notch + 0.16, pad.notch + Math.PI * 2 - 0.16);
        ctx.lineTo(pad.x + 2, pad.y + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = THEME.LOTUS_LEAF;
        ctx.strokeStyle = THEME.LOTUS_LEAF_EDGE;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, pad.r, pad.notch + 0.16, pad.notch + Math.PI * 2 - 0.16);
        ctx.lineTo(pad.x, pad.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = THEME.LOTUS_VEIN;
        ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
          const angle = pad.notch + 0.35 + i * 0.95;
          ctx.beginPath();
          ctx.moveTo(pad.x, pad.y);
          ctx.lineTo(pad.x + Math.cos(angle) * (pad.r * 0.78), pad.y + Math.sin(angle) * (pad.r * 0.78));
          ctx.stroke();
        }

        if (pad.flower) {
          this._drawLotusBlossom(ctx, pad.x + pad.r * 0.24, pad.y - pad.r * 0.18, pad.r * 0.44);
        }
      }
    }

    _drawLotusBlossom(ctx, x, y, size) {
      const { THEME } = this.config;
      ctx.save();
      ctx.translate(x, y);

      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.fillStyle = i % 2 === 0 ? THEME.PETAL_LIGHT : THEME.PETAL_BLUSH;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(size * 0.45, -size * 0.65, 0, -size);
        ctx.quadraticCurveTo(-size * 0.45, -size * 0.65, 0, 0);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = THEME.GOLD_MID;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawShorelineReeds(ctx) {
      const tufts = [
        { x: 60, y: 196, scale: 1.0 },
        { x: 244, y: 182, scale: 0.78 },
        { x: 1030, y: 184, scale: 0.8 },
        { x: 1218, y: 198, scale: 1.0 },
        { x: 74, y: 504, scale: 0.9 },
        { x: 1206, y: 506, scale: 0.9 }
      ];

      ctx.save();
      ctx.lineCap = 'round';
      for (const t of tufts) {
        const blades = [-0.45, -0.18, 0.08, 0.34, 0.56];
        for (let i = 0; i < blades.length; i++) {
          const angle = -Math.PI * 0.5 + blades[i];
          const len = (20 + (i % 3) * 7) * t.scale;
          const tipX = t.x + Math.cos(angle) * len;
          const tipY = t.y + Math.sin(angle) * len;

          ctx.strokeStyle = i % 2 === 0 ? '#244d3e' : '#356955';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(t.x, t.y);
          ctx.quadraticCurveTo(t.x + blades[i] * 8, t.y - len * 0.55, tipX, tipY);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawPlumTreeLeft(ctx) {
      const { THEME } = this.config;
      ctx.save();

      // Earthy stone planter pocket on the far left headland
      ctx.fillStyle = THEME.ROCK_DARK;
      ctx.beginPath();
      ctx.ellipse(56, 196, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.ROCK_LIGHT;
      ctx.beginPath();
      ctx.ellipse(53, 193, 17, 7, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Gnarled plum trunk curving inward over pond (kept below y=80 so HUD stays clear)
      ctx.strokeStyle = THEME.BARK_DARK;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(54, 192);
      ctx.quadraticCurveTo(46, 154, 72, 130);
      ctx.quadraticCurveTo(94, 112, 118, 110);
      ctx.stroke();

      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(62, 146);
      ctx.quadraticCurveTo(40, 128, 32, 108);
      ctx.moveTo(86, 122);
      ctx.quadraticCurveTo(82, 98, 96, 90);
      ctx.stroke();

      // Sunlit bark highlight
      ctx.strokeStyle = THEME.BARK_LIGHT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(56, 190);
      ctx.quadraticCurveTo(48, 154, 73, 131);
      ctx.stroke();

      // Plum blossom clusters
      const clusters = [
        [32, 106, 10], [46, 116, 8], [70, 124, 9],
        [94, 92, 11], [114, 108, 11], [126, 116, 8],
        [80, 110, 8]
      ];
      for (const [bx, by, r] of clusters) {
        this._drawPlumCluster(ctx, bx, by, r);
      }

      ctx.restore();
    }

    _drawPlumCluster(ctx, x, y, radius) {
      const { THEME } = this.config;
      const offsets = [
        [-radius * 0.45, -radius * 0.2, 4.2],
        [radius * 0.35, -radius * 0.35, 3.8],
        [0, 0, 4.8],
        [-radius * 0.25, radius * 0.4, 3.5],
        [radius * 0.45, radius * 0.25, 4.0]
      ];

      for (let i = 0; i < offsets.length; i++) {
        const [ox, oy, pr] = offsets[i];
        ctx.fillStyle = i % 2 === 0 ? THEME.PETAL_LIGHT : THEME.PETAL_BLUSH;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, pr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = THEME.GOLD_MID;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawTaihuRockAndPineRight(ctx) {
      const { THEME } = this.config;
      ctx.save();

      // Porous Taihu Scholar Rock on eastern bank
      ctx.fillStyle = 'rgba(5, 12, 9, 0.42)';
      ctx.beginPath();
      ctx.ellipse(1214, 206, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.ROCK_DARK;
      ctx.beginPath();
      ctx.moveTo(1194, 200);
      ctx.quadraticCurveTo(1192, 168, 1210, 156);
      ctx.quadraticCurveTo(1228, 158, 1232, 180);
      ctx.quadraticCurveTo(1236, 198, 1218, 204);
      ctx.closePath();
      ctx.fill();

      // Sunlit left shoulder of Taihu rock
      ctx.fillStyle = THEME.ROCK_LIGHT;
      ctx.beginPath();
      ctx.ellipse(1206, 174, 7, 13, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Classic Taihu rock perforation
      ctx.fillStyle = THEME.POND_MID;
      ctx.beginPath();
      ctx.ellipse(1214, 180, 4, 5.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Ancient Chinese Scholar Pine (Yingke Song) curving gently west
      ctx.strokeStyle = THEME.BARK_DARK;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1226, 192);
      ctx.quadraticCurveTo(1234, 152, 1206, 120);
      ctx.quadraticCurveTo(1184, 102, 1152, 108);
      ctx.stroke();

      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(1212, 136);
      ctx.quadraticCurveTo(1236, 120, 1248, 110);
      ctx.stroke();

      // Layered flat pine needle pads
      this._drawPinePad(ctx, 1150, 106, 26, 10);
      this._drawPinePad(ctx, 1184, 98, 24, 9.5);
      this._drawPinePad(ctx, 1216, 114, 22, 9);
      this._drawPinePad(ctx, 1244, 108, 20, 8.5);

      ctx.restore();
    }

    _drawPinePad(ctx, cx, cy, rx, ry) {
      const { THEME } = this.config;
      ctx.fillStyle = THEME.PINE_DARK;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.PINE_MID;
      ctx.beginPath();
      ctx.ellipse(cx - 2, cy - 1, rx * 0.86, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.PINE_SUNLIT;
      ctx.beginPath();
      ctx.ellipse(cx - 5, cy - 3, rx * 0.52, ry * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawBonsaiIslands(ctx) {
      const { THEME } = this.config;
      const { tracePolygon } = JadeCatoptric.CanvasHelpers;
      const pedestals = [
        { x: 224, y: 548, pine: true },
        { x: 1056, y: 548, pine: false }
      ];

      ctx.save();
      for (const p of pedestals) {
        ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
        tracePolygon(ctx, p.x + 2, p.y + 6, 22, 8, Math.PI / 8);
        ctx.fill();

        tracePolygon(ctx, p.x, p.y, 20, 8, Math.PI / 8);
        ctx.fillStyle = THEME.MARBLE_MID;
        ctx.fill();
        ctx.strokeStyle = THEME.MARBLE_SEAM;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Carved celadon jade bonsai pot
        tracePolygon(ctx, p.x, p.y, 12, 8, Math.PI / 8);
        ctx.fillStyle = THEME.JADE_MID;
        ctx.fill();
        ctx.strokeStyle = THEME.GOLD_MID;
        ctx.lineWidth = 1;
        ctx.stroke();

        if (p.pine) {
          this._drawPinePad(ctx, p.x - 2, p.y - 6, 11, 5.5);
          this._drawPinePad(ctx, p.x + 4, p.y - 11, 8, 4.5);
        } else {
          this._drawPlumCluster(ctx, p.x, p.y - 7, 8);
        }
      }
      ctx.restore();
    }

    _drawBambooCulms(ctx) {
      const { THEME } = this.config;
      const stalks = [
        { x1: 28, y1: 256, x2: 52, y2: 405 },
        { x1: 14, y1: 294, x2: 34, y2: 446 },
        { x1: 24, y1: 720, x2: 56, y2: 545 },
        { x1: 1252, y1: 256, x2: 1228, y2: 405 },
        { x1: 1266, y1: 298, x2: 1246, y2: 452 },
        { x1: 1254, y1: 720, x2: 1224, y2: 548 }
      ];

      ctx.save();
      ctx.lineCap = 'round';
      for (const s of stalks) {
        ctx.strokeStyle = THEME.BAMBOO_DARK;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(130, 198, 168, 0.2)';
        ctx.lineWidth = 1.4;
        for (let k = 0.25; k <= 0.85; k += 0.3) {
          const nx = s.x1 + (s.x2 - s.x1) * k;
          const ny = s.y1 + (s.y2 - s.y1) * k;
          ctx.beginPath();
          ctx.moveTo(nx - 3.5, ny);
          ctx.lineTo(nx + 3.5, ny);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  JadeCatoptric.FloraLayer = FloraLayer;
})(window);
