(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Central coordinator for the solar trial, interactive catoptric system, HUD, and game loop.
   */
  class Game {
    /**
     * @param {{
     *   stageEl: HTMLElement,
     *   canvasEl: HTMLCanvasElement,
     *   toggleLoopBtn?: HTMLButtonElement | null,
     *   toggleBeamBtn?: HTMLButtonElement | null,
     *   restartBtn?: HTMLButtonElement | null,
     *   victoryOverlayEl?: HTMLElement | null,
     *   victoryEyebrowEl?: HTMLElement | null,
     *   victoryTitleEl?: HTMLElement | null,
     *   victoryMessageEl?: HTMLElement | null,
     *   continueLevelBtn?: HTMLButtonElement | null,
     *   replayLevelBtn?: HTMLButtonElement | null,
     *   loopBtnLabelEl?: HTMLElement | null,
     *   fpsReadoutEl?: HTMLElement | null,
     *   gameplayHud?: object
     * }} elements
     * @param {object} [config]
     */
    constructor(elements, config = JadeCatoptric.CONFIG) {
      this.elements = elements;
      this.config = config;
      this.currentLevel = 1;
      this.state = 'menu';
      this._pausedState = 'ready';
      this.timeRemaining = config.GAMEPLAY.TIMER_SECONDS;
      this._hudRefreshTimer = 0;

      this.viewport = new JadeCatoptric.Viewport(elements.canvasEl, elements.stageEl, {
        worldWidth: config.WORLD.WIDTH,
        worldHeight: config.WORLD.HEIGHT,
        maxDpr: config.LOOP.MAX_DPR
      });

      this.backdrop = new JadeCatoptric.TerraceBackdrop(config);
      this.ambience = new JadeCatoptric.GardenAmbience(
        config,
        this.backdrop.getLanternAnchors(),
        this.backdrop.getPavilionLanternAnchors()
      );
      this.catoptric = new JadeCatoptric.CatoptricSystem(
        config,
        elements.canvasEl,
        this.viewport
      );
      this.levelTwoEnvironment = new JadeCatoptric.LevelTwoEnvironment(config);

      this.loop = new JadeCatoptric.GameLoop({
        fixedStep: config.LOOP.FIXED_STEP,
        maxFrameDelta: config.LOOP.MAX_FRAME_DELTA,
        maxSubSteps: config.LOOP.MAX_SUB_STEPS,
        metricsIntervalMs: config.LOOP.METRICS_INTERVAL_MS,
        onUpdate: this._update.bind(this),
        onRender: this._render.bind(this),
        onMetrics: this._handleMetrics.bind(this)
      });

      this._unsubscribeResize = this.viewport.onResize(() => {
        this.backdrop.bake(this.viewport);
      });

      this._boundTogglePause = this.togglePause.bind(this);
      this._boundToggleBeam = this.toggleBeam.bind(this);
      this._boundToggleSound = this.toggleSound.bind(this);
      this._boundRestart = this.restart.bind(this);
      this._boundStartGame = this.startGame.bind(this);
      this._boundResumeGame = this.resume.bind(this);
      this._boundReturnToMenu = this.returnToMainMenu.bind(this);
      this._boundContinueLevel = this.continueToLevelTwo.bind(this);
      this._boundReplayLevel = this.restart.bind(this);
      this._boundKeyDown = this._handleKeyDown.bind(this);
      this._boundKeyUp = this._handleKeyUp.bind(this);
      this._bindControls();
    }

    /**
     * Initializes the scene, renders the opening frame, and starts requestAnimationFrame.
     */
    start() {
      this.backdrop.bake(this.viewport);
      this._render(0);
      this.elements.canvasEl.classList.add('is-ready');
      this.elements.canvasEl.setAttribute(
        'aria-label',
        this.currentLevel === 1
          ? 'Level one tutorial. Move with W A S D or click the terrace, aim two reflectors with the arrow keys or by dragging, and use Space to open or close the sunlight shutter.'
          : 'Level two relay challenge. Move with W A S D or click the terrace, aim four reflectors with the arrow keys or by dragging, and use Space to open or close the sunlight shutter.'
      );
      this._syncLevelAccessibility();
      this._showMainMenu();
      this._syncHud();
      this.loop.start();
    }

    startGame() {
      if (this.state !== 'menu') {
        return;
      }
      this.state = 'ready';
      this._hideMainMenu();
      this._syncHud();
      this.elements.canvasEl.focus();
    }

    _syncLevelAccessibility() {
      const levelNumber = this.currentLevel;
      const receiverCount = this.catoptric.receivers.length;
      const reflectorCount = this.catoptric.reflectors.length;
      this.elements.canvasEl.setAttribute(
        'aria-label',
        `Level ${levelNumber} solar trial. Move with W A S D or click the terrace; use 1 through ${reflectorCount} to select reflectors, arrow keys or dragging to tilt, and Space to open or close the sunlight shutter. Activate ${receiverCount} receivers.`
      );
    }

    pause() {
      if (this.state !== 'ready' && this.state !== 'playing') {
        return;
      }
      this._pausedState = this.state;
      this.state = 'paused';
      this.loop.pause();
      this._syncLoopUi(true);
      this._showPause();
      this._syncHud();
    }

    toggleSound() {
      this.catoptric.setSoundMuted(!this.catoptric.soundMuted);
      this._syncSoundUi();
    }

    resume() {
      if (this.state === 'paused') {
        this.state = this._pausedState;
      }
      this.loop.resume();
      this._syncLoopUi(false);
      this._hidePause();
      this._syncHud();
    }

    togglePause() {
      if (this.loop.isPaused) {
        this.resume();
        return false;
      }
      this.pause();
      return this.loop.isPaused;
    }

    toggleBeam() {
      if (!this.catoptric.toggleShutter()) {
        return;
      }
      this._startTimerIfNeeded();
      this._syncHud();
    }

    restart() {
      this.catoptric.setLevel(this.currentLevel);
      this.state = 'ready';
      this.timeRemaining = this.catoptric.levelConfig.GAMEPLAY.TIMER_SECONDS;
      this._hudRefreshTimer = 0;
      this._hideVictory();
      this._hidePause();
      this._hideGameOver();
      this._hideMainMenu();
      if (this.loop.isPaused) {
        this.resume();
      }
      this._syncHud();
    }

    returnToMainMenu() {
      this.currentLevel = 1;
      this.catoptric.setLevel(1);
      this.state = 'menu';
      this._pausedState = 'ready';
      this.timeRemaining = this.catoptric.levelConfig.GAMEPLAY.TIMER_SECONDS;
      this._hideVictory();
      this._hidePause();
      this._hideGameOver();
      if (this.loop.isPaused) {
        this.loop.resume();
        this._syncLoopUi(false);
      }
      this._showMainMenu();
      this._syncHud();
    }

    /**
     * Cleanly tears down listeners, loop, and viewport observers.
     */
    destroy() {
      this.loop.destroy();
      if (this._unsubscribeResize) {
        this._unsubscribeResize();
      }
      this.viewport.destroy();
      this.catoptric.destroy();
      this._unbindControls();
    }

    _update(fixedDt) {
      this.ambience.update(fixedDt);
      if (
        this.state === 'menu' ||
        this.state === 'paused' ||
        this.state === 'complete' ||
        this.state === 'failed'
      ) {
        return;
      }
      this._startTimerIfNeeded();
      this.catoptric.update(fixedDt);

      if (this.state === 'playing') {
        this.timeRemaining = Math.max(0, this.timeRemaining - fixedDt);
        if (this.currentLevel === 2 && this.catoptric.player.health <= 0) {
          this.state = 'failed';
          this.catoptric.finish();
          this.catoptric.playFeedback('defeat');
          this._showGameOver();
        } else if (
          this.catoptric.activatedCount === this.catoptric.receivers.length &&
          this.catoptric.lastTrace &&
          this.catoptric.lastTrace.reflectorHits.every(Boolean)
        ) {
          this.state = 'complete';
          this.catoptric.finish();
          this.catoptric.playFeedback('victory');
          this._showVictory();
        } else if (this.timeRemaining <= 0) {
          this.state = 'failed';
          this.catoptric.finish();
          this.catoptric.playFeedback('defeat');
          this._showGameOver();
        }
      }

      this._hudRefreshTimer += fixedDt;
      if (this._hudRefreshTimer >= 0.1) {
        this._hudRefreshTimer = 0;
        this._syncHud();
      }
    }

    _render(alpha) {
      const ctx = this.viewport.ctx;

      // Blit pre-rendered full-bleed pond + imperial terrace architecture
      this.backdrop.draw(ctx, this.viewport);

      // Render animated garden ambience inside logical 1280x720 world coordinates
      this.viewport.applyWorldTransform(ctx);
      if (this.currentLevel === 2) {
        this.levelTwoEnvironment.render(ctx);
      }
      this.ambience.render(ctx, alpha);
      this.catoptric.render(ctx);
    }

    _handleMetrics({ fps, paused }) {
      const fpsEl = this.elements.fpsReadoutEl;
      if (fpsEl) {
        fpsEl.textContent = paused ? 'Paused' : `${fps} FPS`;
      }
    }

    _syncLoopUi(paused) {
      const { toggleLoopBtn, loopBtnLabelEl, fpsReadoutEl } = this.elements;
      if (toggleLoopBtn) {
        toggleLoopBtn.setAttribute('aria-pressed', String(paused));
      }
      if (loopBtnLabelEl) {
        loopBtnLabelEl.textContent = paused ? 'Resume' : 'Pause';
      }
      if (fpsReadoutEl && paused) {
        fpsReadoutEl.textContent = 'Paused';
      }
    }

    _startTimerIfNeeded() {
      if (
        this.state === 'ready' &&
        (this.catoptric.shutterOpen || this.currentLevel === 2 && this.catoptric.hasPlayerMoved)
      ) {
        this.state = 'playing';
      }
    }

    _syncHud() {
      const hud = this.elements.gameplayHud;
      if (!hud) {
        return;
      }

      const setText = (element, text) => {
        if (element && element.textContent !== text) {
          element.textContent = text;
        }
      };
      const activatedCount = this.catoptric.activatedCount;
      const receiverCount = this.catoptric.receivers.length;
      const activeReceiver = this.catoptric.receivers.find(receiver => !receiver.activated && receiver.charge > 0);
      const partialProgress = activeReceiver ? activeReceiver.charge : 0;
      const totalProgress = ((activatedCount + partialProgress) / receiverCount) * 100;

      setText(hud.levelEl, this.catoptric.levelConfig.TITLE);
      setText(
        hud.subtitleEl,
        this.currentLevel === 1 ? 'Level I · Two-Node Tutorial' : 'Level II · Shattered Meridian'
      );
      setText(
        hud.captionEl,
        this.currentLevel === 1 ? 'Level I · Jade Catoptric' : 'Level II · Shattered Meridian'
      );
      setText(hud.playerStatusEl, this._getPlayerStatus());
      setText(hud.objectiveEl, this._getObjectiveCopy());
      setText(hud.receiverCountEl, `${activatedCount} / ${receiverCount}`);
      setText(hud.timerEl, this._formatTime(this.timeRemaining));
      if (hud.timerEl) {
        hud.timerEl.dateTime = `PT${Math.ceil(this.timeRemaining)}S`;
        hud.timerEl.parentElement.classList.toggle(
          'is-low',
          this.state === 'playing' && this.timeRemaining <= 30
        );
      }
      setText(hud.energyValueEl, `${Math.ceil(this.catoptric.energy)}%`);
      this._setMeter(hud.energyMeterEl, hud.energyFillEl, this.catoptric.energy, 100);
      if (hud.energyMeterEl) {
        hud.energyMeterEl.classList.toggle('is-low', this.catoptric.energy < 25);
      }
      this._setMeter(hud.objectiveMeterEl, hud.objectiveFillEl, totalProgress, 100);
      if (hud.objectiveMeterEl) {
        hud.objectiveMeterEl.setAttribute(
          'aria-valuetext',
          `${activatedCount} of ${receiverCount} receivers activated`
        );
      }

      for (let i = 0; i < hud.stabilityMeters.length; i++) {
        const row = hud.stabilityMeters[i].meter && hud.stabilityMeters[i].meter.parentElement;
        const reflector = this.catoptric.reflectors[i];
        if (row) {
          row.hidden = !reflector;
        }
        if (!reflector) {
          continue;
        }
        const stability = reflector.stability;
        this._setMeter(hud.stabilityMeters[i].meter, hud.stabilityMeters[i].fill, stability, 100);
        setText(hud.stabilityMeters[i].value, `${Math.round(stability)}%`);
      }

      if (this.elements.toggleBeamBtn) {
        const beamLabel = this.catoptric.shutterOpen ? 'Close beam' : 'Open beam';
        setText(hud.beamLabelEl, beamLabel);
        this.elements.toggleBeamBtn.setAttribute('aria-pressed', String(this.catoptric.shutterOpen));
        this.elements.toggleBeamBtn.disabled =
          this.catoptric.finished || (!this.catoptric.shutterOpen && this.catoptric.energy <= 0);
      }
      if (this.elements.restartBtn) {
        this.elements.restartBtn.disabled = false;
      }
      this._syncSoundUi();
    }

    _syncSoundUi() {
      const button = this.elements.toggleSoundBtn;
      if (!button) {
        return;
      }
      const muted = this.catoptric.soundMuted;
      button.textContent = muted ? 'Sound: Off' : 'Sound: On';
      button.setAttribute('aria-pressed', String(muted));
    }

    _showMainMenu() {
      this._setOverlayVisible(this.elements.mainMenuOverlayEl, true);
      if (this.elements.startGameBtn) {
        this.elements.startGameBtn.focus();
      }
    }

    _hideMainMenu() {
      this._setOverlayVisible(this.elements.mainMenuOverlayEl, false);
    }

    _showPause() {
      this._setOverlayVisible(this.elements.pauseOverlayEl, true);
      if (this.elements.resumeGameBtn) {
        this.elements.resumeGameBtn.focus();
      }
    }

    _hidePause() {
      this._setOverlayVisible(this.elements.pauseOverlayEl, false);
    }

    _showGameOver() {
      this._setOverlayVisible(this.elements.gameoverOverlayEl, true);
      if (this.elements.gameoverMessageEl) {
        this.elements.gameoverMessageEl.textContent =
          this.currentLevel === 2 && this.catoptric.player.health <= 0
            ? 'The trailing shadow or a collapsing weight caught you. Restart and try another route.'
            : 'Time ran out before every receiver could be activated. Restart and try a more efficient route.';
      }
      if (this.elements.gameoverRestartBtn) {
        this.elements.gameoverRestartBtn.focus();
      }
    }

    _hideGameOver() {
      this._setOverlayVisible(this.elements.gameoverOverlayEl, false);
    }

    _setOverlayVisible(overlay, visible) {
      if (!overlay) {
        return;
      }
      overlay.hidden = !visible;
      overlay.setAttribute('aria-hidden', String(!visible));
      if (visible) {
        global.requestAnimationFrame(() => overlay.classList.add('is-visible'));
      } else {
        overlay.classList.remove('is-visible');
      }
    }

    _showVictory() {
      const overlay = this.elements.victoryOverlayEl;
      if (!overlay) {
        return;
      }

      overlay.hidden = false;
      overlay.setAttribute('aria-hidden', 'false');
      global.requestAnimationFrame(() => overlay.classList.add('is-visible'));
      if (this.elements.victoryEyebrowEl) {
        this.elements.victoryEyebrowEl.textContent =
          this.currentLevel === 1 ? 'LEVEL I · RESTORED' : 'LEVEL II · RESTORED';
      }
      if (this.elements.victoryTitleEl) {
        this.elements.victoryTitleEl.textContent =
          this.currentLevel === 1 ? 'The Jade Tablet Shines' : 'The Meridian Rebalanced';
      }
      if (this.elements.victoryMessageEl) {
        this.elements.victoryMessageEl.textContent = this.currentLevel === 1
          ? 'All three receivers are active. Sunlight has returned to the terrace.'
          : 'All four receivers are active. The shattered meridian is whole again.';
      }
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.textContent =
          this.currentLevel === 1 ? 'Continue to Level 2' : 'Continue';
        this.elements.continueLevelBtn.hidden = false;
      }
      if (this.elements.replayLevelBtn) {
        this.elements.replayLevelBtn.hidden = true;
      }
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.focus();
      }
    }

    _hideVictory() {
      const overlay = this.elements.victoryOverlayEl;
      if (!overlay) {
        return;
      }

      overlay.classList.remove('is-visible');
      overlay.classList.remove('is-level-preview');
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.hidden = false;
      }
      if (this.elements.replayLevelBtn) {
        this.elements.replayLevelBtn.hidden = true;
      }
      if (this.elements.victoryEyebrowEl) {
        this.elements.victoryEyebrowEl.textContent = 'LEVEL I · RESTORED';
      }
      if (this.elements.victoryTitleEl) {
        this.elements.victoryTitleEl.textContent = 'The Jade Tablet Shines';
      }
      if (this.elements.victoryMessageEl) {
        this.elements.victoryMessageEl.textContent =
          'All three receivers are active. Sunlight has returned to the terrace.';
      }
    }

    continueToLevelTwo() {
      if (this.state !== 'complete') {
        return;
      }

      if (this.currentLevel === 1) {
        this.currentLevel = 2;
        this.catoptric.setLevel(2);
        this.state = 'ready';
        this.timeRemaining = this.catoptric.levelConfig.GAMEPLAY.TIMER_SECONDS;
        this._hideVictory();
        this._syncLevelAccessibility();
        this._syncHud();
        return;
      }

      if (this.elements.victoryEyebrowEl) {
        this.elements.victoryEyebrowEl.textContent = 'BOTH TRIALS · RESTORED';
      }
      if (this.elements.victoryTitleEl) {
        this.elements.victoryTitleEl.textContent = 'The Meridian Rebalanced';
      }
      if (this.elements.victoryMessageEl) {
        this.elements.victoryMessageEl.textContent =
          'Both terrace gardens shine again. You have mastered the jade catoptric.';
      }
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.hidden = true;
      }
      if (this.elements.replayLevelBtn) {
        this.elements.replayLevelBtn.hidden = false;
        this.elements.replayLevelBtn.focus();
      }
    }

    _getPlayerStatus() {
      if (this.state === 'complete') {
        return 'Trial complete';
      }
      if (this.state === 'failed') {
        if (this.currentLevel === 2 && this.catoptric.player.health <= 0) {
          return 'Shadow or stone impact';
        }
        return 'Time expired';
      }
      if (this.loop.isPaused) {
        return 'Paused';
      }
      const trace = this.catoptric.lastTrace;
      if (this.currentLevel === 2) {
        const health = this.catoptric.player.health;
        const maxHealth = this.catoptric.levelConfig.HAZARD
          ? this.catoptric.levelConfig.HAZARD.PLAYER_HEALTH
          : 3;
        const healthText = `Health ${health}/${maxHealth}`;
        if (this.catoptric._damageFlash > 0) {
          return `Shadow strike · ${healthText}`;
        }
        if (this.catoptric.resourceFeedbackTime > 0) {
          return this.catoptric.resourceFeedback;
        }
        const unstableWeight = this.catoptric.counterweights.find(
          counterweight => !counterweight.broken &&
            counterweight.stress / counterweight.COLLAPSE_SECONDS >= 0.62
        );
        if (unstableWeight) {
          return `Move away · ${unstableWeight.label} cracking · ${healthText}`;
        }
        if (!this.catoptric.shutterOpen) {
          if (
            trace &&
            trace.reflectorHits.every(Boolean) &&
            trace.receiverHit
          ) {
            return `${healthText} · previewing ${this.catoptric.receivers[trace.receiverHit.index].label}`;
          }
          return `${healthText} · align four relays`;
        }
        if (trace && trace.receiverHit) {
          const receiver = this.catoptric.receivers[trace.receiverHit.index];
          return receiver.activated
            ? `${healthText} · ${receiver.label} active`
            : `${healthText} · focus the ${receiver.label}`;
        }
        const nextRelay = trace ? trace.reflectorHits.indexOf(false) : 0;
        return nextRelay >= 0
          ? `${healthText} · align Relay ${nextRelay + 1} (select ${nextRelay + 1})`
          : `${healthText} · aim for a solar receiver`;
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 0) {
        return 'Step 1 of 4 · move to the marker';
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 1) {
        return trace && trace.reflectorHits[1]
          ? 'Step 2 of 4 · center the relay'
          : 'Step 2 of 4 · tilt Node I';
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 2) {
        return trace && trace.receiverHit && trace.receiverHit.index === 0
          ? 'Step 3 of 4 · focus the heart'
          : 'Step 3 of 4 · aim Node II';
      }
      if (!this.catoptric.shutterOpen) {
        return this.catoptric.energy < 100
          ? 'Preview rays · energy recharging'
          : 'Preview rays · energy saved';
      }

      if (trace && trace.receiverHit) {
        const receiver = this.catoptric.receivers[trace.receiverHit.index];
        if (receiver.activated) {
          return `${receiver.label} active · aim for another`;
        }
        return trace.receiverHit.focus >= 0.65
          ? `Charging ${receiver.label}`
          : `Center beam on ${receiver.label}`;
      }
      return 'Aim the beam at a receiver';
    }

    _getObjectiveCopy() {
      if (this.state === 'complete') {
        return 'All solar receivers are active. The jade tablet is restored.';
      }
      if (this.state === 'failed') {
        if (this.currentLevel === 2 && this.catoptric.player.health <= 0) {
          return 'The delayed shadow or a collapsing stone caught you. Restart the trial and choose a safer route.';
        }
        return 'Time expired. Restart the trial and try a new route.';
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 0) {
        return 'STEP 1 OF 4 · Move with W A S D or click the glowing marker. The terrace edges limit your path.';
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 1) {
        return 'STEP 2 OF 4 · Sunlight travels from the sun to Node I, then Node II. Select Node I with 1 and use the arrows, or drag Node I itself.';
      }
      if (this.currentLevel === 1 && this.catoptric.tutorialStep === 2) {
        return 'STEP 3 OF 4 · Follow the gold arrows. Select Node II with 2 or drag it; aim at the glowing heart, then open the shutter with Space to charge it.';
      }
      if (
        this.currentLevel === 1 &&
        this.catoptric.tutorialStep === 3 &&
        this.catoptric.activatedCount === 1
      ) {
        return 'STEP 4 OF 4 · Heart receiver active! Close the shutter to save energy, then aim for the West and East receivers.';
      }

      const remaining = this.catoptric.receivers
        .filter(receiver => !receiver.activated)
        .map(receiver => receiver.label.replace(' receiver', ''));
      const targetLabel = remaining.length === 1
        ? `${remaining[0]} receiver`
        : `${remaining.slice(0, -1).join(', ')} and ${remaining[remaining.length - 1]} receivers`;
      return this.currentLevel === 2
        ? `Guide sunlight through all four relays, then focus the ${targetLabel}. Close the shutter at jade springs to recover energy; avoid the delayed shadow and cracking stones.`
        : `Two-node relay established · focus the ${targetLabel}.`;
    }

    _setMeter(meter, fill, value, max) {
      const bounded = Math.max(0, Math.min(max, value));
      if (meter) {
        meter.setAttribute('aria-valuenow', String(Math.round(bounded)));
      }
      if (fill) {
        fill.style.width = `${(bounded / max) * 100}%`;
      }
    }

    _formatTime(seconds) {
      const remaining = Math.max(0, Math.ceil(seconds));
      const minutes = Math.floor(remaining / 60);
      const secs = remaining % 60;
      return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    _bindControls() {
      if (this.elements.toggleLoopBtn) {
        this.elements.toggleLoopBtn.addEventListener('click', this._boundTogglePause);
      }
      if (this.elements.toggleBeamBtn) {
        this.elements.toggleBeamBtn.addEventListener('click', this._boundToggleBeam);
      }
      if (this.elements.toggleSoundBtn) {
        this.elements.toggleSoundBtn.addEventListener('click', this._boundToggleSound);
      }
      if (this.elements.restartBtn) {
        this.elements.restartBtn.addEventListener('click', this._boundRestart);
      }
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.addEventListener('click', this._boundContinueLevel);
      }
      if (this.elements.replayLevelBtn) {
        this.elements.replayLevelBtn.addEventListener('click', this._boundReplayLevel);
      }
      if (this.elements.startGameBtn) {
        this.elements.startGameBtn.addEventListener('click', this._boundStartGame);
      }
      if (this.elements.resumeGameBtn) {
        this.elements.resumeGameBtn.addEventListener('click', this._boundResumeGame);
      }
      if (this.elements.pauseRestartBtn) {
        this.elements.pauseRestartBtn.addEventListener('click', this._boundRestart);
      }
      if (this.elements.gameoverRestartBtn) {
        this.elements.gameoverRestartBtn.addEventListener('click', this._boundRestart);
      }
      if (this.elements.pauseMenuBtn) {
        this.elements.pauseMenuBtn.addEventListener('click', this._boundReturnToMenu);
      }
      if (this.elements.gameoverMenuBtn) {
        this.elements.gameoverMenuBtn.addEventListener('click', this._boundReturnToMenu);
      }
      window.addEventListener('keydown', this._boundKeyDown);
      window.addEventListener('keyup', this._boundKeyUp);
    }

    _unbindControls() {
      if (this.elements.toggleLoopBtn) {
        this.elements.toggleLoopBtn.removeEventListener('click', this._boundTogglePause);
      }
      if (this.elements.toggleBeamBtn) {
        this.elements.toggleBeamBtn.removeEventListener('click', this._boundToggleBeam);
      }
      if (this.elements.toggleSoundBtn) {
        this.elements.toggleSoundBtn.removeEventListener('click', this._boundToggleSound);
      }
      if (this.elements.restartBtn) {
        this.elements.restartBtn.removeEventListener('click', this._boundRestart);
      }
      if (this.elements.continueLevelBtn) {
        this.elements.continueLevelBtn.removeEventListener('click', this._boundContinueLevel);
      }
      if (this.elements.replayLevelBtn) {
        this.elements.replayLevelBtn.removeEventListener('click', this._boundReplayLevel);
      }
      if (this.elements.startGameBtn) {
        this.elements.startGameBtn.removeEventListener('click', this._boundStartGame);
      }
      if (this.elements.resumeGameBtn) {
        this.elements.resumeGameBtn.removeEventListener('click', this._boundResumeGame);
      }
      if (this.elements.pauseRestartBtn) {
        this.elements.pauseRestartBtn.removeEventListener('click', this._boundRestart);
      }
      if (this.elements.gameoverRestartBtn) {
        this.elements.gameoverRestartBtn.removeEventListener('click', this._boundRestart);
      }
      if (this.elements.pauseMenuBtn) {
        this.elements.pauseMenuBtn.removeEventListener('click', this._boundReturnToMenu);
      }
      if (this.elements.gameoverMenuBtn) {
        this.elements.gameoverMenuBtn.removeEventListener('click', this._boundReturnToMenu);
      }
      window.removeEventListener('keydown', this._boundKeyDown);
      window.removeEventListener('keyup', this._boundKeyUp);
    }

    _handleKeyDown(event) {
      if (event.repeat) {
        return;
      }
      if (this.state === 'menu') {
        if (event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          this.startGame();
        }
        return;
      }
      if (this.state === 'paused') {
        if (event.code === 'Tab') {
          this._trapFocus(event, [
            this.elements.resumeGameBtn,
            this.elements.pauseRestartBtn,
            this.elements.pauseMenuBtn
          ]);
        } else if (event.code === 'KeyP' || event.code === 'Escape') {
          event.preventDefault();
          this.resume();
        } else if (event.code === 'KeyR') {
          event.preventDefault();
          this.restart();
        }
        return;
      }
      if (this.state === 'failed') {
        if (event.code === 'Tab') {
          this._trapFocus(event, [
            this.elements.gameoverRestartBtn,
            this.elements.gameoverMenuBtn
          ]);
        } else if (event.code === 'KeyR') {
          event.preventDefault();
          this.restart();
        } else if (event.code === 'Escape') {
          event.preventDefault();
          this.returnToMainMenu();
        }
        return;
      }
      if (this.state === 'complete' && event.code === 'Tab') {
        this._trapFocus(event, [this.elements.continueLevelBtn, this.elements.replayLevelBtn]);
        return;
      }
      if (this.state === 'complete' && event.code !== 'KeyR') {
        return;
      }
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }
      if (tag === 'BUTTON' && event.code === 'Space') {
        return;
      }
      if (this.catoptric.handleKeyDown(event)) {
        event.preventDefault();
        this._startTimerIfNeeded();
        this._syncHud();
        return;
      }
      if (event.code === 'KeyR') {
        event.preventDefault();
        this.restart();
        return;
      }
      if (event.code === 'KeyP' || event.code === 'Escape') {
        event.preventDefault();
        this.togglePause();
      }
    }

    _trapFocus(event, buttons) {
      const actions = buttons.filter(button => button && !button.hidden && !button.disabled);
      if (!actions.length) {
        return;
      }
      const currentIndex = actions.indexOf(document.activeElement);
      const nextIndex = event.shiftKey
        ? (currentIndex <= 0 ? actions.length - 1 : currentIndex - 1)
        : (currentIndex < 0 || currentIndex === actions.length - 1 ? 0 : currentIndex + 1);
      event.preventDefault();
      actions[nextIndex].focus();
    }

    _handleKeyUp(event) {
      if (this.catoptric.handleKeyUp(event)) {
        event.preventDefault();
      }
    }
  }

  JadeCatoptric.Game = Game;
})(window);
