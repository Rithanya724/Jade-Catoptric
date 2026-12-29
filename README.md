# Jade Catoptric

Phases 4–8 of **Jade Catoptric**: a timed solar trial set in an ancient Chinese imperial terrace garden. Aim two linked, tiltable jade reflectors to direct physically traced sunbeams onto three solar receivers. Manage sunlight energy and reflector stability while the HUD tracks the timer, energy, receiver progress, and player status.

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

Drag either reflector around its center to tilt it. Press **1** or **2** to select a reflector, then use the **arrow keys** to adjust its angle. Open and close the sunlight shutter with **Space** or its HUD button; closing it restores energy and reflector stability. Charge all three receivers before the timer expires. **P** pauses, and **R** or **Restart** begins a new trial.
