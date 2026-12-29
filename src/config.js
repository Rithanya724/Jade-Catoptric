(function (global) {
  'use strict';

  const JadeCatoptric = (global.JadeCatoptric = global.JadeCatoptric || {});

  /**
   * Central configuration for Jade Catoptric (Phases 4–9 — Solar Trial).
   * Logical coordinates use a 1280x720 world framed cleanly inside any viewport.
   */
  JadeCatoptric.CONFIG = Object.freeze({
    WORLD: Object.freeze({
      WIDTH: 1280,
      HEIGHT: 720,
      HORIZON_Y: 166
    }),

    SUN: Object.freeze({
      X: 472,
      Y: 68,
      CORE_RADIUS: 21,
      GLOW_RADIUS: 250
    }),

    TERRACE: Object.freeze({
      X: 292,
      Y: 222,
      WIDTH: 696,
      HEIGHT: 406,
      COLS: 12,
      ROWS: 7,
      TILE_SIZE: 58,
      CORNER_RADIUS: 10,
      PLINTH_DEPTH: 16,
      BALUSTRADE_OFFSET: 18
    }),

    SIDE_PLATFORMS: Object.freeze({
      LEFT: Object.freeze({ x: 84, y: 369, width: 132, height: 112 }),
      RIGHT: Object.freeze({ x: 1064, y: 369, width: 132, height: 112 })
    }),

    PLAYER: Object.freeze({
      SPAWN_X: 640,
      SPAWN_Y: 515,
      RADIUS: 11,
      MOVE_SPEED: 185,
      ACCEL: 15,
      DECEL: 17
    }),

    GAMEPLAY: Object.freeze({
      TIMER_SECONDS: 180,
      ENERGY_CAPACITY: 100,
      ENERGY_DRAIN_PER_SECOND: 14,
      ENERGY_WASTE_PER_SECOND: 18,
      ENERGY_RECOVERY_PER_SECOND: 18,
      STABILITY_RECOVERY_PER_SECOND: 12,
      RECEIVER_CHARGE_SECONDS: 1.4,
      STARTING_TILTS: Object.freeze([0.12, -0.12]),
      RECEIVERS: Object.freeze([
        Object.freeze({ id: 'heart', label: 'Heart receiver', x: 640, y: 425, radius: 18 }),
        Object.freeze({ id: 'west', label: 'West receiver', x: 400, y: 500, radius: 18 }),
        Object.freeze({ id: 'east', label: 'East receiver', x: 820, y: 560, radius: 18 })
      ])
    }),

    LEVELS: Object.freeze({
      LEVEL_2: Object.freeze({
        TITLE: 'Level II · Shattered Meridian',
        TERRACE: Object.freeze({ x: 292, y: 222, width: 696, height: 406 }),
        PLAYER_SPAWN: Object.freeze({ x: 330, y: 580 }),
        STARTING_TILTS: Object.freeze([0.08, -0.08, 0.08, -0.08]),
        GAMEPLAY: Object.freeze({
          TIMER_SECONDS: 240,
          ENERGY_CAPACITY: 100,
          ENERGY_DRAIN_PER_SECOND: 18,
          ENERGY_WASTE_PER_SECOND: 24,
          ENERGY_RECOVERY_PER_SECOND: 10,
          STABILITY_RECOVERY_PER_SECOND: 8,
          RECEIVER_CHARGE_SECONDS: 1.8
        }),
        HAZARD: Object.freeze({
          SHADOW_DELAY_SECONDS: 3,
          SHADOW_RADIUS: 13,
          PLAYER_HEALTH: 3,
          HIT_COOLDOWN_SECONDS: 1.25
        }),
        ENERGY_WELLS: Object.freeze([
          Object.freeze({ id: 'west-spring', label: 'West jade spring', x: 360, y: 530, radius: 32, ENERGY: 24, COOLDOWN_SECONDS: 18 }),
          Object.freeze({ id: 'east-spring', label: 'East jade spring', x: 952, y: 562, radius: 32, ENERGY: 24, COOLDOWN_SECONDS: 18 })
        ]),
        REFLECTORS: Object.freeze([
          Object.freeze({ id: 'relay-1', label: 'Relay I', x: 405, y: 315 }),
          Object.freeze({ id: 'relay-2', label: 'Relay II', x: 600, y: 285 }),
          Object.freeze({ id: 'relay-3', label: 'Relay III', x: 830, y: 320 }),
          Object.freeze({ id: 'relay-4', label: 'Relay IV', x: 860, y: 520 })
        ]),
        RECEIVERS: Object.freeze([
          Object.freeze({ id: 'west', label: 'West receiver', x: 365, y: 440, radius: 16 }),
          Object.freeze({ id: 'heart', label: 'Heart receiver', x: 615, y: 565, radius: 16 }),
          Object.freeze({ id: 'east', label: 'East receiver', x: 930, y: 450, radius: 16 }),
          Object.freeze({ id: 'gate', label: 'Gate receiver', x: 485, y: 575, radius: 16 })
        ]),
        STONE_STRUCTURES: Object.freeze([
          Object.freeze({ id: 'north-pillar', x: 525, y: 245, width: 40, height: 92 }),
          Object.freeze({ id: 'sunken-wall', x: 690, y: 260, width: 44, height: 134 }),
          Object.freeze({ id: 'jade-plinth', x: 492, y: 408, width: 102, height: 74 }),
          Object.freeze({ id: 'east-wall', x: 736, y: 452, width: 120, height: 38 }),
          Object.freeze({ id: 'south-pillar', x: 625, y: 530, width: 44, height: 88 }),
          Object.freeze({ id: 'west-pillar', x: 330, y: 358, width: 36, height: 86 }),
          Object.freeze({ id: 'east-pillar', x: 920, y: 335, width: 42, height: 74 })
        ]),
        COUNTERWEIGHTS: Object.freeze([
          Object.freeze({
            id: 'west-counterweight', label: 'West counterweight', x: 450, y: 478, width: 34, height: 30,
            TRIGGER_RADIUS: 76, DANGER_RADIUS: 40, COLLAPSE_SECONDS: 8
          }),
          Object.freeze({
            id: 'north-counterweight', label: 'North counterweight', x: 760, y: 360, width: 34, height: 30,
            TRIGGER_RADIUS: 76, DANGER_RADIUS: 40, COLLAPSE_SECONDS: 8
          }),
          Object.freeze({
            id: 'east-counterweight', label: 'East counterweight', x: 882, y: 500, width: 34, height: 30,
            TRIGGER_RADIUS: 76, DANGER_RADIUS: 40, COLLAPSE_SECONDS: 8
          })
        ]),
        PATHS: Object.freeze([
          Object.freeze({ x: 307, y: 556, width: 180, height: 52 }),
          Object.freeze({ x: 441, y: 465, width: 52, height: 112 }),
          Object.freeze({ x: 428, y: 453, width: 220, height: 52 }),
          Object.freeze({ x: 594, y: 354, width: 52, height: 121 }),
          Object.freeze({ x: 638, y: 333, width: 213, height: 52 }),
          Object.freeze({ x: 800, y: 365, width: 52, height: 137 }),
          Object.freeze({ x: 801, y: 475, width: 170, height: 52 }),
          Object.freeze({ x: 918, y: 386, width: 42, height: 116 }),
          Object.freeze({ x: 657, y: 535, width: 195, height: 48 })
        ])
      })
    }),

    LOOP: Object.freeze({
      FIXED_STEP: 1 / 60,
      MAX_FRAME_DELTA: 0.05,
      MAX_SUB_STEPS: 4,
      MAX_DPR: 2.5,
      METRICS_INTERVAL_MS: 250
    }),

    AMBIENCE: Object.freeze({
      PETAL_COUNT: 26,
      MOTE_COUNT: 34,
      INITIAL_RIPPLES: 5,
      RIPPLE_SPAWN_INTERVAL: 1.75
    }),

    THEME: Object.freeze({
      // Golden sunlight & misty Shan-Shui sky
      SKY_ZENITH: '#162b2f',
      SKY_MID: '#2b4a48',
      SKY_WARM: '#8e744e',
      SKY_HORIZON: '#e6ba74',
      SUN_CORE: '#fff6d6',
      SUN_INNER: '#ffd782',
      SUN_HALO: 'rgba(255, 206, 114, 0.42)',
      MIST_BAND: 'rgba(246, 224, 178, 0.22)',

      // Layered mountain silhouettes
      MTN_FAR: '#4a6462',
      MTN_MID: '#2f4b46',
      MTN_NEAR: '#1f3730',
      MTN_RIM_GOLD: 'rgba(247, 209, 134, 0.36)',

      // Tranquil pond & water reflections
      OUTER_DEEP: '#0c1815',
      POND_DARK: '#10231e',
      POND_MID: '#17342c',
      POND_LIGHT: '#234a3f',
      POND_SUN_REFLECT: 'rgba(245, 198, 112, 0.16)',
      POND_SHIMMER: 'rgba(164, 218, 196, 0.1)',

      // Ornamental pond & shore flora
      LOTUS_LEAF: '#234d40',
      LOTUS_LEAF_EDGE: '#386f5d',
      LOTUS_VEIN: 'rgba(155, 216, 191, 0.18)',
      PINE_DARK: '#162f26',
      PINE_MID: '#23493b',
      PINE_SUNLIT: '#3d6d56',
      BARK_DARK: '#31231c',
      BARK_LIGHT: '#543d31',
      ROCK_DARK: '#2f3d39',
      ROCK_LIGHT: '#566963',

      // Ancient Chinese stone platforms & marble balustrades
      PLINTH_SIDE: '#6f7366',
      PLINTH_SHADOW: 'rgba(5, 12, 9, 0.5)',
      MARBLE_LIGHT: '#e7e1d1',
      MARBLE_MID: '#cec7b4',
      MARBLE_DARK: '#9e9b8a',
      MARBLE_SEAM: 'rgba(62, 68, 58, 0.36)',

      // Courtyard stone flagstones
      STONE_BASE: '#233731',
      STONE_ALT: '#283f38',
      STONE_GROUT: '#14221d',
      STONE_HIGHLIGHT: 'rgba(235, 215, 166, 0.11)',
      MOSS_TINT: 'rgba(84, 138, 102, 0.25)',

      // Imperial architecture (glaze roof tiles & vermilion timber)
      ROOF_DARK: '#1d2b2b',
      ROOF_TILE: '#293f3d',
      ROOF_RIDGE: '#d9b164',
      TIMBER_VERMILION: '#7f2c24',
      TIMBER_SHADOW: '#4f1b16',
      SCREEN_LATTICE: '#d9c59c',

      // Jade ornaments & bronze-gold accents
      JADE_DEEP: '#214c40',
      JADE_MID: '#428771',
      JADE_LIGHT: '#74bda3',
      JADE_GLOW: '#a9e9cf',

      GOLD_DARK: '#8b682e',
      GOLD_MID: '#cfa861',
      GOLD_LIGHT: '#f4dfa9',

      LANTERN_CORE: '#ffe9b8',
      LANTERN_AMBER: '#f3a847',
      SILK_LANTERN: '#d95338',
      BAMBOO_DARK: '#10221c',
      BAMBOO_MID: '#1d3b30',
      PETAL_LIGHT: '#f6e6dc',
      PETAL_BLUSH: '#eabcb0'
    })
  });
})(window);
