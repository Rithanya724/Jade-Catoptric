(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Renders tranquil Phase 2 dynamic atmosphere across the imperial terrace garden:
   * - Breathing golden sunlight rays & sparkling pond sun-path
   * - Expanding pond water ripples
   * - Warm corner stone lantern & pavilion silk lantern halos
   * - Subtle incense wisps curling from the eastern jade tripod censer
   * - Swaying outer bamboo foliage, drifting plum petals, and sunlit golden motes
   * - Specular sheen sweeps across the central jade medallion and western Bi-disc
   */
  class GardenAmbience {
    /**
     * @param {object} config JadeCatoptric.CONFIG
     * @param {Array<{ x: number, y: number, phase: number }>} lanternAnchors
     * @param {Array<{ x: number, y: number, phase: number }>} [pavilionLanternAnchors]
     */
    constructor(config, lanternAnchors, pavilionLanternAnchors = []) {
      this.config = config;
      this.lanternAnchors = lanternAnchors;
      this.pavilionLanternAnchors = pavilionLanternAnchors;

      this._elapsed = 0;
      this._prevElapsed = 0;
      this._rippleSpawnTimer = 0;

      this._petals = [];
      this._motes = [];
      this._ripples = [];

      this._bambooClusters = [
        { x: 52, y: 404, baseAngle: 0.42, scale: 0.95, phase: 0.2 },
        { x: 34, y: 444, baseAngle: 0.72, scale: 0.85, phase: 1.4 },
        { x: 1228, y: 404, baseAngle: Math.PI - 0.42, scale: 0.95, phase: 2.1 },
        { x: 1246, y: 450, baseAngle: Math.PI - 0.7, scale: 0.85, phase: 3.3 },
        { x: 56, y: 545, baseAngle: -0.45, scale: 0.9, phase: 4.0 },
        { x: 1224, y: 548, baseAngle: Math.PI + 0.45, scale: 0.9, phase: 5.1 }
      ];

      this._seedEntities();
    }

    /**
     * Fixed-timestep update for ambient garden particles and ripples.
     * @param {number} dt Fixed simulation step in seconds
     */
    update(dt) {
      this._prevElapsed = this._elapsed;
      this._elapsed += dt;

      const { WORLD, AMBIENCE } = this.config;

      for (const p of this._petals) {
        p.prevX = p.x;
        p.prevY = p.y;
        p.prevRot = p.rot;

        p.phase += p.flutterSpeed * dt;
        p.x += (p.vx + Math.sin(p.phase) * 9) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.8) * 5) * dt;
        p.rot += p.rotSpeed * dt;

        if (p.x > WORLD.WIDTH + 30 || p.y > WORLD.HEIGHT + 30) {
          if (Math.random() < 0.6) {
            p.x = -24;
            p.y = Math.random() * WORLD.HEIGHT * 0.82;
          } else {
            p.x = Math.random() * WORLD.WIDTH * 0.78;
            p.y = -24;
          }
          p.prevX = p.x;
          p.prevY = p.y;
        }
      }

      for (const m of this._motes) {
        m.prevX = m.x;
        m.prevY = m.y;
        m.phase += m.pulseSpeed * dt;
        m.x += Math.cos(m.phase * 0.6 + m.driftOffset) * m.driftRadius * dt;
        m.y += (m.vy + Math.sin(m.phase) * 4) * dt;

        if (m.y < -20) {
          m.y = WORLD.HEIGHT + 20;
          m.x = Math.random() * WORLD.WIDTH;
          m.prevX = m.x;
          m.prevY = m.y;
        }
      }

      for (let i = this._ripples.length - 1; i >= 0; i--) {
        const r = this._ripples[i];
        r.prevProgress = r.progress;
        r.progress += dt / r.duration;
        if (r.progress >= 1) {
          this._ripples.splice(i, 1);
        }
      }

      this._rippleSpawnTimer += dt;
      if (this._rippleSpawnTimer >= AMBIENCE.RIPPLE_SPAWN_INTERVAL) {
        this._rippleSpawnTimer = 0;
        this._spawnPondRipple(0);
      }
    }

    /**
     * Renders dynamic ambience in logical world coordinates with sub-frame interpolation.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} alpha Interpolation factor in [0, 1]
     */
    render(ctx, alpha) {
      const { lerp } = JadeCatoptric.CanvasHelpers;
      const time = lerp(this._prevElapsed, this._elapsed, alpha);

      this._drawPondSunSparklesAndRipples(ctx, time, alpha);
      this._drawAnimatedSunbeams(ctx, time);
      this._drawLanternHalos(ctx, time);
      this._drawJadeSpecularGlints(ctx, time);
      this._drawCenserIncenseWisps(ctx, time);
      this._drawSwayingBambooLeaves(ctx, time);
      this._drawMotes(ctx, alpha, time);
      this._drawPetals(ctx, alpha);
    }

    _seedEntities() {
      const { WORLD, AMBIENCE } = this.config;

      for (let i = 0; i < AMBIENCE.PETAL_COUNT; i++) {
        const x = Math.random() * WORLD.WIDTH;
        const y = Math.random() * WORLD.HEIGHT;
        this._petals.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: 15 + Math.random() * 14,
          vy: 10 + Math.random() * 9,
          rot: Math.random() * Math.PI * 2,
          prevRot: 0,
          rotSpeed: (Math.random() - 0.5) * 1.3,
          flutterSpeed: 1.4 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          size: 3.3 + Math.random() * 2.6,
          blush: i % 3 === 0
        });
        this._petals[i].prevRot = this._petals[i].rot;
      }

      for (let i = 0; i < AMBIENCE.MOTE_COUNT; i++) {
        const x = Math.random() * WORLD.WIDTH;
        const y = Math.random() * WORLD.HEIGHT;
        this._motes.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vy: -(3 + Math.random() * 5),
          driftRadius: 6 + Math.random() * 8,
          driftOffset: Math.random() * Math.PI * 2,
          pulseSpeed: 1.0 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          radius: 1.1 + Math.random() * 1.4,
          warmGold: i % 3 !== 0
        });
      }

      for (let i = 0; i < AMBIENCE.INITIAL_RIPPLES; i++) {
        this._spawnPondRipple(Math.random() * 0.75);
      }
    }

    _spawnPondRipple(initialProgress) {
      // Pond water zones avoiding terrace, side platforms, and mountain shore
      const zones = [
        { x: 148, y: 292, spreadX: 90, spreadY: 50 },
        { x: 1132, y: 292, spreadX: 90, spreadY: 50 },
        { x: 148, y: 574, spreadX: 80, spreadY: 60 },
        { x: 1132, y: 574, spreadX: 80, spreadY: 60 },
        { x: 520, y: 186, spreadX: 280, spreadY: 12 },
        { x: 400, y: 678, spreadX: 160, spreadY: 18 },
        { x: 880, y: 678, spreadX: 160, spreadY: 18 }
      ];
      const zone = zones[Math.floor(Math.random() * zones.length)];
      this._ripples.push({
        x: zone.x + (Math.random() - 0.5) * zone.spreadX,
        y: zone.y + (Math.random() - 0.5) * zone.spreadY,
        maxRadius: 20 + Math.random() * 18,
        duration: 3.4 + Math.random() * 1.3,
        progress: initialProgress,
        prevProgress: initialProgress
      });
    }

    _drawPondSunSparklesAndRipples(ctx, time, alpha) {
      const { SUN, WORLD } = this.config;
      const { lerp } = JadeCatoptric.CanvasHelpers;

      ctx.save();
      ctx.lineCap = 'round';

      // Shimmering golden sunlight column dancing across the northern pond
      for (let i = 0; i < 8; i++) {
        const py = WORLD.HORIZON_Y + 9 + i * 3.4;
        const halfSpan = 28 - i * 1.8 + Math.sin(time * 1.3 + i) * 6;
        const driftX = Math.sin(time * 0.9 + i * 1.4) * 10;
        const glint = 0.14 + 0.14 * Math.sin(time * 1.9 + i * 1.1);

        ctx.strokeStyle = `rgba(255, 224, 152, ${glint.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(SUN.X - halfSpan + driftX, py);
        ctx.lineTo(SUN.X + halfSpan + driftX, py);
        ctx.stroke();
      }

      // Soft jade water reflections in left & right pond pockets
      ctx.strokeStyle = 'rgba(164, 218, 196, 0.08)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const y = 250 + i * 108;
        const drift = Math.sin(time * 0.45 + i * 1.3) * 16;
        ctx.beginPath();
        ctx.moveTo(68 + drift, y);
        ctx.lineTo(132 + drift, y);
        ctx.moveTo(1148 - drift, y + 14);
        ctx.lineTo(1212 - drift, y + 14);
        ctx.stroke();
      }

      // Concentric water ripples
      for (const r of this._ripples) {
        const p = lerp(r.prevProgress, r.progress, alpha);
        const fade = Math.sin(p * Math.PI);
        const radius = 4 + p * r.maxRadius;

        ctx.strokeStyle = `rgba(176, 228, 208, ${(0.22 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, radius, radius * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (p > 0.28) {
          const innerR = Math.max(2, radius * 0.56);
          ctx.strokeStyle = `rgba(244, 223, 169, ${(0.1 * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, innerR, innerR * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawAnimatedSunbeams(ctx, time) {
      const { SUN } = this.config;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const rays = [
        { angleA: 0.72, angleB: 0.88, len: 560, baseAlpha: 0.032, phase: 0.2 },
        { angleA: 1.02, angleB: 1.24, len: 640, baseAlpha: 0.038, phase: 1.9 },
        { angleA: 1.38, angleB: 1.56, len: 540, baseAlpha: 0.026, phase: 3.4 }
      ];

      for (const ray of rays) {
        const pulse = 0.72 + 0.28 * Math.sin(time * 0.55 + ray.phase);
        const sway = Math.sin(time * 0.28 + ray.phase) * 0.022;
        const a1 = ray.angleA + sway;
        const a2 = ray.angleB + sway;

        const x1 = SUN.X + Math.cos(a1) * ray.len;
        const y1 = SUN.Y + Math.sin(a1) * ray.len;
        const x2 = SUN.X + Math.cos(a2) * ray.len;
        const y2 = SUN.Y + Math.sin(a2) * ray.len;

        const alpha = (ray.baseAlpha * pulse).toFixed(3);
        const grad = ctx.createLinearGradient(SUN.X, SUN.Y, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        grad.addColorStop(0, `rgba(255, 232, 168, ${alpha})`);
        grad.addColorStop(0.65, `rgba(245, 200, 118, ${(alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(245, 200, 118, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(SUN.X, SUN.Y);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    _drawLanternHalos(ctx, time) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (const l of this.lanternAnchors) {
        const pulse = 0.88 + 0.12 * Math.sin(time * 1.55 + l.phase);
        const radius = 78 * pulse;
        const halo = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, radius);
        halo.addColorStop(0, 'rgba(255, 228, 162, 0.34)');
        halo.addColorStop(0.36, 'rgba(242, 166, 73, 0.15)');
        halo.addColorStop(1, 'rgba(242, 166, 73, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(l.x, l.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const pl of this.pavilionLanternAnchors) {
        const pulse = 0.85 + 0.15 * Math.sin(time * 1.7 + pl.phase);
        const radius = 34 * pulse;
        const halo = ctx.createRadialGradient(pl.x, pl.y, 2, pl.x, pl.y, radius);
        halo.addColorStop(0, 'rgba(255, 206, 138, 0.36)');
        halo.addColorStop(0.5, 'rgba(217, 83, 56, 0.14)');
        halo.addColorStop(1, 'rgba(217, 83, 56, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawJadeSpecularGlints(ctx, time) {
      const t = this.config.TERRACE;
      const { LEFT } = this.config.SIDE_PLATFORMS;

      // Sweep across central Catoptric jade disc
      this._drawDiscGlint(ctx, t.X + t.WIDTH * 0.5, t.Y + t.HEIGHT * 0.5, 38, time, 7.5, 0);

      // Periodic sunlight glint on western Jade Bi-Disc ornament
      this._drawDiscGlint(ctx, LEFT.x + LEFT.width * 0.5, LEFT.y + LEFT.height * 0.5 - 6, 23, time, 9.0, 2.2);
    }

    _drawDiscGlint(ctx, cx, cy, radius, time, period, phaseOffset) {
      const { lerp } = JadeCatoptric.CanvasHelpers;
      const cycle = ((time + phaseOffset) % period) / period;
      if (cycle > 0.25) {
        return;
      }
      const sweep = cycle / 0.25;
      const alpha = Math.sin(sweep * Math.PI) * 0.24;
      const offset = lerp(-radius * 1.15, radius * 1.15, sweep);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.translate(cx + offset, cy);
      ctx.rotate(-0.55);
      const grad = ctx.createLinearGradient(-12, 0, 12, 0);
      grad.addColorStop(0, 'rgba(244, 223, 169, 0)');
      grad.addColorStop(0.5, `rgba(244, 223, 169, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(244, 223, 169, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-12, -radius * 1.4, 24, radius * 2.8);
      ctx.restore();
    }

    _drawCenserIncenseWisps(ctx, time) {
      const { RIGHT } = this.config.SIDE_PLATFORMS;
      const baseX = RIGHT.x + RIGHT.width * 0.5;
      const baseY = RIGHT.y + RIGHT.height * 0.5 - 16;

      ctx.save();
      ctx.strokeStyle = 'rgba(246, 232, 198, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';

      for (let i = 0; i < 2; i++) {
        const phase = time * 1.1 + i * 2.4;
        ctx.beginPath();
        ctx.moveTo(baseX + (i - 0.5) * 3, baseY);
        ctx.bezierCurveTo(
          baseX - 8 + Math.sin(phase) * 7,
          baseY - 12,
          baseX + 8 + Math.cos(phase * 0.9) * 7,
          baseY - 24,
          baseX + Math.sin(phase * 0.7) * 6,
          baseY - 38
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSwayingBambooLeaves(ctx, time) {
      const { THEME } = this.config;
      ctx.save();

      for (const c of this._bambooClusters) {
        const sway = Math.sin(time * 0.95 + c.phase) * 0.065;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.baseAngle + sway);
        ctx.scale(c.scale, c.scale);

        const leafOffsets = [
          { angle: -0.45, len: 32, width: 5.5 },
          { angle: -0.1, len: 40, width: 6.5 },
          { angle: 0.28, len: 36, width: 6.0 },
          { angle: 0.65, len: 26, width: 5.0 }
        ];

        for (let i = 0; i < leafOffsets.length; i++) {
          const leaf = leafOffsets[i];
          ctx.save();
          ctx.rotate(leaf.angle);
          ctx.fillStyle = i % 2 === 0 ? THEME.BAMBOO_MID : THEME.BAMBOO_DARK;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(leaf.len * 0.45, -leaf.width, leaf.len, 0);
          ctx.quadraticCurveTo(leaf.len * 0.45, leaf.width, 0, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    _drawMotes(ctx, alpha, time) {
      const { lerp } = JadeCatoptric.CanvasHelpers;
      ctx.save();
      for (const m of this._motes) {
        const x = lerp(m.prevX, m.x, alpha);
        const y = lerp(m.prevY, m.y, alpha);
        const glow = 0.24 + 0.26 * (0.5 + 0.5 * Math.sin(time * m.pulseSpeed + m.phase));

        ctx.fillStyle = m.warmGold
          ? `rgba(248, 224, 162, ${glow.toFixed(3)})`
          : `rgba(169, 233, 207, ${glow.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPetals(ctx, alpha) {
      const { THEME } = this.config;
      const { lerp } = JadeCatoptric.CanvasHelpers;
      ctx.save();

      for (const p of this._petals) {
        const x = lerp(p.prevX, p.x, alpha);
        const y = lerp(p.prevY, p.y, alpha);
        const rot = lerp(p.prevRot, p.rot, alpha);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = p.blush ? THEME.PETAL_BLUSH : THEME.PETAL_LIGHT;

        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  JadeCatoptric.GardenAmbience = GardenAmbience;
})(window);
