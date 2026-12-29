(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Renders and controls the two linked jade reflectors on the level-one terrace.
   */
  class CatoptricSystem {
    constructor(config, canvas, viewport) {
      this.config = config;
      this.canvas = canvas;
      this.viewport = viewport;
      this.reflectors = [
        { x: 510, y: 354, baseAngle: Math.PI / 4, tilt: 0 },
        { x: 770, y: 354, baseAngle: 1.321, tilt: 0 }
      ];
      this.selectedIndex = 0;
      this._drag = null;

      this._boundPointerDown = this._handlePointerDown.bind(this);
      this._boundPointerMove = this._handlePointerMove.bind(this);
      this._boundPointerUp = this._handlePointerUp.bind(this);

      this.canvas.addEventListener('pointerdown', this._boundPointerDown);
      this.canvas.addEventListener('pointermove', this._boundPointerMove);
      this.canvas.addEventListener('pointerup', this._boundPointerUp);
      this.canvas.addEventListener('pointercancel', this._boundPointerUp);
    }

    render(ctx) {
      const first = this.reflectors[0];
      const second = this.reflectors[1];
      const incomingAngle = Math.PI / 2;
      const firstAngle = first.baseAngle + first.tilt;
      const secondAngle = second.baseAngle + second.tilt;
      const relayAngle = 2 * firstAngle - incomingAngle;
      const outgoingAngle = 2 * secondAngle - relayAngle;

      this._drawSunlight(ctx, first, second, incomingAngle, relayAngle, outgoingAngle);
      this._drawTarget(ctx, second, outgoingAngle);
      this._drawReflector(ctx, first, 0);
      this._drawReflector(ctx, second, 1);
    }

    handleKeyDown(event) {
      if (event.repeat) {
        return false;
      }

      if (event.code === 'Digit1' || event.code === 'Numpad1') {
        this.selectedIndex = 0;
        return true;
      }
      if (event.code === 'Digit2' || event.code === 'Numpad2') {
        this.selectedIndex = 1;
        return true;
      }
      if (event.code === 'ArrowLeft' || event.code === 'ArrowDown') {
        this._tiltSelected(-0.04);
        return true;
      }
      if (event.code === 'ArrowRight' || event.code === 'ArrowUp') {
        this._tiltSelected(0.04);
        return true;
      }

      return false;
    }

    destroy() {
      this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
      this.canvas.removeEventListener('pointermove', this._boundPointerMove);
      this.canvas.removeEventListener('pointerup', this._boundPointerUp);
      this.canvas.removeEventListener('pointercancel', this._boundPointerUp);
      this._drag = null;
    }

    _tiltSelected(delta) {
      const reflector = this.reflectors[this.selectedIndex];
      reflector.tilt = Math.max(-0.73, Math.min(0.73, reflector.tilt + delta));
    }

    _handlePointerDown(event) {
      if (event.button !== 0) {
        return;
      }

      const point = this.viewport.screenToWorld(event.clientX, event.clientY);
      let nearestIndex = -1;
      let nearestDistance = 48;

      for (let i = 0; i < this.reflectors.length; i++) {
        const reflector = this.reflectors[i];
        const distance = Math.hypot(point.x - reflector.x, point.y - reflector.y);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }

      if (nearestIndex < 0) {
        return;
      }

      event.preventDefault();
      this.selectedIndex = nearestIndex;
      const reflector = this.reflectors[nearestIndex];
      this._drag = {
        pointerId: event.pointerId,
        index: nearestIndex,
        startPointerAngle: nearestDistance > 8
          ? Math.atan2(point.y - reflector.y, point.x - reflector.x)
          : null,
        startPointerX: point.x,
        startPointerY: point.y,
        startTilt: reflector.tilt
      };
      this.canvas.setPointerCapture(event.pointerId);
    }

    _handlePointerMove(event) {
      if (!this._drag || event.pointerId !== this._drag.pointerId) {
        return;
      }

      const reflector = this.reflectors[this._drag.index];
      const point = this.viewport.screenToWorld(event.clientX, event.clientY);
      let delta;
      if (this._drag.startPointerAngle === null) {
        delta = (this._drag.startPointerY - point.y) * 0.012 * this.viewport.scale;
      } else {
        const pointerAngle = Math.atan2(point.y - reflector.y, point.x - reflector.x);
        delta = pointerAngle - this._drag.startPointerAngle;
        if (delta > Math.PI) {
          delta -= Math.PI * 2;
        } else if (delta < -Math.PI) {
          delta += Math.PI * 2;
        }
      }
      reflector.tilt = Math.max(-0.73, Math.min(0.73, this._drag.startTilt + delta));
    }

    _handlePointerUp(event) {
      if (!this._drag || event.pointerId !== this._drag.pointerId) {
        return;
      }

      if (this.canvas.hasPointerCapture(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId);
      }
      this._drag = null;
    }

    _drawSunlight(ctx, first, second, incomingAngle, relayAngle, outgoingAngle) {
      const { TERRACE, THEME } = this.config;
      const targetX = TERRACE.X + TERRACE.WIDTH * 0.5;
      const targetY = TERRACE.Y + TERRACE.HEIGHT * 0.5;
      const beamEndX = second.x + Math.cos(outgoingAngle) * 320;
      const beamEndY = second.y + Math.sin(outgoingAngle) * 320;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, this.config.WORLD.WIDTH, this.config.WORLD.HEIGHT);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'screen';

      this._drawBeam(
        ctx,
        first.x - Math.cos(incomingAngle) * 260,
        first.y - Math.sin(incomingAngle) * 260,
        first.x,
        first.y,
        4,
        0.5
      );
      this._drawBeam(ctx, first.x, first.y, second.x, second.y, 3.5, 0.4);
      this._drawBeam(ctx, second.x, second.y, beamEndX, beamEndY, 4, 0.48);

      const targetDx = targetX - second.x;
      const targetDy = targetY - second.y;
      const alongRay = targetDx * Math.cos(outgoingAngle) + targetDy * Math.sin(outgoingAngle);
      const acrossRay = Math.abs(targetDx * Math.sin(outgoingAngle) - targetDy * Math.cos(outgoingAngle));
      if (alongRay > 0 && acrossRay < 18) {
        const glow = ctx.createRadialGradient(targetX, targetY, 2, targetX, targetY, 34);
        glow.addColorStop(0, 'rgba(255, 244, 195, 0.68)');
        glow.addColorStop(0.45, 'rgba(255, 211, 121, 0.24)');
        glow.addColorStop(1, 'rgba(255, 211, 121, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      ctx.save();
      ctx.strokeStyle = THEME.GOLD_LIGHT;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      ctx.lineTo(first.x + Math.cos(relayAngle) * 16, first.y + Math.sin(relayAngle) * 16);
      ctx.moveTo(second.x, second.y);
      ctx.lineTo(second.x + Math.cos(outgoingAngle) * 18, second.y + Math.sin(outgoingAngle) * 18);
      ctx.stroke();
      ctx.restore();
    }

    _drawBeam(ctx, x1, y1, x2, y2, width, alpha) {
      ctx.strokeStyle = `rgba(255, 226, 156, ${alpha * 0.38})`;
      ctx.lineWidth = width * 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 246, 213, ${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    _drawTarget(ctx, reflector, outgoingAngle) {
      const { TERRACE } = this.config;
      const x = TERRACE.X + TERRACE.WIDTH * 0.5;
      const y = TERRACE.Y + TERRACE.HEIGHT * 0.5;
      const dx = x - reflector.x;
      const dy = y - reflector.y;
      const alongRay = dx * Math.cos(outgoingAngle) + dy * Math.sin(outgoingAngle);
      const acrossRay = Math.abs(dx * Math.sin(outgoingAngle) - dy * Math.cos(outgoingAngle));
      const illuminated = alongRay > 0 && acrossRay < 18;

      ctx.save();
      ctx.strokeStyle = illuminated ? 'rgba(255, 238, 183, 0.9)' : 'rgba(244, 223, 169, 0.35)';
      ctx.lineWidth = illuminated ? 2 : 1;
      ctx.beginPath();
      ctx.arc(x, y, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawReflector(ctx, reflector, index) {
      const { THEME } = this.config;
      const selected = index === this.selectedIndex;
      const tangentAngle = reflector.baseAngle + reflector.tilt;
      const degrees = Math.round((reflector.tilt * 180) / Math.PI);

      ctx.save();
      ctx.translate(reflector.x, reflector.y);

      if (selected) {
        const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 54);
        halo.addColorStop(0, 'rgba(169, 233, 207, 0.22)');
        halo.addColorStop(1, 'rgba(169, 233, 207, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 54, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(4, 12, 9, 0.56)';
      ctx.beginPath();
      ctx.ellipse(0, 13, 37, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.GOLD_DARK;
      ctx.beginPath();
      ctx.ellipse(0, 8, 33, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.JADE_DEEP;
      ctx.beginPath();
      ctx.ellipse(0, 5, 30, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(tangentAngle);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = selected ? THEME.GOLD_LIGHT : THEME.GOLD_MID;
      ctx.lineWidth = selected ? 8 : 7;
      ctx.beginPath();
      ctx.moveTo(-28, 6);
      ctx.quadraticCurveTo(0, -12, 28, 6);
      ctx.stroke();

      ctx.strokeStyle = THEME.JADE_LIGHT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 5);
      ctx.quadraticCurveTo(0, -8, 24, 5);
      ctx.stroke();

      ctx.fillStyle = THEME.GOLD_LIGHT;
      ctx.beginPath();
      ctx.arc(0, -8, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillStyle = selected ? THEME.GOLD_LIGHT : 'rgba(239, 234, 221, 0.82)';
      const sign = degrees > 0 ? '+' : '';
      ctx.fillText(`${index + 1}  ${sign}${degrees}°`, reflector.x, reflector.y + 32);
      ctx.restore();
    }
  }

  JadeCatoptric.CatoptricSystem = CatoptricSystem;
})(window);
