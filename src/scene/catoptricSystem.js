(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Traces sunlight through two movable mirrors and charges the terrace receivers.
   */
  class CatoptricSystem {
    constructor(config, canvas, viewport) {
      this.config = config;
      this.canvas = canvas;
      this.viewport = viewport;
      const first = { x: 510, y: 354 };
      const second = { x: 770, y: 354 };
      const incomingAngle = Math.atan2(
        first.y - config.SUN.Y,
        first.x - config.SUN.X
      );
      const receiver = config.GAMEPLAY.RECEIVERS[0];
      const outgoingAngle = Math.atan2(receiver.y - second.y, receiver.x - second.x);

      this.reflectors = [
        {
          ...first,
          baseAngle: incomingAngle * 0.5,
          initialTilt: config.GAMEPLAY.STARTING_TILTS[0],
          tilt: config.GAMEPLAY.STARTING_TILTS[0],
          stability: 100
        },
        {
          ...second,
          baseAngle: outgoingAngle * 0.5,
          initialTilt: config.GAMEPLAY.STARTING_TILTS[1],
          tilt: config.GAMEPLAY.STARTING_TILTS[1],
          stability: 100
        }
      ];
      this.receivers = config.GAMEPLAY.RECEIVERS.map(receiverConfig => ({
        ...receiverConfig,
        charge: 0,
        activated: false
      }));
      this.selectedIndex = 0;
      this.energy = config.GAMEPLAY.ENERGY_CAPACITY;
      this.shutterOpen = false;
      this.finished = false;
      this.tutorialStep = 0;
      this._pendingNodeTwoSelection = false;
      this.visualTime = 0;
      this.lastTrace = null;
      this.audioContext = null;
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
      const trace = this._traceBeams();
      this.lastTrace = trace;
      this._advanceTutorial(trace);
      this._drawSunlight(ctx, trace);
      for (let i = 0; i < this.receivers.length; i++) {
        this._drawReceiver(
          ctx,
          this.receivers[i],
          Boolean(
            this.shutterOpen &&
            trace.receiverHit &&
            i === trace.receiverHit.index
          ),
          this.tutorialStep === 1 && i === 0
        );
      }
      this._drawReflector(ctx, this.reflectors[0], 0);
      this._drawReflector(ctx, this.reflectors[1], 1, this.tutorialStep === 0);
    }

    handleKeyDown(event) {
      if (event.repeat) {
        return false;
      }

      if (event.code === 'Space') {
        this.toggleShutter();
        return true;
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
        this.lastTrace = this._traceBeams();
        this._advanceTutorial(this.lastTrace);
        return true;
      }
      if (event.code === 'ArrowRight' || event.code === 'ArrowUp') {
        this._tiltSelected(0.04);
        this.lastTrace = this._traceBeams();
        this._advanceTutorial(this.lastTrace);
        return true;
      }

      return false;
    }

    get activatedCount() {
      return this.receivers.filter(receiver => receiver.activated).length;
    }

    toggleShutter() {
      if (this.finished || (!this.shutterOpen && this.energy <= 0)) {
        return false;
      }

      this.shutterOpen = !this.shutterOpen;
      if (this.shutterOpen) {
        this._ensureAudio();
      }
      this.lastTrace = this._traceBeams();
      this._advanceTutorial(this.lastTrace);
      return true;
    }

    update(dt) {
      this.visualTime += dt;
      const trace = this._traceBeams();
      this.lastTrace = trace;
      this._advanceTutorial(trace);

      if (this.finished) {
        return;
      }

      const gameplay = this.config.GAMEPLAY;
      if (!this.shutterOpen) {
        this.energy = Math.min(
          gameplay.ENERGY_CAPACITY,
          this.energy + dt * gameplay.ENERGY_RECOVERY_PER_SECOND
        );
        for (const reflector of this.reflectors) {
          reflector.stability = Math.min(
            100,
            reflector.stability + dt * gameplay.STABILITY_RECOVERY_PER_SECOND
          );
        }
        return;
      }

      const hitReceiver = trace.receiverHit;
      const receiver = hitReceiver && this.receivers[hitReceiver.index];
      const focused = receiver && !receiver.activated && hitReceiver.focus >= 0.65;
      const energyDrain = focused
        ? gameplay.ENERGY_DRAIN_PER_SECOND
        : gameplay.ENERGY_WASTE_PER_SECOND;

      this.energy = Math.max(0, this.energy - dt * energyDrain);

      for (let i = 0; i < this.reflectors.length; i++) {
        const reflector = this.reflectors[i];
        if (trace.reflectorHits[i]) {
          const tiltStress = Math.abs(reflector.tilt) / 0.73;
          reflector.stability = Math.max(
            0,
            reflector.stability - dt * (0.7 + tiltStress * 2.5)
          );
        } else {
          reflector.stability = Math.min(
            100,
            reflector.stability + dt * gameplay.STABILITY_RECOVERY_PER_SECOND
          );
        }
      }

      if (focused) {
        const stability = Math.min(...this.reflectors.map(reflector => reflector.stability));
        receiver.charge = Math.min(
          1,
          receiver.charge + (dt * hitReceiver.focus * (0.4 + stability * 0.006)) /
            gameplay.RECEIVER_CHARGE_SECONDS
        );
        if (receiver.charge >= 1 && !receiver.activated) {
          receiver.activated = true;
          this._playActivationTone(this.activatedCount);
        }
      }

      if (this.energy <= 0) {
        this.shutterOpen = false;
      }
    }

    finish() {
      this.finished = true;
      this.shutterOpen = false;
    }

    reset() {
      if (this._drag && this.canvas.hasPointerCapture(this._drag.pointerId)) {
        this.canvas.releasePointerCapture(this._drag.pointerId);
      }
      this._drag = null;
      this.energy = this.config.GAMEPLAY.ENERGY_CAPACITY;
      this.shutterOpen = false;
      this.finished = false;
      this.tutorialStep = 0;
      this._pendingNodeTwoSelection = false;
      this.visualTime = 0;
      this.lastTrace = null;
      this.selectedIndex = 0;
      for (const reflector of this.reflectors) {
        reflector.tilt = reflector.initialTilt;
        reflector.stability = 100;
      }
      for (const receiver of this.receivers) {
        receiver.charge = 0;
        receiver.activated = false;
      }
    }

    destroy() {
      this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
      this.canvas.removeEventListener('pointermove', this._boundPointerMove);
      this.canvas.removeEventListener('pointerup', this._boundPointerUp);
      this.canvas.removeEventListener('pointercancel', this._boundPointerUp);
      this._drag = null;
      if (this.audioContext) {
        this.audioContext.close();
        this.audioContext = null;
      }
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

    _advanceTutorial(trace) {
      if (
        this.tutorialStep === 0 &&
        trace.reflectorHits[1] &&
        trace.relayOffset <= 12
      ) {
        this.tutorialStep = 1;
        if (this._drag) {
          this._pendingNodeTwoSelection = true;
        } else {
          this.selectedIndex = 1;
        }
      }
      if (this._pendingNodeTwoSelection && !this._drag) {
        this._pendingNodeTwoSelection = false;
        this.selectedIndex = 1;
      }
      if (this.tutorialStep === 1 && this.receivers[0].activated) {
        this.tutorialStep = 2;
      }
    }

    _traceBeams() {
      const [first, second] = this.reflectors;
      const sun = this.config.SUN;
      const incomingAngle = Math.atan2(first.y - sun.Y, first.x - sun.X);
      const incoming = { x: Math.cos(incomingAngle), y: Math.sin(incomingAngle) };
      const firstHit = this._rayParabolaHit({ x: sun.X, y: sun.Y }, incoming, first);
      const trace = {
        segments: [{
          from: { x: sun.X, y: sun.Y },
          to: firstHit || first,
          preview: true
        }],
        reflectorHits: [false, false],
        relayOffset: null,
        receiverHit: null,
        bouncePoints: []
      };

      if (!firstHit) {
        return trace;
      }

      trace.reflectorHits[0] = true;
      trace.bouncePoints.push(firstHit);
      const firstDirection = this._reflect(incoming, firstHit.tangentAngle);
      const secondHit = this._rayParabolaHit(firstHit, firstDirection, second);

      if (!secondHit) {
        trace.segments.push({
          from: first,
          to: this._rayWorldBoundary(first, firstDirection)
        });
        return trace;
      }

      trace.reflectorHits[1] = true;
      trace.relayOffset = Math.hypot(secondHit.x - second.x, secondHit.y - second.y);
      trace.bouncePoints.push(secondHit);
      trace.segments.push({ from: firstHit, to: secondHit });

      const outgoing = this._reflect(firstDirection, secondHit.tangentAngle);
      const boundary = this._rayWorldBoundary(secondHit, outgoing);
      trace.receiverHit = this._findReceiverHit(secondHit, outgoing, boundary.distance);
      const endpoint = trace.receiverHit
        ? trace.receiverHit.impact
        : { x: boundary.x, y: boundary.y };

      trace.segments.push({ from: secondHit, to: endpoint });
      if (trace.receiverHit) {
        trace.bouncePoints.push(trace.receiverHit.impact);
      }
      return trace;
    }

    _reflect(direction, tangentAngle) {
      const tangent = { x: Math.cos(tangentAngle), y: Math.sin(tangentAngle) };
      const projection = direction.x * tangent.x + direction.y * tangent.y;
      return {
        x: 2 * projection * tangent.x - direction.x,
        y: 2 * projection * tangent.y - direction.y
      };
    }

    _rayParabolaHit(origin, direction, reflector) {
      const angle = reflector.baseAngle + reflector.tilt;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const originX = origin.x - reflector.x;
      const originY = origin.y - reflector.y;
      const localOriginX = originX * cosine + originY * sine;
      const localOriginY = -originX * sine + originY * cosine;
      const localDirectionX = direction.x * cosine + direction.y * sine;
      const localDirectionY = -direction.x * sine + direction.y * cosine;
      const curvature = 12 / (40 * 40);
      const a = curvature * localDirectionX * localDirectionX;
      const b = 2 * curvature * localOriginX * localDirectionX - localDirectionY;
      const c = curvature * localOriginX * localOriginX - localOriginY;
      let roots = [];

      if (Math.abs(a) < 1e-8) {
        if (Math.abs(b) < 1e-8) {
          return null;
        }
        roots = [-c / b];
      } else {
        const discriminant = b * b - 4 * a * c;
        if (discriminant < 0) {
          return null;
        }
        const root = Math.sqrt(discriminant);
        roots = [(-b - root) / (2 * a), (-b + root) / (2 * a)];
      }

      const distance = roots
        .filter(value => value > 0.5)
        .sort((left, right) => left - right)
        .find(value => Math.abs(localOriginX + localDirectionX * value) <= 40);
      if (distance === undefined) {
        return null;
      }

      const localX = localOriginX + localDirectionX * distance;
      return {
        x: origin.x + direction.x * distance,
        y: origin.y + direction.y * distance,
        distance,
        tangentAngle: angle + Math.atan(2 * curvature * localX)
      };
    }

    _rayWorldBoundary(origin, direction) {
      const { WIDTH, HEIGHT } = this.config.WORLD;
      const distances = [];
      if (direction.x > 1e-8) {
        distances.push((WIDTH - origin.x) / direction.x);
      } else if (direction.x < -1e-8) {
        distances.push(-origin.x / direction.x);
      }
      if (direction.y > 1e-8) {
        distances.push((HEIGHT - origin.y) / direction.y);
      } else if (direction.y < -1e-8) {
        distances.push(-origin.y / direction.y);
      }

      const distance = Math.min(...distances.filter(value => value > 0));
      return {
        x: origin.x + direction.x * distance,
        y: origin.y + direction.y * distance,
        distance
      };
    }

    _findReceiverHit(origin, direction, maxDistance) {
      let nearest = null;
      for (let i = 0; i < this.receivers.length; i++) {
        const receiver = this.receivers[i];
        const dx = receiver.x - origin.x;
        const dy = receiver.y - origin.y;
        const alongRay = dx * direction.x + dy * direction.y;
        const acrossRay = Math.abs(dx * direction.y - dy * direction.x);
        if (alongRay <= 0 || alongRay > maxDistance || acrossRay >= receiver.radius) {
          continue;
        }

        const impactDistance = alongRay - Math.sqrt(receiver.radius ** 2 - acrossRay ** 2);
        if (impactDistance <= 0 || (nearest && impactDistance >= nearest.distance)) {
          continue;
        }
        nearest = {
          index: i,
          distance: impactDistance,
          focus: 1 - acrossRay / receiver.radius,
          impact: {
            x: origin.x + direction.x * impactDistance,
            y: origin.y + direction.y * impactDistance
          }
        };
      }
      return nearest;
    }

    _drawSunlight(ctx, trace) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, this.config.WORLD.WIDTH, this.config.WORLD.HEIGHT);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < trace.segments.length; i++) {
        const segment = trace.segments[i];
        const preview = segment.preview;
        const alpha = this.shutterOpen ? (preview ? 0.82 : 0.72) : 0.12;
        this._drawBeam(
          ctx,
          segment.from.x,
          segment.from.y,
          segment.to.x,
          segment.to.y,
          preview ? 3.2 : 4,
          alpha
        );
      }

      if (this.shutterOpen) {
        for (const point of trace.bouncePoints) {
          const glow = ctx.createRadialGradient(point.x, point.y, 1, point.x, point.y, 15);
          glow.addColorStop(0, 'rgba(255, 251, 221, 0.95)');
          glow.addColorStop(0.3, 'rgba(255, 214, 123, 0.62)');
          glow.addColorStop(1, 'rgba(255, 190, 82, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawBeam(ctx, x1, y1, x2, y2, width, alpha) {
      ctx.strokeStyle = `rgba(255, 211, 113, ${alpha * 0.4})`;
      ctx.lineWidth = width * 5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 244, 199, ${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    _drawReceiver(ctx, receiver, targeted, tutorialTarget) {
      const active = receiver.activated;
      const pulse = 0.85 + Math.sin(this.visualTime * 4) * 0.15;
      const glowRadius = active ? 48 * pulse : (targeted ? 36 : (tutorialTarget ? 28 : 0));

      ctx.save();
      if (glowRadius > 0) {
        const glow = ctx.createRadialGradient(
          receiver.x,
          receiver.y,
          2,
          receiver.x,
          receiver.y,
          glowRadius
        );
        glow.addColorStop(
          0,
          active ? 'rgba(255, 241, 177, 0.76)' : 'rgba(255, 214, 122, 0.48)'
        );
        glow.addColorStop(
          0.4,
          active ? 'rgba(255, 192, 92, 0.24)' : 'rgba(255, 192, 92, 0.14)'
        );
        glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(receiver.x, receiver.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = active ? 'rgba(255, 232, 166, 0.95)' : 'rgba(13, 30, 24, 0.9)';
      ctx.strokeStyle = active || targeted || tutorialTarget
        ? 'rgba(255, 225, 147, 0.95)'
        : 'rgba(207, 168, 97, 0.72)';
      ctx.lineWidth = active ? 2.5 : 1.7;
      ctx.beginPath();
      ctx.arc(receiver.x, receiver.y, receiver.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = active ? 'rgba(255, 250, 219, 0.95)' : 'rgba(116, 189, 163, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        receiver.x,
        receiver.y,
        receiver.radius + 4,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (active ? 1 : receiver.charge)
      );
      ctx.stroke();

      ctx.fillStyle = active ? '#fff8d8' : 'rgba(214, 195, 146, 0.82)';
      ctx.textAlign = 'center';
      ctx.font = '600 9px "Segoe UI", sans-serif';
      ctx.fillText(receiver.label.toUpperCase(), receiver.x, receiver.y + 34);
      ctx.restore();
    }

    _ensureAudio() {
      const AudioContextConstructor = global.AudioContext || global.webkitAudioContext;
      if (!AudioContextConstructor) {
        return;
      }
      if (!this.audioContext) {
        this.audioContext = new AudioContextConstructor();
      }
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
    }

    _playActivationTone(activationNumber) {
      if (!this.audioContext || this.audioContext.state !== 'running') {
        return;
      }

      const now = this.audioContext.currentTime;
      const oscillator = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(440 + activationNumber * 110, now);
      oscillator.frequency.exponentialRampToValueAtTime(880 + activationNumber * 110, now + 0.2);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      oscillator.connect(gain);
      gain.connect(this.audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.43);
    }

    _drawReflector(ctx, reflector, index, aimTarget = false) {
      const { THEME } = this.config;
      const selected = index === this.selectedIndex;
      const tangentAngle = reflector.baseAngle + reflector.tilt;
      const degrees = Math.round((reflector.tilt * 180) / Math.PI);

      ctx.save();
      ctx.translate(reflector.x, reflector.y);

      if (selected || aimTarget) {
        const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 54);
        halo.addColorStop(
          0,
          selected ? 'rgba(169, 233, 207, 0.22)' : 'rgba(255, 211, 121, 0.24)'
        );
        halo.addColorStop(
          1,
          selected ? 'rgba(169, 233, 207, 0)' : 'rgba(255, 211, 121, 0)'
        );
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
      ctx.moveTo(-40, 12);
      ctx.quadraticCurveTo(0, -12, 40, 12);
      ctx.stroke();

      ctx.strokeStyle = THEME.JADE_LIGHT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, 9.72);
      ctx.quadraticCurveTo(0, -9.72, 36, 9.72);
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
      const node = index === 0 ? 'NODE I' : 'NODE II';
      ctx.fillText(`${node} · ${sign}${degrees}°`, reflector.x, reflector.y + 32);
      ctx.restore();
    }
  }

  JadeCatoptric.CatoptricSystem = CatoptricSystem;
})(window);
