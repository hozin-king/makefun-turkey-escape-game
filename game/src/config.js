// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Gobble Dash: a turkey auto-runs right through the farmyard, the barn and the kitchen while
// the farmer chases from behind. Jump the fences, hay bales, pumpkins and the oven; slide
// under the carving knives the farmer throws. Reach the forest gate at 1500 m and escape.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey's screen x: the world scrolls past it. */
export const TURKEY_X = 300;

export const TURKEY = {
  width: 64,
  height: 62,
  slideHeight: 34,
  jumpVelocity: 950,
  gravity: 2000,
  slideTime: 0.55,
  invulnerable: 1.6,
  stumbleTime: 0.7,
};

export const LIVES = 3;

/** Distance, in metres, the turkey must cover to reach the forest gate and escape. */
export const ESCAPE_DISTANCE = 1500;

/** Metres per pixel of world scrolled. */
export const METRES_PER_PX = 0.02;

/** The farmer starts this far (px) behind the turkey's heels; each hit closes the gap. */
export const FARMER = {
  startGap: 340,
  gapPerHit: 110,
  catchGap: 40,
  /** Gap recovered per clean second of running (the farmer tires). */
  recoverPerSecond: 14,
  maxGap: 380,
};

export const RUN = {
  baseSpeed: 320,
  speedPerStage: 55,
  maxSpeed: 560,
};

/** Obstacle kinds. */
export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_PUMPKIN = 2;
export const KIND_OVEN = 3;
export const KIND_KNIFE = 4;
export const KIND_CORN = 5;
export const KIND_FEATHER = 6;

export const OBSTACLE = {
  /** Seconds between spawns at stage 1, shrinking per stage. Kept well above the jump's
   *  airtime, so the turkey is back on the ground before the next obstacle arrives. */
  interval: 1.6,
  intervalPerStage: 0.13,
  minInterval: 1.1,
  intervalJitter: 0.45,
  /** A thrown knife flies at head height; slide under it. Everything else is jumped. */
  knifeSpeed: 620,
  knifeHeight: 26,
  pumpkinSpeed: 150,
  pumpkinRadius: 26,
};

export const PICKUP = {
  cornInterval: 1.9,
  cornJitter: 0.9,
  cornPoints: 10,
  featherEveryMetres: 420,
  featherPoints: 25,
  size: 26,
};

export const STAGES = [
  { name: 'Farmyard', from: 0, to: 500, sky: '#f6b26b', horizon: '#e08a3c' },
  { name: 'Barn', from: 500, to: 1000, sky: '#e08a3c', horizon: '#b45f2a' },
  { name: 'Kitchen', from: 1000, to: 1500, sky: '#c96f4a', horizon: '#8f4a2e' },
];

/** How many obstacles and pickups can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 48;

/** Autumn Thanksgiving palette: warm sky, russet ground, brown turkey, red wattle. */
export const PALETTE = {
  backdrop: '#2b1a12',
  skyTop: '#f2a65a',
  skyBottom: '#f7d08a',
  sun: '#fff3c4',
  cloud: '#fff8e7',
  hillFar: '#c98a4b',
  hillNear: '#a86a35',
  ground: '#7a4a26',
  groundTop: '#9c6a3a',
  grass: '#c98f3f',
  barn: '#a03d2d',
  barnRoof: '#7c2d20',
  fence: '#6e4520',
  hay: '#e8b64c',
  pumpkin: '#e07b24',
  oven: '#3d3d46',
  ovenDoor: '#17171c',
  fire: '#ff7b24',
  knife: '#dfe3ea',
  knifeHandle: '#5a3a1e',
  turkey: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#b4552d', '#d2691e', '#e8a33c', '#c98a2e'],
  head: '#e8e2d5',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#33507e',
  farmerHat: '#d9b23c',
  farmerSkin: '#e8b88a',
  corn: '#f2c94c',
  feather: '#f5d76e',
  panel: '#2b1a12',
  panelEdge: '#e8a33c',
  text: '#fff6e5',
  muted: '#e8c9a0',
  danger: '#ff5a3c',
  good: '#7bc96f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
