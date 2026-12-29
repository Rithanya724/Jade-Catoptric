(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  class LevelTwoEnvironment {
    constructor(config) {
      this.config = config;
      this.layout = config.LEVELS.LEVEL_2;
    }

    render(ctx) {
      this._drawPaths(ctx);
      this._drawStructures(ctx);
      this._drawGateInlay(ctx);
    }

    _drawPaths(ctx) {
      ctx.save();
      for (const path of this.layout.PATHS) {
        ctx.fillStyle = 'rgba(177, 154, 104, 0.13)';
        ctx.strokeStyle = 'rgba(231, 207, 151, 0.38)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.roundRect(path.x, path.y, path.width, path.height, 8);
        ctx.fill();
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawStructures(ctx) {
      const { THEME } = this.config;
      for (const stone of this.layout.STONE_STRUCTURES) {
        const { x, y, width, height } = stone;
        ctx.save();
        ctx.fillStyle = 'rgba(5, 12, 9, 0.48)';
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 7, width, height, 7);
        ctx.fill();

        const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
        gradient.addColorStop(0, THEME.MARBLE_LIGHT);
        gradient.addColorStop(0.52, THEME.MARBLE_MID);
        gradient.addColorStop(1, THEME.MARBLE_DARK);
        ctx.fillStyle = gradient;
        ctx.strokeStyle = 'rgba(242, 219, 164, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(43, 62, 53, 0.78)';
        ctx.beginPath();
        ctx.roundRect(x + 7, y + 7, width - 14, height - 14, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(207, 168, 97, 0.62)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (width > height) {
          ctx.fillStyle = 'rgba(244, 223, 169, 0.74)';
          ctx.fillRect(x + width * 0.45, y + 12, width * 0.1, height - 24);
        } else {
          ctx.fillStyle = 'rgba(244, 223, 169, 0.74)';
          ctx.fillRect(x + 12, y + height * 0.45, width - 24, height * 0.1);
        }
        ctx.restore();
      }
    }

    _drawGateInlay(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(207, 168, 97, 0.66)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(640, 425, 76, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(169, 233, 207, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(640, 425, 66, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.restore();
    }
  }

  JadeCatoptric.LevelTwoEnvironment = LevelTwoEnvironment;
})(window);
