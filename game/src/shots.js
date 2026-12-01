// The screenshot scenes behind ?shot=cover|night|title|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (gather the nearest thing it still needs, craft shelter
// when it can afford it, eat when hungry, swing at any wolf in reach, run from
// the storm's cold), so the frame is what a real game looks like and the same
// seed always gives the same frame.
import { STEP, VIEW, WORLD } from './config.js';
import { KIND_BUSH, KIND_ROCK, KIND_TREE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const COVER_SECONDS = 100;
const NIGHT_SECONDS = 168;
const TITLE_SECONDS = 6;
const END_LIMIT_SECONDS = 480;

/** Where the autopilot wants to go: the nearest resource it still needs. */
function wantedKind(state) {
  const { pack } = state;
  if (pack.wood < 7) return KIND_TREE;
  if (pack.stone < 6) return KIND_ROCK;
  if (pack.berry < 4) return KIND_BUSH;
  if (pack.wood < 12) return KIND_TREE;
  return KIND_BUSH;
}

/** The camp the survivor has built, if any: the autopilot gathers around it. */
function campOf(world) {
  for (const item of world.state.built) {
    if (item.active && item.kind === 'campfire') return item;
  }
  for (const item of world.state.built) {
    if (item.active && item.kind === 'igloo') return item;
  }
  return null;
}

function nearestOf(world, kind) {
  const { player } = world.state;
  const camp = campOf(world);
  let best = null;
  let bestDistance = Infinity;
  for (const res of world.state.resources) {
    if (!res.active || res.kind !== kind) continue;
    // Once a camp exists, gather near it: the shelter stays in the frame.
    if (camp !== null && Math.hypot(res.x - camp.x, res.y - camp.y) > 420) continue;
    const d = Math.hypot(res.x - player.x, res.y - player.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = res;
    }
  }
  return best;
}

/** One autopilot decision per step: move, gather, craft, eat, or swing. */
function autopilot(world, idle) {
  const state = world.state;
  const player = state.player;
  const wolf = world.nearestWolf(90);
  if (wolf !== null) {
    return { move: { x: 0, y: 0 }, aim: { x: wolf.x, y: wolf.y }, gather: false, attack: true };
  }
  if (idle) return { move: { x: 0, y: 0 }, aim: null, gather: false, attack: false };
  const camp = campOf(world);
  const target = nearestOf(world, wantedKind(state));
  if (target === null) {
    // Nothing worth gathering nearby: walk back to the camp.
    if (camp !== null) {
      const dx = camp.x - player.x;
      const dy = camp.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 90) return { move: { x: dx / d, y: dy / d }, aim: { x: camp.x, y: camp.y }, gather: false, attack: false };
    }
    return { move: { x: 0, y: 0 }, aim: null, gather: false, attack: false };
  }
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 46) {
    return { move: { x: 0, y: 0 }, aim: { x: target.x, y: target.y }, gather: true, attack: false };
  }
  return { move: { x: dx / d, y: dy / d }, aim: { x: target.x, y: target.y }, gather: false, attack: false };
}

/** Craft whatever the autopilot can afford, in shelter-first order. */
function autoCraft(world) {
  const { pack, gear } = world.state;
  const builtKinds = world.state.built.filter((b) => b.active).map((b) => b.kind);
  if (!gear.torch && pack.wood >= 2) world.craft('1');
  else if (!builtKinds.includes('campfire') && pack.wood >= 3 && pack.stone >= 2) world.craft('2');
  else if (!builtKinds.includes('igloo') && pack.wood >= 4 && pack.stone >= 4) world.craft('3');
  else if (!gear.coat && pack.hide >= 2) world.craft('5');
  else if (world.state.meters.health < 55 && pack.berry >= 2) world.craft('4');
}

function runFor(world, seconds, idle, craft = true) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const decision = autopilot(world, idle);
    world.step(STEP, decision.move, decision.aim, decision.gather, decision.attack);
    if (craft && index % 30 === 0) {
      autoCraft(world);
      if (world.state.meters.hunger < 45 && world.state.pack.berry > 0) world.eatBerry();
    }
    if (world.state.over || world.state.won) break;
  }
}

/** Stand the survivor beside their campfire and snap the camera to them, so
 * the shelter, the survivor and the fire are all in the frame at once. */
function gatherAtCamp(world) {
  const camp = campOf(world);
  const { player, camera } = world.state;
  if (camp === null) return;
  player.x = camp.x + 80;
  player.y = camp.y + 40;
  player.facing = Math.atan2(camp.y - player.y, camp.x - player.x);
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2));
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. cover: dusk of day 1, shelter built, a wolf closing in.
 * night: deep night in a blizzard. title: a fresh morning. end: a survivor
 * who stood still in the storm until the cold took them.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'night') {
    runFor(world, NIGHT_SECONDS, false);
    world.forceStorm();
    world.setClock(118);
    gatherAtCamp(world);
    world.placeWolfNear(290, 0.6);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.setClock(100);
    runFor(world, END_LIMIT_SECONDS, true, false);
    return { screen: world.state.won ? SCREEN_WIN : SCREEN_OVER, best: world.state.gathered * 10 + world.state.nightsSurvived * 100 + world.state.kills * 25 };
  }
  if (name !== 'cover') {
    runFor(world, TITLE_SECONDS, false, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  runFor(world, COVER_SECONDS, false);
  gatherAtCamp(world);
  world.placeWolfNear(300, -0.9);
  return { screen: SCREEN_PLAY, best: 0 };
}
