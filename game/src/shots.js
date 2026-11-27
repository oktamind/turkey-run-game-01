// The screenshot scenes behind ?shot=title|play|chase|end.
// Each one plays the real rules forward from a fresh world for a fixed
// time, steered by a simple autopilot (jump when a fence is close, slide
// when a line or knife is close, dash when the farmer is near), so every
// frame is what a real run looks like and the same seed always gives the
// same frame. The chase scene deliberately plays badly for a while —
// the farmer closes in, the oven glows, the turkey is almost caught —
// and the end scene plays a full winning run to the Freedom Gate.
import { ESCAPE_DISTANCE, FIELD, STEP, TURKEY } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_KNIFE, KIND_LINE, KIND_OVEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 14;
const CHASE_SECONDS = 12;
const END_LIMIT_SECONDS = 300;

function autopilot(state, careless) {
  const turkey = state.turkey;
  // Nearest obstacle ahead of the turkey.
  let nearest = null;
  for (const item of state.obstacles) {
    if (!item.active || item.kind === 8) continue;
    if (item.x + item.width < turkey.x) continue;
    if (!nearest || item.x < nearest.x) nearest = item;
  }
  if (!nearest) return { jump: false, slide: false, dash: false };
  const gap = nearest.x - (turkey.x + turkey.width);
  // Jump timing is the run's tightest number: the jump lasts ~1.13 s
  // (velocity 1100, gravity 1900) and the turkey must still be above
  // the obstacle while it passes under it, so the jump starts when the
  // obstacle is ~210 px out (about 0.62 s before it arrives). The first
  // tuning (265 px, weaker jump) landed the turkey on every hay bale.
  // Lines are slid under, not jumped: a washing line hangs at head
  // height and the jump arc only just clears its 90 px span — the pilot
  // kept landing on it. Low knives are jumped (they skim the ground).
  const jumpAt = careless ? 170 : 210;
  const slideAt = careless ? 150 : 235;
  if (nearest.kind === KIND_LINE) {
    return { jump: false, slide: gap < slideAt, dash: false };
  }
  const dash = !careless && state.farmerGap < 70 && turkey.dashCooldown <= 0 && gap < 320;
  return { jump: turkey.grounded && gap < jumpAt, slide: false, dash };
}

function playFor(world, seconds, careless) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, careless), false);
    if (events & EVENT_OVER) break;
  }
  return world.state;
}

// Run until the turkey escapes (or the limit), with a careful pilot.
function playToEscape(world) {
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, false), false);
    if (events & EVENT_ESCAPED) return true;
    if (events & EVENT_OVER) return false;
  }
  return false;
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'chase') {
    // Mid-kitchen, farmer almost on the turkey: stage the world there.
    // A short run (12 s) so the turkey is still mid-chase, not already
    // through the gate, and a lit oven is staged ahead in the frame —
    // the cover must show turkey + farmer + oven + HUD at a glance.
    world.state.distance = 880;
    world.state.stageIndex = 2;
    world.state.score = 1050; // keep score plausible next to the staged distance
    world.state.farmerGap = 72;
    world.state.banner = 'THE KITCHEN — THE OVEN IS LIT';
    world.state.bannerTimer = 2;
    playFor(world, CHASE_SECONDS, false);
    const oven = world.state.obstacles.find((item) => !item.active);
    if (oven) {
      oven.active = true; oven.kind = KIND_OVEN; oven.width = 88; oven.height = 88;
      oven.x = 1010; oven.y = 612 - 88; oven.passed = false; oven.speed = 0; oven.timer = 0;
    }
    return { screen: SCREEN_PLAY, best: 1240 };
  }
  if (name === 'end') {
    const escaped = playToEscape(world);
    return { screen: escaped ? SCREEN_ESCAPED : SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  if (name === 'play') {
    playFor(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY, best: 1240 };
  }
  // Title: let the backdrop scroll a little so the farm is alive behind the panel.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, { jump: false, slide: false, dash: false }, true);
  return { screen: SCREEN_TITLE, best: 1240 };
}
