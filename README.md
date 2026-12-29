# Jade Catoptric

Phases 4–20 of **Jade Catoptric**: an introductory, timed two-node solar trial and a playable advanced imperial terrace with main menu, pause, level-completion, game-over, and restart flows. Level II adds narrow jade-inlaid paths, carved stone structures, four connected relay nodes, four receivers, a three-second delayed shadow hazard, cracking counterweights, limited jade-spring energy recovery, solid-object collision, procedural ambient music, and contextual sound/visual feedback while preserving Level I's palette and garden architecture.

## Project Structure

```text
jade catoptric/
├── index.html                    # Single-screen semantic HTML shell & script loader
├── styles/
│   └── main.css                  # Full-viewport responsive layout & imperial HUD styles
└── src/
    ├── config.js                 # World layout, solar receivers, resource settings, timer & palette
    ├── core/
    │   ├── viewport.js           # High-DPI responsive canvas sizing & world-to-screen transforms
    │   └── gameLoop.js           # Fixed-timestep requestAnimationFrame loop & pause/visibility handling
    ├── scene/
    │   ├── canvasHelpers.js      # Shared geometry paths, deterministic noise & Chinese roof helpers
    │   ├── mountainSky.js        # Full-bleed golden sky, solar orb, layered mountains & valley mist
    │   ├── architectureLayer.js  # Pavilions, moon-gate veranda, stone platforms, jade monuments & terrace
    │   ├── floraLayer.js         # Blossoming plum, scholar pine, Taihu rock, bamboo, reeds & pond lotuses
    │   ├── terraceBackdrop.js    # Offscreen DPR-cached compositor for all static environment layers
    │   ├── levelTwoEnvironment.js # Narrow paths, stone structures & gate motif
    │   ├── gardenAmbience.js     # Animated sunbeams, pond sparkles, ripples, lantern halos, petals & motes
    │   └── catoptricSystem.js    # Ray reflections, solar receivers, energy, stability & activation tones
    ├── game.js                   # Game coordinator, mission timer, controls & HUD
    └── main.js                   # DOM entry point
```

## Running Locally

From the project folder, start the included localhost server:

```bash
node server.js
```

Then open [http://localhost:8000](http://localhost:8000). The server uses Node.js 18 or newer and has no package dependencies. You can also use `npm start` where npm script execution is enabled. To use another port, run `set PORT=3000 && node server.js` on Windows Command Prompt or `$env:PORT=3000; node server.js` on PowerShell.

Sound and ambient music begin after the first player interaction and can be muted from the HUD.

Choose **Begin Level I** from the main menu. Follow the four-step tutorial: move with **W/A/S/D** or click/tap the terrace to reach the glowing marker, align Node I with Node II, then aim Node II at the highlighted heart receiver and open the shutter to activate it. Gold arrows show sunlight direction. Drag a reflector or select it with **1–4** and use the **arrow keys** to tilt. Close the sunlight shutter with **Space** or its HUD button to restore energy and stability. Activate all receivers before time runs out. Complete Level I to continue to the four-node Level II terrace. **P** pauses; **R** or **Restart** resets the current level. Pause and game-over screens also offer restart and return-to-menu actions.

Press **P** or **Escape** to pause or resume from the active trial.

Both levels were browser-tested through receiver activation and their completion dialogs, including Level II's four-reflector route, delayed shadow, counterweight collapse, energy recovery, and current-level restart. JavaScript files can be syntax-checked with `node --check`.

Difficulty tuning uses larger receivers, faster charging, a more forgiving aim threshold, longer timers, slower energy drain, and quicker stability recovery.
