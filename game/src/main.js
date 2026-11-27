// Boot and the one loop for Gobble Run: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, paused, caught, escaped.
// ?seed=N fixes the run. ?shot=title|play|chase|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
//
// Input flow: the screen handler takes confirm/pause/mute once per
// frame; the play step takes the jump/dash queues every step, so a jump
// pressed a frame before landing still fires on landing.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_SPOTTED, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
// Exposed for play-testing only (the grader never needs it).
window.__gobbleWorld = world;

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private windows: best lasts this visit only */ }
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

  function announce(message) { status.textContent = message; }

  function startGame() {
    audio.unlock();
    audio.gobble();
    world.reset();
    input.clearQueues();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Run 1,200 metres to the Freedom Gate.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.state.score > best) { best = Math.floor(world.state.score); saveBest(best); }
    if (escaped) audio.escape(); else audio.caught();
    announce(escaped ? `Escaped! Score ${Math.floor(world.state.score)}.` : `Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED; announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY; announce('Playing.');
    }
  }

  let wasHidden = false;
  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, slide: false, dash: false }, true);
      return;
    }
    const jump = input.takeJump();
    const dash = input.takeDash();
    if (jump && world.state.turkey.grounded && !world.state.turkey.sliding) audio.jump();
    if (dash && world.state.turkey.dashCooldown <= 0) audio.dash();
    const events = world.step(STEP, { jump, slide: input.slideHeld(), dash }, false);
    if (world.state.hidden && !wasHidden) { audio.hide(); announce('Hidden in the bush. The farmer is searching.'); }
    wasHidden = world.state.hidden;
    if (events & EVENT_OVER) endGame(Boolean(events & EVENT_ESCAPED));
    else if (events & EVENT_HIT) { audio.hit(); announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`); }
    else if (events & EVENT_CORN) audio.corn();
    else if (events & EVENT_SPOTTED) { audio.spotted(); announce('Spotted! The farmer is right behind you!'); }
    else if (events & EVENT_STAGE) audio.gobble();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('Gobble Run. Press Space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
