// Frostline Hollow — every tuning number and colour in one place.
// The world is 2400x1440 and the camera follows the survivor; the viewport is a
// fixed 1280x720 logical area that the renderer scales to the window, so no rule
// below depends on the screen size.

export const WORLD = { width: 2400, height: 1440 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day: 90 s of daylight, then 60 s of night. */
export const DAY_LENGTH = 150;
export const DAYLIGHT_END = 90;

/** Survive until the dawn of this day to win the hollow. */
export const WIN_DAY = 4;

export const PLAYER = {
  radius: 16,
  speed: 215,
  attackRange: 78,
  attackArc: 1.15,
  attackCooldown: 0.45,
  gatherRange: 64,
  gatherTime: 0.55,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
};

export const DRAIN = {
  /** Hunger lost per second. */
  hunger: 0.42,
  /** Warmth lost per second in daylight. */
  warmthDay: 0.55,
  /** Warmth lost per second at night. */
  warmthNight: 1.25,
  /** Warmth lost per second while a blizzard rages. */
  warmthStorm: 3.1,
  /** Health lost per second while starving. */
  starving: 2,
  /** Health lost per second while frozen (warmth empty). */
  freezing: 3,
};

export const REGEN = {
  /** Warmth regained per second inside a campfire's glow. */
  campfire: 7,
  /** Warmth regained per second standing in an igloo's shelter. */
  igloo: 4,
  /** Warmth regained per second while carrying a lit torch. */
  torch: 0.6,
};

/** What each craft costs, and what it gives. Keys 1-4 craft them. */
export const CRAFT = {
  torch: { key: '1', wood: 2, stone: 0, berry: 0, hide: 0, label: 'Torch' },
  campfire: { key: '2', wood: 3, stone: 2, berry: 0, hide: 0, label: 'Campfire' },
  igloo: { key: '3', wood: 4, stone: 4, berry: 0, hide: 0, label: 'Igloo' },
  bandage: { key: '4', wood: 0, stone: 0, berry: 2, hide: 0, label: 'Bandage' },
  coat: { key: '5', wood: 0, stone: 0, berry: 0, hide: 2, label: 'Warm coat' },
};

export const EAT_BERRY_HUNGER = 22;
export const BANDAGE_HEAL = 35;

/** Wolves: how many may hunt at once, and how they scale with the day. */
export const WOLF = {
  radius: 15,
  speed: 148,
  speedPerDay: 9,
  health: 3,
  bite: 10,
  biteCooldown: 1.1,
  aggroRange: 460,
  /** Wolves keep this far from a lit torch unless cornered. */
  torchKeepAway: 130,
  /** Wolves never step inside an igloo's shelter ring. */
  iglooKeepOut: 132,
  hideDrop: 2,
};

export const SPAWN = {
  trees: 72,
  bushes: 34,
  rocks: 30,
  drifts: 90,
  /** A resource regrows this many seconds after it is taken. */
  regrowSeconds: 45,
};

export const PALETTE = {
  snowDay: '#dfe9f2',
  snowNight: '#8fa3bd',
  snowShadow: '#c3d2e4',
  pine: '#1e4d38',
  pineSnow: '#dcebf5',
  trunk: '#5a3d28',
  berry: '#c9333f',
  bush: '#2c5a41',
  rock: '#8d99a8',
  rockSnow: '#e8f0f8',
  playerCloak: '#7a4a2b',
  playerHood: '#5d3620',
  playerScarf: '#c9333f',
  wolf: '#6b7280',
  wolfDark: '#4b5563',
  fireCore: '#ffd166',
  fireMid: '#f4842b',
  fireEdge: '#d64541',
  hudPanel: 'rgba(16, 24, 38, 0.72)',
  hudText: '#eef3f8',
  hudMuted: '#9fb2c8',
  barHealth: '#e05252',
  barHunger: '#f2a541',
  barWarmth: '#4fc3f7',
  nightTint: 'rgba(10, 18, 48, 0.55)',
  stormTint: 'rgba(190, 205, 225, 0.25)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'frostline-hollow.best';
