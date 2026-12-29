# Jade Catoptric

Phase 4 core catoptric mechanic for **Jade Catoptric**, set in an ancient Chinese imperial terrace garden bathed in golden sunlight. Two linked, tiltable jade reflectors redirect a live sunbeam toward the central jade disc, alongside the layered Shan-Shui mountains, traditional pavilions, stone platforms, jade monuments, and ornamental flora.

## Project Structure

```text
jade catoptric/
├── index.html                    # Single-screen semantic HTML shell & script loader
├── styles/
│   └── main.css                  # Full-viewport responsive layout & imperial HUD styles
└── src/
    ├── config.js                 # World geometry, sun/terrace/platform layout, loop settings & palette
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
    │   └── catoptricSystem.js    # Linked reflector beams, mouse dragging & keyboard tilt controls
    ├── game.js                   # Game coordinator connecting Viewport, scene layers & GameLoop
    └── main.js                   # DOM entry point
```

## Running Locally

Open `index.html` directly in a browser, or serve the folder over HTTP:

```bash
python -m http.server 8000
```

Drag either reflector around its center to tilt it. Press **1** or **2** to select a reflector, then use the **arrow keys** to adjust its angle. Press **P** or click **Pause** in the top-right pill to toggle the `requestAnimationFrame` simulation loop.
