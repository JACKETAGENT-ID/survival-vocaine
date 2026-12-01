// The hollow's rules and state, with no drawing and no browser in it: the
// survivor, the pines, berry bushes and rocks, the frost wolves, the campfires
// and igloos, the day-night clock and the blizzards, the meters and the
// inventory. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens or
// sound. Nothing here allocates after createWorld returns.

import {
  BANDAGE_HEAL, CRAFT, DAY_LENGTH, DAYLIGHT_END, DRAIN, EAT_BERRY_HUNGER,
  PLAYER, REGEN, SPAWN, WIN_DAY, WOLF, WORLD,
} from './config.js';

export const KIND_TREE = 0;
export const KIND_BUSH = 1;
export const KIND_ROCK = 2;

export const EVENT_PICKUP = 1;
export const EVENT_CHOP = 2;
export const EVENT_CRAFT = 4;
export const EVENT_HURT = 8;
export const EVENT_WOLF_DIE = 16;
export const EVENT_HOWL = 32;
export const EVENT_STORM = 64;
export const EVENT_DAWN = 128;
export const EVENT_EAT = 256;
export const EVENT_OVER = 512;
export const EVENT_WIN = 1024;

const MAX_WOLVES = 6;
const MAX_BUILT = 24;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function createWorld(random) {
  const player = {
    x: WORLD.width / 2, y: WORLD.height / 2, radius: PLAYER.radius,
    facing: 0, moving: false, attackTimer: 0, gatherTimer: 0,
    gatherTarget: null, swing: 0, hurtFlash: 0,
  };
  const meters = { health: PLAYER.maxHealth, hunger: PLAYER.maxHunger, warmth: PLAYER.maxWarmth };
  const pack = { wood: 0, stone: 0, berry: 0, hide: 0 };
  const gear = { torch: false, coat: false };

  const resources = [];
  const wolves = [];
  const built = [];
  const drifts = [];
  const flakes = [];
  for (let i = 0; i < MAX_WOLVES; i += 1) {
    wolves.push({ active: false, x: 0, y: 0, health: 0, biteTimer: 0, flee: 0, angle: 0 });
  }
  for (let i = 0; i < MAX_BUILT; i += 1) {
    built.push({ active: false, kind: '', x: 0, y: 0, flame: 0 });
  }
  for (let i = 0; i < 220; i += 1) {
    flakes.push({ x: random() * WORLD.width, y: random() * WORLD.height, size: 1 + random() * 2.4, speed: 24 + random() * 46, drift: random() * 20 - 10 });
  }

  const state = {
    player, meters, pack, gear, resources, wolves, built, drifts, flakes,
    clock: 8, day: 1, elapsed: 0, storm: false, stormTimer: 26,
    gathered: 0, crafted: 0, kills: 0, nightsSurvived: 0,
    over: false, won: false, toast: '', toastTimer: 0, shake: 0,
    camera: { x: 0, y: 0 },
  };

  function scatterResources() {
    resources.length = 0;
    drifts.length = 0;
    const kinds = [];
    for (let i = 0; i < SPAWN.trees; i += 1) kinds.push(KIND_TREE);
    for (let i = 0; i < SPAWN.bushes; i += 1) kinds.push(KIND_BUSH);
    for (let i = 0; i < SPAWN.rocks; i += 1) kinds.push(KIND_ROCK);
    for (const kind of kinds) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 20; tries += 1) {
        x = 90 + random() * (WORLD.width - 180);
        y = 90 + random() * (WORLD.height - 180);
        if (distance(x, y, player.x, player.y) > 180) break;
      }
      resources.push({
        kind, x, y, active: true, hits: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 2 : 1,
        maxHits: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 2 : 1,
        regrow: 0, size: kind === KIND_TREE ? 26 + random() * 14 : kind === KIND_BUSH ? 20 + random() * 8 : 16 + random() * 10,
        phase: random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < SPAWN.drifts; i += 1) {
      drifts.push({ x: random() * WORLD.width, y: random() * WORLD.height, rx: 26 + random() * 60, ry: 10 + random() * 22 });
    }
  }

  function reset() {
    player.x = WORLD.width / 2;
    player.y = WORLD.height / 2;
    player.facing = 0;
    player.moving = false;
    player.attackTimer = 0;
    player.gatherTimer = 0;
    player.gatherTarget = null;
    player.swing = 0;
    player.hurtFlash = 0;
    meters.health = PLAYER.maxHealth;
    meters.hunger = PLAYER.maxHunger;
    meters.warmth = PLAYER.maxWarmth;
    pack.wood = 0;
    pack.stone = 0;
    pack.berry = 0;
    pack.hide = 0;
    gear.torch = false;
    gear.coat = false;
    for (const wolf of wolves) wolf.active = false;
    for (const item of built) item.active = false;
    scatterResources();
    state.clock = 8;
    state.day = 1;
    state.elapsed = 0;
    state.storm = false;
    state.stormTimer = 26;
    state.gathered = 0;
    state.crafted = 0;
    state.kills = 0;
    state.nightsSurvived = 0;
    state.over = false;
    state.won = false;
    state.toast = '';
    state.toastTimer = 0;
    state.shake = 0;
    state.camera.x = 0;
    state.camera.y = 0;
  }

  /** True while the sun is up. */
  function isDay() {
    return state.clock < DAYLIGHT_END;
  }

  /** 0 at dawn, 1 at noon, back to 0 at dusk; the renderer shades by this. */
  function daylight() {
    if (!isDay()) return 0;
    const t = state.clock / DAYLIGHT_END;
    return Math.sin(t * Math.PI);
  }

  function nearestResource(maxRange) {
    let best = null;
    let bestDistance = maxRange;
    for (const res of resources) {
      if (!res.active) continue;
      const d = distance(player.x, player.y, res.x, res.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = res;
      }
    }
    return best;
  }

  function nearestWolf(maxRange) {
    let best = null;
    let bestDistance = maxRange;
    for (const wolf of wolves) {
      if (!wolf.active) continue;
      const d = distance(player.x, player.y, wolf.x, wolf.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = wolf;
      }
    }
    return best;
  }

  function freeBuiltSlot() {
    for (const slot of built) if (!slot.active) return slot;
    return null;
  }

  function freeWolfSlot() {
    for (const wolf of wolves) if (!wolf.active) return wolf;
    return null;
  }

  function say(message) {
    state.toast = message;
    state.toastTimer = 3;
  }

  function gatherFinish(res) {
    res.active = false;
    res.regrow = SPAWN.regrowSeconds;
    state.gathered += 1;
    if (res.kind === KIND_TREE) {
      pack.wood += 2;
      say('+2 wood');
      return EVENT_CHOP;
    }
    if (res.kind === KIND_BUSH) {
      pack.berry += 2;
      say('+2 berries');
      return EVENT_PICKUP;
    }
    pack.stone += 2;
    say('+2 stone');
    return EVENT_PICKUP;
  }

  function tryGather(dt) {
    const target = nearestResource(PLAYER.gatherRange + 30);
    if (target === null) {
      player.gatherTimer = 0;
      player.gatherTarget = null;
      return 0;
    }
    player.gatherTarget = target;
    player.gatherTimer += dt;
    player.facing = Math.atan2(target.y - player.y, target.x - player.x);
    if (player.gatherTimer >= PLAYER.gatherTime) {
      player.gatherTimer = 0;
      target.hits -= 1;
      if (target.hits <= 0) {
        target.hits = target.maxHits;
        return gatherFinish(target);
      }
      return EVENT_CHOP;
    }
    return 0;
  }

  function craftCost(recipe) {
    return pack.wood >= recipe.wood && pack.stone >= recipe.stone
      && pack.berry >= recipe.berry && pack.hide >= recipe.hide;
  }

  function payCost(recipe) {
    pack.wood -= recipe.wood;
    pack.stone -= recipe.stone;
    pack.berry -= recipe.berry;
    pack.hide -= recipe.hide;
  }

  /** Craft by key ('1'..'5'). Returns an event flag, or 0 when nothing happened. */
  function craft(key) {
    const names = { 1: 'torch', 2: 'campfire', 3: 'igloo', 4: 'bandage', 5: 'coat' };
    const name = names[key];
    if (!name) return 0;
    const recipe = CRAFT[name];
    if (name === 'torch' && gear.torch) {
      say('Torch already lit');
      return 0;
    }
    if (name === 'coat' && gear.coat) {
      say('Already wearing a warm coat');
      return 0;
    }
    if (!craftCost(recipe)) {
      say(`Need ${recipe.wood} wood ${recipe.stone} stone ${recipe.berry} berry ${recipe.hide} hide`.replace(/ 0 (wood|stone|berry|hide)/g, '').trim());
      return 0;
    }
    payCost(recipe);
    state.crafted += 1;
    if (name === 'torch') {
      gear.torch = true;
      say('Torch lit — wolves keep their distance');
      return EVENT_CRAFT;
    }
    if (name === 'coat') {
      gear.coat = true;
      say('Warm coat — the cold bites half as hard');
      return EVENT_CRAFT;
    }
    if (name === 'bandage') {
      meters.health = Math.min(PLAYER.maxHealth, meters.health + BANDAGE_HEAL);
      say(`+${BANDAGE_HEAL} health`);
      return EVENT_CRAFT;
    }
    const slot = freeBuiltSlot();
    if (slot === null) {
      say('No room to build here');
      return 0;
    }
    slot.active = true;
    slot.kind = name;
    slot.x = player.x + Math.cos(player.facing) * 44;
    slot.y = player.y + Math.sin(player.facing) * 44;
    slot.flame = random() * Math.PI * 2;
    if (name === 'campfire') say('Campfire built — warmth and light');
    else say('Igloo built — shelter from the storm');
    return EVENT_CRAFT;
  }

  function eatBerry() {
    if (pack.berry <= 0) {
      say('No berries — gather from the red bushes');
      return 0;
    }
    if (meters.hunger >= PLAYER.maxHunger) {
      say('Already full');
      return 0;
    }
    pack.berry -= 1;
    meters.hunger = Math.min(PLAYER.maxHunger, meters.hunger + EAT_BERRY_HUNGER);
    say(`+${EAT_BERRY_HUNGER} hunger`);
    return EVENT_EAT;
  }

  function swingAxe() {
    if (player.attackTimer > 0) return 0;
    player.attackTimer = PLAYER.attackCooldown;
    player.swing = 0.22;
    let events = 0;
    for (const wolf of wolves) {
      if (!wolf.active) continue;
      const d = distance(player.x, player.y, wolf.x, wolf.y);
      if (d > PLAYER.attackRange + wolf.radius) continue;
      const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      let diff = angle - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > PLAYER.attackArc) continue;
      wolf.health -= 1;
      wolf.flee = 1.6;
      const push = 90;
      wolf.x += Math.cos(angle) * push * 0.2;
      wolf.y += Math.sin(angle) * push * 0.2;
      if (wolf.health <= 0) {
        wolf.active = false;
        pack.hide += WOLF.hideDrop;
        state.kills += 1;
        say(`Wolf driven off — +${WOLF.hideDrop} hide`);
        events |= EVENT_WOLF_DIE;
      }
    }
    return events;
  }

  function spawnWolf() {
    const slot = freeWolfSlot();
    if (slot === null) return;
    const angle = random() * Math.PI * 2;
    const radius = 560 + random() * 200;
    slot.active = true;
    slot.x = clamp(player.x + Math.cos(angle) * radius, 40, WORLD.width - 40);
    slot.y = clamp(player.y + Math.sin(angle) * radius, 40, WORLD.height - 40);
    slot.health = WOLF.health;
    slot.biteTimer = 0;
    slot.flee = 0;
    slot.angle = angle;
  }

  function nearCampfire() {
    for (const item of built) {
      if (item.active && item.kind === 'campfire' && distance(player.x, player.y, item.x, item.y) < 170) return true;
    }
    return false;
  }

  function insideIgloo() {
    for (const item of built) {
      if (item.active && item.kind === 'igloo' && distance(player.x, player.y, item.x, item.y) < 128) return true;
    }
    return false;
  }

  function updateWolves(dt) {
    let events = 0;
    const sheltered = insideIgloo();
    for (const wolf of wolves) {
      if (!wolf.active) continue;
      wolf.biteTimer -= dt;
      wolf.flee -= dt;
      const d = distance(player.x, player.y, wolf.x, wolf.y);
      const inIglooRing = (() => {
        for (const item of built) {
          if (item.active && item.kind === 'igloo' && distance(wolf.x, wolf.y, item.x, item.y) < WOLF.iglooKeepOut) return true;
        }
        return false;
      })();
      let dirX = 0;
      let dirY = 0;
      if (wolf.flee > 0 || (gear.torch && d < WOLF.torchKeepAway) || inIglooRing || sheltered) {
        // Flee: away from the survivor, away from the torch's light, out of the igloo ring.
        dirX = wolf.x - player.x;
        dirY = wolf.y - player.y;
      } else if (d < WOLF.aggroRange) {
        dirX = player.x - wolf.x;
        dirY = player.y - wolf.y;
      }
      const len = Math.hypot(dirX, dirY);
      if (len > 0.01) {
        const speed = WOLF.speed + WOLF.speedPerDay * (state.day - 1);
        wolf.x += (dirX / len) * speed * dt;
        wolf.y += (dirY / len) * speed * dt;
        wolf.angle = Math.atan2(dirY, dirX);
      }
      wolf.x = clamp(wolf.x, 30, WORLD.width - 30);
      wolf.y = clamp(wolf.y, 30, WORLD.height - 30);
      const biteRange = player.radius + wolf.radius + 6;
      if (d < biteRange && wolf.biteTimer <= 0 && !sheltered) {
        wolf.biteTimer = WOLF.biteCooldown;
        meters.health -= WOLF.bite;
        player.hurtFlash = 0.5;
        state.shake = 0.35;
        say('A frost wolf bites you!');
        events |= EVENT_HURT;
      }
    }
    return events;
  }

  function updateMeters(dt) {
    let events = 0;
    meters.hunger = Math.max(0, meters.hunger - DRAIN.hunger * dt);
    let warmthLoss = isDay() ? DRAIN.warmthDay : DRAIN.warmthNight;
    if (state.storm) warmthLoss = DRAIN.warmthStorm;
    if (gear.coat) warmthLoss *= 0.5;
    if (insideIgloo()) warmthLoss *= 0.25;
    meters.warmth -= warmthLoss * dt;
    if (nearCampfire()) meters.warmth += REGEN.campfire * dt;
    else if (insideIgloo()) meters.warmth += REGEN.igloo * dt;
    if (gear.torch) meters.warmth += REGEN.torch * dt;
    meters.warmth = clamp(meters.warmth, 0, PLAYER.maxWarmth);
    if (meters.hunger <= 0) meters.health -= DRAIN.starving * dt;
    if (meters.warmth <= 0) meters.health -= DRAIN.freezing * dt;
    if (meters.health <= 0) {
      meters.health = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  function updateStorm(dt) {
    let events = 0;
    state.stormTimer -= dt;
    if (state.stormTimer <= 0) {
      if (state.storm) {
        state.storm = false;
        state.stormTimer = 24 + random() * 22;
      } else if (!isDay() || random() < 0.3) {
        // Blizzards strike at night, and sometimes in the grey of day.
        state.storm = true;
        state.stormTimer = 12 + random() * 10;
        say('A blizzard rolls in — find shelter!');
        events |= EVENT_STORM;
      } else {
        state.stormTimer = 14 + random() * 16;
      }
    }
    return events;
  }

  function updateClock(dt) {
    let events = 0;
    const wasDay = isDay();
    state.clock += dt;
    if (state.clock >= DAY_LENGTH) {
      state.clock -= DAY_LENGTH;
      state.day += 1;
      if (wasDay === false) {
        state.nightsSurvived += 1;
        events |= EVENT_DAWN;
        if (state.day >= WIN_DAY) {
          state.won = true;
          events |= EVENT_WIN;
        }
      }
    }
    if (wasDay && !isDay()) {
      // Dusk: the first wolf of the night pads out of the pines.
      spawnWolf();
      events |= EVENT_HOWL;
      if (state.day >= 2) spawnWolf();
    }
    return events;
  }

  function updateSnow(dt) {
    const wind = state.storm ? 260 : 26;
    const fall = state.storm ? 190 : 55;
    for (const flake of flakes) {
      flake.y += (flake.speed + fall * 0.4) * dt;
      flake.x += (flake.drift + wind) * dt;
      if (flake.y > WORLD.height + 8) {
        flake.y = -8;
        flake.x = random() * WORLD.width;
      }
      if (flake.x > WORLD.width + 8) flake.x = -8;
      if (flake.x < -8) flake.x = WORLD.width + 8;
    }
  }

  function updateCamera() {
    const tx = clamp(player.x - 640, 0, WORLD.width - 1280);
    const ty = clamp(player.y - 360, 0, WORLD.height - 720);
    state.camera.x += (tx - state.camera.x) * 0.12;
    state.camera.y += (ty - state.camera.y) * 0.12;
  }

  /**
   * Advance the world one fixed step. `move` is the normalised direction,
   * `aim` the world-space point the survivor faces, `gatherHeld` and
   * `attackHeld` the one-shot presses taken this frame. Returns event flags.
   */
  function step(dt, move, aim, gatherHeld, attackHeld) {
    if (state.over || state.won) return 0;
    let events = 0;
    state.elapsed += dt;

    player.moving = move.x !== 0 || move.y !== 0;
    if (player.moving) {
      player.x = clamp(player.x + move.x * PLAYER.speed * dt, 24, WORLD.width - 24);
      player.y = clamp(player.y + move.y * PLAYER.speed * dt, 24, WORLD.height - 24);
      player.facing = Math.atan2(move.y, move.x);
    } else if (aim !== null) {
      const dx = aim.x - player.x;
      const dy = aim.y - player.y;
      if (Math.hypot(dx, dy) > 30) player.facing = Math.atan2(dy, dx);
    }
    player.attackTimer = Math.max(0, player.attackTimer - dt);
    player.swing = Math.max(0, player.swing - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    state.shake = Math.max(0, state.shake - dt);
    state.toastTimer = Math.max(0, state.toastTimer - dt);

    if (gatherHeld) events |= tryGather(dt);
    else {
      player.gatherTimer = 0;
      player.gatherTarget = null;
    }
    if (attackHeld) events |= swingAxe();

    for (const res of resources) {
      if (!res.active && res.regrow > 0) {
        res.regrow -= dt;
        if (res.regrow <= 0) {
          res.active = true;
          res.hits = res.maxHits;
        }
      }
    }
    for (const item of built) {
      if (item.active && item.kind === 'campfire') item.flame += dt * 9;
    }

    events |= updateWolves(dt);
    events |= updateMeters(dt);
    events |= updateStorm(dt);
    events |= updateClock(dt);
    updateSnow(dt);
    updateCamera();
    return events;
  }

  /** Stage a wolf near the survivor (the screenshot scenes use this): move the
   * nearest hunting wolf, or wake a fresh one, to a spot in view of the camp. */
  function placeWolfNear(distance, angle) {
    let wolf = nearestWolf(100000);
    if (wolf === null) {
      wolf = freeWolfSlot();
      if (wolf === null) return;
      wolf.active = true;
      wolf.health = WOLF.health;
      wolf.biteTimer = 0;
      wolf.flee = 0;
    }
    const placedAngle = angle ?? -0.9;
    wolf.x = clamp(player.x + Math.cos(placedAngle) * distance, 40, WORLD.width - 40);
    wolf.y = clamp(player.y + Math.sin(placedAngle) * distance, 40, WORLD.height - 40);
    wolf.angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
  }

  /** Stage a blizzard on demand (the screenshot scenes use this). */
  function forceStorm() {
    state.storm = true;
    state.stormTimer = 20;
  }

  /** Move the clock to a time of day (the screenshot scenes use this). */
  function setClock(value) {
    state.clock = value;
  }

  reset();

  return {
    state, reset, step, craft, eatBerry, isDay, daylight,
    nearestResource, nearestWolf, nearCampfire, insideIgloo, forceStorm, setClock, placeWolfNear,
  };
}
