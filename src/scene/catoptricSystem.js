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
      this.levelId = 1;
      this.levelConfig = null;
      this.reflectors = [];
      this.receivers = [];
      this.counterweights = [];
      this.energyWells = [];
      this.resourceFeedback = '';
      this.resourceFeedbackTime = 0;
      this.selectedIndex = 0;
      this.player = {
        x: config.PLAYER.SPAWN_X,
        y: config.PLAYER.SPAWN_Y,
        velocityX: 0,
        velocityY: 0,
        health: 3
      };
      this.hasPlayerMoved = false;
      this.shadowTrail = [];
      this.shadow = null;
      this._shadowHitCooldown = 0;
      this._damageFlash = 0;
      this._previousReflectorHitCount = 0;
      this._nextFootstepAt = 0;
      this._nextTiltSoundAt = 0;
      this.tutorialMarker = {
        x: config.PLAYER.SPAWN_X + 56,
        y: config.PLAYER.SPAWN_Y
      };
      this._movementKeys = new Set();
      this._moveDestination = null;
      this.energy = config.GAMEPLAY.ENERGY_CAPACITY;
      this.shutterOpen = false;
      this.finished = false;
      this.tutorialStep = 0;
      this._pendingNodeTwoSelection = false;
      this.visualTime = 0;
      this.lastTrace = null;
      this.audioContext = null;
      this.masterGain = null;
      this.musicOscillators = [];
      this.soundMuted = false;
      this._nextFootstepAt = 0;
      this._nextTiltSoundAt = 0;
      this._previousReflectorHitCount = 0;
      this._drag = null;
      this._boundPointerDown = this._handlePointerDown.bind(this);
      this._boundPointerMove = this._handlePointerMove.bind(this);
      this._boundPointerUp = this._handlePointerUp.bind(this);
      this.setLevel(1);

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
      this._drawShadowHazard(ctx);
      this._drawEnergyWells(ctx);
      this._drawCounterweights(ctx);
      const tutorialReceiverIndex = this.tutorialStep === 2
        ? 0
        : this.tutorialStep >= 3
          ? this.receivers.findIndex(receiver => !receiver.activated)
          : -1;
      for (let i = 0; i < this.receivers.length; i++) {
        this._drawReceiver(
          ctx,
          this.receivers[i],
          Boolean(
            this.shutterOpen &&
            trace.receiverHit &&
            i === trace.receiverHit.index
          ),
          i === tutorialReceiverIndex
        );
      }
      for (let i = 0; i < this.reflectors.length; i++) {
        this._drawReflector(
          ctx,
          this.reflectors[i],
          i,
          this.tutorialStep === 1 && i === 0 || this.tutorialStep === 2 && i === 1
        );
      }
      if (this.tutorialStep === 0) {
        this._drawTutorialMarker(ctx);
      }
      this._drawPlayer(ctx);
    }

    handleKeyDown(event) {
      if (event.repeat) {
        return false;
      }

      if (
        event.code === 'KeyW' ||
        event.code === 'KeyA' ||
        event.code === 'KeyS' ||
        event.code === 'KeyD'
      ) {
        this._movementKeys.add(event.code);
        this._moveDestination = null;
        this._ensureAudio();
        return true;
      }
      if (event.code === 'Space') {
        this.toggleShutter();
        return true;
      }
      const digit = Number(event.code.replace(/^(?:Digit|Numpad)/, ''));
      if (/^(?:Digit|Numpad)[1-9]$/.test(event.code) && digit <= this.reflectors.length) {
        this.selectedIndex = digit - 1;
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

    handleKeyUp(event) {
      return this._movementKeys.delete(event.code);
    }

    get activatedCount() {
      return this.receivers.filter(receiver => receiver.activated).length;
    }

    setLevel(levelId) {
      if (levelId !== 1 && levelId !== 2) {
        throw new RangeError(`Unsupported level: ${levelId}`);
      }

      this.levelId = levelId;
      this.levelConfig = levelId === 2
        ? this.config.LEVELS.LEVEL_2
        : {
            TITLE: 'Level I · Two-Node Trial',
            PLAYER_SPAWN: { x: this.config.PLAYER.SPAWN_X, y: this.config.PLAYER.SPAWN_Y },
            STARTING_TILTS: this.config.GAMEPLAY.STARTING_TILTS,
            GAMEPLAY: this.config.GAMEPLAY,
            REFLECTORS: [
              { id: 'relay-1', label: 'Node I', x: 510, y: 354 },
              { id: 'relay-2', label: 'Node II', x: 770, y: 354 }
            ],
            RECEIVERS: this.config.GAMEPLAY.RECEIVERS
          };

      this.reflectors = this.levelConfig.REFLECTORS.map((position, index, positions) => {
        const previous = index === 0
          ? { x: this.config.SUN.X, y: this.config.SUN.Y }
          : positions[index - 1];
        const next = index === positions.length - 1
          ? this.levelConfig.RECEIVERS[0]
          : positions[index + 1];
        const incomingAngle = Math.atan2(position.y - previous.y, position.x - previous.x);
        const outgoingAngle = Math.atan2(next.y - position.y, next.x - position.x);
        const initialTilt = this.levelConfig.STARTING_TILTS[index] || 0;
        const baseAngle = levelId === 1
          ? index === 0
            ? incomingAngle * 0.5
            : outgoingAngle * 0.5
          : (incomingAngle + outgoingAngle) * 0.5;
        return {
          ...position,
          baseAngle,
          initialTilt,
          tilt: initialTilt,
          stability: 100
        };
      });
      this.receivers = this.levelConfig.RECEIVERS.map(receiverConfig => ({
        ...receiverConfig,
        charge: 0,
        activated: false
      }));
      this.counterweights = (this.levelConfig.COUNTERWEIGHTS || []).map(counterweight => ({
        ...counterweight,
        stress: 0,
        broken: false,
        crackStage: 0
      }));
      this.energyWells = (this.levelConfig.ENERGY_WELLS || []).map(well => ({
        ...well,
        cooldown: 0,
        rearmed: true
      }));
      this.player.x = this.levelConfig.PLAYER_SPAWN.x;
      this.player.y = this.levelConfig.PLAYER_SPAWN.y;
      this.player.health = this.levelId === 2
        ? this.levelConfig.HAZARD.PLAYER_HEALTH
        : 3;
      this.hasPlayerMoved = false;
      this.shadowTrail = [];
      this.shadow = null;
      this._shadowHitCooldown = 0;
      this._damageFlash = 0;
      this.tutorialStep = levelId === 1 ? 0 : 4;
      this.reset();
    }

    toggleShutter() {
      if (this.finished || (!this.shutterOpen && this.energy <= 0)) {
        return false;
      }

      this.shutterOpen = !this.shutterOpen;
      if (this.shutterOpen) {
        this._ensureAudio();
      }
      this._playTone(this.shutterOpen ? 520 : 330, 0.14, 'sine', 0.045);
      this._playTone(this.shutterOpen ? 520 : 330, 0.14, 'sine', 0.045);
      this.lastTrace = this._traceBeams();
      this._advanceTutorial(this.lastTrace);
      return true;
    }

    update(dt) {
      this.visualTime += dt;
      this._shadowHitCooldown = Math.max(0, this._shadowHitCooldown - dt);
      this._damageFlash = Math.max(0, this._damageFlash - dt);
      this.resourceFeedbackTime = Math.max(0, this.resourceFeedbackTime - dt);
      this._updatePlayer(dt);
      if (this.levelId === 2) {
        this._updateEnergyWells(dt);
        this._updateCounterweights(dt);
        this._updateShadowHazard();
      } else {
        this.shadow = null;
      }
      const trace = this._traceBeams();
      this.lastTrace = trace;
      this._advanceTutorial(trace);
      const reflectorHitCount = trace.reflectorHits.filter(Boolean).length;
      if (this.shutterOpen && reflectorHitCount > this._previousReflectorHitCount) {
        this._playTone(590 + reflectorHitCount * 75, 0.11, 'sine', 0.035);
      }
      this._previousReflectorHitCount = reflectorHitCount;

      if (this.finished) {
        return;
      }

      const gameplay = this.levelConfig.GAMEPLAY;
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

    setSoundMuted(muted) {
      this.soundMuted = Boolean(muted);
      this._ensureAudio();
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(
          this.soundMuted ? 0 : 0.65,
          this.audioContext.currentTime,
          0.04
        );
      }
    }

    playFeedback(kind) {
      const cues = {
        victory: [[660, 0], [830, 0.16], [990, 0.32]],
        defeat: [[260, 0], [180, 0.18], [110, 0.36]]
      };
      for (const [frequency, delay] of cues[kind] || []) {
        this._playTone(frequency, 0.32, kind === 'victory' ? 'sine' : 'triangle', 0.06, delay);
      }
    }

    reset() {
      if (this._drag && this.canvas.hasPointerCapture(this._drag.pointerId)) {
        this.canvas.releasePointerCapture(this._drag.pointerId);
      }
      this._drag = null;
      this._movementKeys.clear();
      this._moveDestination = null;
      this.player.x = this.levelConfig.PLAYER_SPAWN.x;
      this.player.y = this.levelConfig.PLAYER_SPAWN.y;
      this.player.velocityX = 0;
      this.player.velocityY = 0;
      this.player.health = this.levelId === 2
        ? this.levelConfig.HAZARD.PLAYER_HEALTH
        : 3;
      this.hasPlayerMoved = false;
      this.shadowTrail = [];
      this.shadow = null;
      this._shadowHitCooldown = 0;
      this._damageFlash = 0;
      this._previousReflectorHitCount = 0;
      this.energy = this.levelConfig.GAMEPLAY.ENERGY_CAPACITY;
      this.shutterOpen = false;
      this.finished = false;
      this.tutorialStep = this.levelId === 1 ? 0 : 4;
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
      for (const counterweight of this.counterweights) {
        counterweight.stress = 0;
        counterweight.broken = false;
        counterweight.crackStage = 0;
      }
      for (const well of this.energyWells) {
        well.cooldown = 0;
        well.rearmed = true;
      }
      this.resourceFeedback = '';
      this.resourceFeedbackTime = 0;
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
      if (this.visualTime >= this._nextTiltSoundAt) {
        this._playTone(380 + Math.abs(reflector.tilt) * 120, 0.07, 'triangle', 0.025);
        this._nextTiltSoundAt = this.visualTime + 0.08;
      }
    }

    _updatePlayer(dt) {
      let horizontal = Number(this._movementKeys.has('KeyD')) -
        Number(this._movementKeys.has('KeyA'));
      let vertical = Number(this._movementKeys.has('KeyS')) -
        Number(this._movementKeys.has('KeyW'));
      const player = this.player;
      const previousX = player.x;
      const previousY = player.y;
      const speed = this.config.PLAYER.MOVE_SPEED;
      if (!horizontal && !vertical && this._moveDestination) {
        horizontal = this._moveDestination.x - player.x;
        vertical = this._moveDestination.y - player.y;
        if (
          Math.hypot(horizontal, vertical) <= speed * dt &&
          !this._collidesAt(this._moveDestination.x, this._moveDestination.y)
        ) {
          player.x = this._moveDestination.x;
          player.y = this._moveDestination.y;
          player.velocityX = 0;
          player.velocityY = 0;
          this._moveDestination = null;
          horizontal = 0;
          vertical = 0;
        }
      }
      const magnitude = Math.hypot(horizontal, vertical) || 1;
      const targetX = (horizontal / magnitude) * speed;
      const targetY = (vertical / magnitude) * speed;
      const response = horizontal || vertical
        ? this.config.PLAYER.ACCEL
        : this.config.PLAYER.DECEL;
      const blend = 1 - Math.exp(-response * dt);
      const { RADIUS } = this.config.PLAYER;
      const bounds = this.levelConfig.TERRACE;
      const X = bounds ? bounds.x : this.config.TERRACE.X;
      const Y = bounds ? bounds.y : this.config.TERRACE.Y;
      const WIDTH = bounds ? bounds.width : this.config.TERRACE.WIDTH;
      const HEIGHT = bounds ? bounds.height : this.config.TERRACE.HEIGHT;

      player.velocityX += (targetX - player.velocityX) * blend;
      player.velocityY += (targetY - player.velocityY) * blend;
      const nextX = Math.max(
        X + RADIUS,
        Math.min(X + WIDTH - RADIUS, player.x + player.velocityX * dt)
      );
      if (this._collidesAt(nextX, player.y)) {
        player.velocityX = 0;
      } else {
        player.x = nextX;
      }

      const nextY = Math.max(
        Y + RADIUS,
        Math.min(Y + HEIGHT - RADIUS, player.y + player.velocityY * dt)
      );
      if (this._collidesAt(player.x, nextY)) {
        player.velocityY = 0;
      } else {
        player.y = nextY;
      }
      if (
        this.levelId === 2 &&
        Math.hypot(
          player.x - this.levelConfig.PLAYER_SPAWN.x,
          player.y - this.levelConfig.PLAYER_SPAWN.y
        ) > 4
      ) {
        this.hasPlayerMoved = true;
      }
      if (
        Math.hypot(player.x - previousX, player.y - previousY) > 0.15 &&
        this.visualTime >= this._nextFootstepAt
      ) {
        this._playTone(145 + (Math.floor(this.visualTime * 2) % 3) * 18, 0.055, 'triangle', 0.018);
        this._nextFootstepAt = this.visualTime + 0.34;
      }

      if (
        this.levelId === 1 &&
        this.tutorialStep === 0 &&
        Math.hypot(player.x - this.tutorialMarker.x, player.y - this.tutorialMarker.y) <= 18
      ) {
        this.tutorialStep = 1;
      }
    }

    _collidesAt(x, y) {
      const { RADIUS } = this.config.PLAYER;
      const bounds = this.levelConfig.TERRACE;
      const left = bounds ? bounds.x : this.config.TERRACE.X;
      const top = bounds ? bounds.y : this.config.TERRACE.Y;
      const width = bounds ? bounds.width : this.config.TERRACE.WIDTH;
      const height = bounds ? bounds.height : this.config.TERRACE.HEIGHT;
      if (
        x < left + RADIUS ||
        x > left + width - RADIUS ||
        y < top + RADIUS ||
        y > top + height - RADIUS
      ) {
        return true;
      }

      const rectangles = this.levelId === 2
        ? this.levelConfig.STONE_STRUCTURES.concat(
            this.counterweights.filter(weight => !weight.broken)
          )
        : [];
      for (const obstacle of rectangles) {
        const nearestX = Math.max(obstacle.x, Math.min(x, obstacle.x + obstacle.width));
        const nearestY = Math.max(obstacle.y, Math.min(y, obstacle.y + obstacle.height));
        if (Math.hypot(x - nearestX, y - nearestY) < RADIUS) {
          return true;
        }
      }

      const reflectorRadius = RADIUS + 25;
      for (const reflector of this.reflectors) {
        if (Math.hypot(x - reflector.x, y - reflector.y) < reflectorRadius) {
          return true;
        }
      }
      for (const receiver of this.receivers) {
        if (Math.hypot(x - receiver.x, y - receiver.y) < RADIUS + receiver.radius) {
          return true;
        }
      }
      return false;
    }

    _handlePointerDown(event) {
      if (event.button !== 0) {
        return;
      }

      this._ensureAudio();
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
        event.preventDefault();
        const bounds = this.levelConfig.TERRACE;
        const X = bounds ? bounds.x : this.config.TERRACE.X;
        const Y = bounds ? bounds.y : this.config.TERRACE.Y;
        const WIDTH = bounds ? bounds.width : this.config.TERRACE.WIDTH;
        const HEIGHT = bounds ? bounds.height : this.config.TERRACE.HEIGHT;
        const { RADIUS } = this.config.PLAYER;
        this._moveDestination = {
          x: Math.max(X + RADIUS, Math.min(X + WIDTH - RADIUS, point.x)),
          y: Math.max(Y + RADIUS, Math.min(Y + HEIGHT - RADIUS, point.y))
        };
        return;
      }

      event.preventDefault();
      this._ensureAudio();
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
      if (this.visualTime >= this._nextTiltSoundAt) {
        this._playTone(380 + Math.abs(reflector.tilt) * 120, 0.07, 'triangle', 0.025);
        this._nextTiltSoundAt = this.visualTime + 0.08;
      }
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
        this.levelId === 1 &&
        this.tutorialStep === 1 &&
        trace.reflectorHits[1] &&
        trace.relayOffset <= 12
      ) {
        this.tutorialStep = 2;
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
      if (this.levelId === 1 && this.tutorialStep === 2 && this.receivers[0].activated) {
        this.tutorialStep = 3;
      }
    }

    _traceBeams() {
      const sun = { x: this.config.SUN.X, y: this.config.SUN.Y };
      const first = this.reflectors[0];
      const incomingAngle = Math.atan2(first.y - sun.y, first.x - sun.x);
      let direction = { x: Math.cos(incomingAngle), y: Math.sin(incomingAngle) };
      let origin = sun;
      const trace = {
        segments: [{
          from: origin,
          to: first,
          preview: true
        }],
        reflectorHits: this.reflectors.map(() => false),
        relayOffset: null,
        receiverHit: null,
        bouncePoints: []
      };

      for (let i = 0; i < this.reflectors.length; i++) {
        const reflector = this.reflectors[i];
        const hit = this._rayParabolaHit(origin, direction, reflector);
        if (!hit) {
          trace.segments[trace.segments.length - 1].to =
            this._rayWorldBoundary(origin, direction);
          return trace;
        }

        trace.reflectorHits[i] = true;
        trace.bouncePoints.push(hit);
        if (i === 1) {
          trace.relayOffset = Math.hypot(hit.x - reflector.x, hit.y - reflector.y);
        }
        trace.segments[trace.segments.length - 1].to = hit;
        direction = this._reflect(direction, hit.tangentAngle);
        origin = hit;
        if (i + 1 < this.reflectors.length) {
          trace.segments.push({ from: origin, to: this.reflectors[i + 1] });
        }
      }

      const boundary = this._rayWorldBoundary(origin, direction);
      trace.receiverHit = this._findReceiverHit(origin, direction, boundary.distance);
      const endpoint = trace.receiverHit
        ? trace.receiverHit.impact
        : { x: boundary.x, y: boundary.y };

      trace.segments.push({ from: origin, to: endpoint });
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
        this._drawDirectionArrow(ctx, segment, this.shutterOpen ? 0.92 : 0.56);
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

    _updateCounterweights(dt) {
      for (const counterweight of this.counterweights) {
        if (counterweight.broken) {
          continue;
        }
        const distance = Math.hypot(
          this.player.x - (counterweight.x + counterweight.width / 2),
          this.player.y - (counterweight.y + counterweight.height / 2)
        );
        if (distance <= counterweight.TRIGGER_RADIUS) {
          counterweight.stress = Math.min(
            counterweight.COLLAPSE_SECONDS,
            counterweight.stress + dt
          );
        } else {
          counterweight.stress = Math.max(0, counterweight.stress - dt * 0.35);
        }

        const crackStage = Math.floor(
          (counterweight.stress / counterweight.COLLAPSE_SECONDS) * 4
        );
        if (crackStage > counterweight.crackStage) {
          this._playTone(225 - crackStage * 22, 0.13, 'triangle', 0.035);
        }
        counterweight.crackStage = crackStage;
        if (counterweight.stress >= counterweight.COLLAPSE_SECONDS) {
          counterweight.broken = true;
          this._playTone(105, 0.42, 'sawtooth', 0.065);
          if (distance <= counterweight.DANGER_RADIUS) {
            this.player.health = Math.max(0, this.player.health - 1);
            this._damageFlash = 0.7;
          }
        }
      }
    }

    _drawCounterweights(ctx) {
      for (const counterweight of this.counterweights) {
        const { x, y, width, height, stress, COLLAPSE_SECONDS, broken } = counterweight;
        ctx.save();
        if (broken) {
          ctx.fillStyle = 'rgba(24, 28, 24, 0.78)';
          for (let i = 0; i < 4; i++) {
            const offset = (i - 1.5) * 8;
            ctx.beginPath();
            ctx.moveTo(x + width / 2 + offset, y + height - 4);
            ctx.lineTo(x + width / 2 + offset + 5, y + height / 2);
            ctx.lineTo(x + width / 2 + offset + 11, y + height - 8);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          continue;
        }

        const progress = stress / COLLAPSE_SECONDS;
        const warning = progress >= 0.62;
        const pulse = warning ? 0.62 + (Math.sin(this.visualTime * 9) + 1) * 0.16 : 0.45;
        ctx.fillStyle = 'rgba(4, 11, 9, 0.46)';
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 5, width, height, 5);
        ctx.fill();
        const stone = ctx.createLinearGradient(x, y, x + width, y + height);
        stone.addColorStop(0, warning ? '#b79b79' : '#aaa28f');
        stone.addColorStop(1, warning ? '#57453d' : '#686d60');
        ctx.fillStyle = stone;
        ctx.strokeStyle = warning
          ? `rgba(226, 122, 91, ${pulse})`
          : 'rgba(234, 215, 173, 0.66)';
        ctx.lineWidth = warning ? 2 : 1.3;
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 5);
        ctx.fill();
        ctx.stroke();

        if (progress >= 0.25) {
          ctx.strokeStyle = warning ? `rgba(44, 21, 21, ${pulse})` : 'rgba(46, 39, 34, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x + width * 0.62, y + 3);
          ctx.lineTo(x + width * 0.45, y + height * 0.42);
          ctx.lineTo(x + width * 0.7, y + height * 0.58);
          ctx.lineTo(x + width * 0.36, y + height - 3);
          ctx.moveTo(x + width * 0.46, y + height * 0.42);
          ctx.lineTo(x + width * 0.19, y + height * 0.33);
          ctx.stroke();
        }
        if (warning) {
          ctx.fillStyle = `rgba(232, 118, 83, ${pulse})`;
          ctx.font = '600 9px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CRACKING', x + width / 2, y - 6);
        }
        ctx.restore();
      }
    }

    _updateEnergyWells(dt) {
      for (const well of this.energyWells) {
        well.cooldown = Math.max(0, well.cooldown - dt);
        const distance = Math.hypot(this.player.x - well.x, this.player.y - well.y);
        if (distance > well.radius * 1.5 && well.cooldown <= 0) {
          well.rearmed = true;
        }
        if (
          this.shutterOpen ||
          !well.rearmed ||
          well.cooldown > 0 ||
          distance > well.radius ||
          this.energy >= this.levelConfig.GAMEPLAY.ENERGY_CAPACITY
        ) {
          continue;
        }
        this.energy = Math.min(
          this.levelConfig.GAMEPLAY.ENERGY_CAPACITY,
          this.energy + well.ENERGY
        );
        well.rearmed = false;
        well.cooldown = well.COOLDOWN_SECONDS;
        this.resourceFeedback = `${well.label} +${well.ENERGY}% energy`;
        this.resourceFeedbackTime = 2.2;
        this._playTone(680, 0.24, 'sine', 0.045);
      }
    }

    _drawEnergyWells(ctx) {
      for (const well of this.energyWells) {
        const ready = well.cooldown <= 0 && well.rearmed;
        const pulse = 21 + Math.sin(this.visualTime * 4) * 2;
        ctx.save();
        ctx.globalAlpha = ready ? 0.82 : 0.34;
        ctx.strokeStyle = ready ? 'rgba(144, 230, 199, 0.88)' : 'rgba(144, 230, 199, 0.42)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(well.x, well.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(95, 187, 157, 0.18)';
        ctx.beginPath();
        ctx.arc(well.x, well.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c9f3dc';
        ctx.font = '600 8px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('JADE SPRING', well.x, well.y + 39);
        ctx.restore();
      }
    }

    _drawDirectionArrow(ctx, segment, alpha) {
      const dx = segment.to.x - segment.from.x;
      const dy = segment.to.y - segment.from.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 20) {
        return;
      }

      const directionX = dx / distance;
      const directionY = dy / distance;
      const tipX = segment.to.x - directionX * 12;
      const tipY = segment.to.y - directionY * 12;
      const baseX = tipX - directionX * 9;
      const baseY = tipY - directionY * 9;

      ctx.save();
      ctx.fillStyle = `rgba(255, 239, 188, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(baseX - directionY * 4, baseY + directionX * 4);
      ctx.lineTo(baseX + directionY * 4, baseY - directionX * 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawTutorialMarker(ctx) {
      const { x, y } = this.tutorialMarker;
      const pulse = 18 + Math.sin(this.visualTime * 4) * 2;

      ctx.save();
      ctx.strokeStyle = 'rgba(169, 233, 207, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(169, 233, 207, 0.14)';
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d5f5e8';
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MOVE HERE', x, y + 34);
      ctx.restore();
    }

    _drawPlayer(ctx) {
      const { x, y } = this.player;
      const pulse = 14 + Math.sin(this.visualTime * 3) * 1.5;

      ctx.save();
      if (this._damageFlash > 0) {
        ctx.globalAlpha = 0.55 + Math.sin(this.visualTime * 45) * 0.3;
      }
      const glow = ctx.createRadialGradient(x, y - 2, 2, x, y - 2, pulse * 2);
      glow.addColorStop(0, 'rgba(169, 233, 207, 0.3)');
      glow.addColorStop(1, 'rgba(169, 233, 207, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 2, pulse * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(4, 12, 9, 0.58)';
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#427b66';
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x - 9, y + 8);
      ctx.quadraticCurveTo(x, y + 13, x + 9, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#a9e9cf';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e7d6b0';
      ctx.beginPath();
      ctx.arc(x, y - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _updateShadowHazard() {
      const hazard = this.levelConfig.HAZARD;
      if (!this.hasPlayerMoved) {
        this.shadowTrail = [];
        this.shadow = null;
        return;
      }

      this.shadowTrail.push({
        time: this.visualTime,
        x: this.player.x,
        y: this.player.y
      });
      const targetTime = this.visualTime - hazard.SHADOW_DELAY_SECONDS;
      while (
        this.shadowTrail.length > 2 &&
        this.shadowTrail[1].time < targetTime - hazard.SHADOW_DELAY_SECONDS
      ) {
        this.shadowTrail.shift();
      }

      this.shadow = targetTime >= 0
        ? this._sampleShadowTrail(targetTime)
        : null;
      if (
        this.shadow &&
        this._shadowHitCooldown <= 0 &&
        Math.hypot(this.player.x - this.shadow.x, this.player.y - this.shadow.y) <=
          this.config.PLAYER.RADIUS + hazard.SHADOW_RADIUS
      ) {
        this.player.health = Math.max(0, this.player.health - 1);
        this._shadowHitCooldown = hazard.HIT_COOLDOWN_SECONDS;
        this._damageFlash = 0.7;
        this._playTone(95, 0.31, 'sawtooth', 0.06);
      }
    }

    _sampleShadowTrail(targetTime) {
      let before = this.shadowTrail[0];
      let after = null;
      for (let i = 1; i < this.shadowTrail.length; i++) {
        after = this.shadowTrail[i];
        if (after.time >= targetTime) {
          break;
        }
        before = after;
        after = null;
      }
      if (!after || after.time === before.time) {
        return { x: before.x, y: before.y, path: this.shadowTrail.filter(
          point => point.time >= targetTime - this.levelConfig.HAZARD.SHADOW_DELAY_SECONDS &&
            point.time <= targetTime
        ) };
      }
      const blend = (targetTime - before.time) / (after.time - before.time);
      return {
        x: before.x + (after.x - before.x) * blend,
        y: before.y + (after.y - before.y) * blend,
        path: this.shadowTrail.filter(point =>
          point.time >= targetTime - this.levelConfig.HAZARD.SHADOW_DELAY_SECONDS &&
          point.time <= targetTime
        )
      };
    }

    _drawShadowHazard(ctx) {
      if (!this.shadow) {
        return;
      }

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (this.shadow.path.length > 1) {
        ctx.beginPath();
        ctx.moveTo(this.shadow.path[0].x, this.shadow.path[0].y);
        for (let i = 1; i < this.shadow.path.length; i++) {
          ctx.lineTo(this.shadow.path[i].x, this.shadow.path[i].y);
        }
        ctx.strokeStyle = 'rgba(20, 18, 38, 0.32)';
        ctx.lineWidth = this.config.PLAYER.RADIUS * 1.8;
        ctx.stroke();
      }
      const { x, y } = this.shadow;
      const pulse = this.levelConfig.HAZARD.SHADOW_RADIUS + Math.sin(this.visualTime * 6) * 2;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, pulse * 2.4);
      glow.addColorStop(0, 'rgba(34, 24, 49, 0.82)');
      glow.addColorStop(0.45, 'rgba(28, 27, 55, 0.54)');
      glow.addColorStop(1, 'rgba(18, 21, 39, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, pulse * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(18, 20, 35, 0.8)';
      ctx.beginPath();
      ctx.ellipse(x, y + 5, pulse * 0.8, pulse * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(137, 125, 179, 0.66)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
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
        this.masterGain = this.audioContext.createGain();
        this.masterGain.gain.value = this.soundMuted ? 0 : 0.65;
        this.masterGain.connect(this.audioContext.destination);

        const musicGain = this.audioContext.createGain();
        musicGain.gain.value = 0.022;
        musicGain.connect(this.masterGain);
        for (const [frequency, type, volume] of [
          [110, 'sine', 0.55],
          [164.81, 'triangle', 0.2]
        ]) {
          const oscillator = this.audioContext.createOscillator();
          const voiceGain = this.audioContext.createGain();
          oscillator.type = type;
          oscillator.frequency.value = frequency;
          voiceGain.gain.value = volume;
          oscillator.connect(voiceGain);
          voiceGain.connect(musicGain);
          oscillator.start();
          this.musicOscillators.push(oscillator);
        }
      }
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
    }

    _playTone(frequency, duration, type = 'sine', volume = 0.04, delay = 0) {
      this._ensureAudio();
      if (!this.audioContext || this.audioContext.state !== 'running') {
        return;
      }

      const start = this.audioContext.currentTime + delay;
      const oscillator = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.01);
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
      gain.connect(this.masterGain);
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
      const node = reflector.label || `NODE ${index + 1}`;
      ctx.fillText(`${node} · ${sign}${degrees}°`, reflector.x, reflector.y + 32);
      ctx.restore();
    }
  }

  JadeCatoptric.CatoptricSystem = CatoptricSystem;
})(window);
