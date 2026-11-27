// Gobble Run — tuning, palette and stage data in one place.
// Logical field 1280x720; the renderer scales it to the window.
// The turkey runs left-to-right through three stages; distance is the
// run's spine: 0-400 m Farmyard, 400-800 m Barn, 800-1200 m Kitchen.
// Reaching 1200 m is the Freedom Gate: the turkey escapes.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-run.best.v1';
export const LIVES = 3;
export const ESCAPE_DISTANCE = 1200; // metres to the Freedom Gate
export const METRES_PER_SECOND = 9; // distance gained per second at base speed

export const TURKEY = {
  x: 268,
  width: 74,
  height: 62,
  jumpVelocity: 1050,
  gravity: 2000,
  slideHeight: 34,
  dashSeconds: 0.45,
  dashCooldown: 2.2,
  dashSpeed: 1.9,
  invulnerable: 1.6,
};

export const FARMER = {
  startGap: 210, // pixels behind the turkey at the start of a run
  catchGap: 26, // gap at which the farmer grabs the turkey
  lungeOnHit: 58, // pixels the farmer gains when the turkey stumbles
  recoverOnCorn: 4, // pixels the farmer loses per corn eaten
  recoverOnDash: 26, // pixels the farmer loses per clean dash through a gap
  searchPause: 1.1, // seconds the farmer hesitates when the turkey hides
};

export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    sky: ['#f7b733', '#f98d4e', '#e86a5a'],
    sun: '#fff3b0',
    ground: '#7a5230',
    grass: '#5d8a3c',
    far: '#8a6b45',
    label: 'Stage 1 · Farmyard — fences and hay',
    hint: 'Jump the fences. Slide under the washing line.',
  },
  {
    name: 'THE BARN',
    from: 400,
    sky: ['#e8933f', '#c65a4e', '#7e3f5c'],
    sun: '#ffe9a8',
    ground: '#6b4426',
    grass: '#4f7031',
    far: '#5d4030',
    label: 'Stage 2 · The Barn — crates, pitchforks, the dog',
    hint: 'The farmer throws knives now. Dash through the gaps.',
  },
  {
    name: 'THE KITCHEN',
    from: 800,
    sky: ['#d95f43', '#8e3a5e', '#4a2b52'],
    sun: '#ffd27a',
    ground: '#54301e',
    grass: '#3f5c28',
    far: '#402a33',
    label: 'Stage 3 · The Kitchen — the oven is lit',
    hint: 'The oven door swings open. Do not stop. The gate is close.',
  },
];

export const SPAWN = {
  baseInterval: 1.3,
  minInterval: 0.85,
  cornInterval: 1.15,
  knifeInterval: 2.6,
  bushInterval: 7.5,
};

export const SCORE = { metre: 1, corn: 10, goldenCorn: 25, stageBonus: 150, dodge: 5 };

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#5f3a20',
  turkeyTail: ['#b4552d', '#d2691e', '#e8a33c', '#7a3b1e'],
  turkeyHead: '#e8eef7',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#c9a227',
  knifeBlade: '#d7dce4',
  knifeHandle: '#3a2a1a',
  ovenBody: '#3d3d46',
  ovenGlow: '#ff7a2a',
  corn: '#f2c94c',
  goldenCorn: '#ffd94d',
  text: '#fff7e8',
  panel: 'rgba(32, 18, 12, 0.88)',
  panelEdge: '#f2a93b',
  muted: '#ffd9a8',
  danger: '#ff5347',
  good: '#7ddb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
