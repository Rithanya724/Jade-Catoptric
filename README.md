# Jade Catoptric

Phases 4–11 of **Jade Catoptric**: an introductory, timed two-node solar trial set in an ancient Chinese imperial terrace garden. Learn to move, align two parabolic reflectors, and concentrate their physically traced sunbeam onto three receivers. Manage sunlight energy and reflector stability while the HUD tracks the timer, energy, receiver progress, and player status. Level I has no shadow hazard or cracking-counterweight mechanic.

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
    │   ├── gardenAmbience.js     # Animated sunbeams, pond sparkles, ripples, lantern halos, petals & motes
    │   └── catoptricSystem.js    # Ray reflections, solar receivers, energy, stability & activation tones
    ├── game.js                   # Game coordinator, mission timer, controls & HUD
    └── main.js                   # DOM entry point
```

## Running Locally

Open `index.html` directly in a browser, or serve the folder over HTTP:

```bash
python -m http.server 8000
```

Follow the four-step tutorial: move with **W/A/S/D** or click/tap the terrace to reach the glowing marker, align Node I with Node II, then aim Node II at the highlighted heart receiver and open the shutter to activate it. Gold arrows show sunlight direction. Drag a reflector or select it with **1/2** and use the **arrow keys** to tilt. Close the sunlight shutter with **Space** or its HUD button to restore energy and stability. Activate all three receivers before time runs out. A golden victory animation marks completion; **Continue to Level 2** opens the Level II unlock preview (playable Level II is not included yet). **P** pauses; **R** or **Restart** resets the trial.
