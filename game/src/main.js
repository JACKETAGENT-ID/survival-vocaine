// Boot and the one loop for Frostline Hollow: input is read every frame, the
// world advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, play, paused, game over and survived.
//
// ?seed=N fixes the hollow's layout. ?shot=cover|night|title|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRAFT, EVENT_EAT, EVENT_HOWL, EVENT_HURT, EVENT_OVER, EVENT_PICKUP, EVENT_CHOP, EVENT_STORM, EVENT_WIN, EVENT_WOLF_DIE } from './world.js';
import { ACTION_ATTACK, ACTION_CONFIRM, ACTION_EAT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function scoreOf(state) {
  return state.gathered * 10 + state.nightsSurvived * 100 + state.kills * 25;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood, stone and berries before dark.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    const score = scoreOf(world.state);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(won ? `You survived Frostline Hollow. Score ${score}.` : `The hollow keeps you. Score ${score}. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_PICKUP) sound.pickup();
    if (events & EVENT_CHOP) sound.chop();
    if (events & EVENT_CRAFT) sound.craft();
    if (events & EVENT_EAT) sound.eat();
    if (events & EVENT_HURT) sound.hurt();
    if (events & EVENT_WOLF_DIE) sound.wolfDie();
    if (events & EVENT_HOWL) sound.howl();
    if (events & EVENT_STORM) announce('A blizzard rolls in. Find shelter.');
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function handleActions(actions, craftKey) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (craftKey !== '') {
      const events = world.craft(craftKey);
      handleEvents(events);
    }
    if (actions & ACTION_EAT) {
      const events = world.eatBerry();
      handleEvents(events);
    }
  }

  function step(queued) {
    if (screen === SCREEN_TITLE) {
      // The title screen lives over a slow, idle morning in the hollow.
      world.step(STEP, { x: 0, y: 0 }, null, false, false);
      return;
    }
    const aim = input.mouse.inside
      ? { x: world.state.camera.x + (input.mouse.x / canvas.getBoundingClientRect().width) * 1280, y: world.state.camera.y + (input.mouse.y / canvas.getBoundingClientRect().height) * 720 }
      : null;
    const attack = Boolean(queued & ACTION_ATTACK);
    queued &= ~ACTION_ATTACK;
    const events = world.step(STEP, input.direction(), aim, input.gatherHeld(), attack);
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // One-shot presses are taken once per frame and shared by the handlers and
    // the fixed steps below, so a press is never lost and never counted twice.
    let queued = input.takeActions();
    const craftKey = input.takeCraftKey();
    handleActions(queued, craftKey);
    queued &= ~(ACTION_CONFIRM | ACTION_PAUSE | ACTION_EAT);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(queued);
        queued &= ~ACTION_ATTACK;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Frostline Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
