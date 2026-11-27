// The runner's rules and state — no drawing, no browser in here.
// The turkey stays near x=268 while the farm scrolls past it. Obstacles
// (fences to jump, lines and thrown knives to slide under, ovens to clear)
// scroll in from the right; corn is the reward for the risky line. The
// farmer chases from the left: every stumble lets him lunge closer, corn
// and clean dashes push him back, and hiding in a bush makes him search.
// Lose all 3 lives to stumbles or grabs and the run ends caught; reach
// 1200 m and the turkey escapes through the Freedom Gate.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, METRES_PER_SECOND, SCORE, SPAWN, STAGES, TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_LINE = 2;
export const KIND_CRATE = 3;
export const KIND_OVEN = 4;
export const KIND_KNIFE = 5;
export const KIND_CORN = 6;
export const KIND_GOLDEN = 7;
export const KIND_BUSH = 8;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_CAUGHT = 64;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind, random) {
  switch (kind) {
    case KIND_FENCE: return { width: 26, height: 74 };
    case KIND_HAY: return { width: 48, height: 50 };
    case KIND_LINE: return { width: 90, height: 26, top: 46 };
    case KIND_CRATE: return { width: 50, height: 58 };
    case KIND_OVEN: return { width: 88, height: 88 };
    case KIND_KNIFE: return { width: 64, height: 18 };
    default: return { width: 40, height: 40 };
  }
}

export function stageFor(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) if (distance >= candidate.from) stage = candidate;
  return stage;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, width: TURKEY.width, height: TURKEY.height,
    vy: 0, grounded: true, sliding: false, dash: 0, dashCooldown: 0, invulnerable: 0,
  };
  const obstacles = [];
  for (let i = 0; i < 48; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false, speed: 0, timer: 0 });
  }
  const pickups = [];
  for (let i = 0; i < 32; i += 1) {
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 30, height: 30, bob: 0 });
  }
  const state = {
    turkey, obstacles, pickups,
    score: 0, lives: LIVES, distance: 0, stageIndex: 0,
    farmerGap: FARMER.startGap, farmerSearching: 0, spotted: false, hidden: false,
    elapsed: 0, spawnTimer: 1.1, cornTimer: 0.7, knifeTimer: 3.2, bushTimer: 6,
    banner: '', bannerTimer: 0, shake: 0, speed: 340,
    escaped: false, caught: false, hides: 0, dodges: 0, corns: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0; turkey.grounded = true; turkey.sliding = false;
    turkey.dash = 0; turkey.dashCooldown = 0; turkey.invulnerable = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0; state.lives = LIVES; state.distance = 0; state.stageIndex = 0;
    state.farmerGap = FARMER.startGap; state.farmerSearching = 0; state.spotted = false;
    state.elapsed = 0; state.spawnTimer = 1.1; state.cornTimer = 0.7; state.knifeTimer = 3.2; state.bushTimer = 6;
    state.banner = 'RUN!'; state.bannerTimer = 1.4; state.shake = 0; state.speed = 340;
    state.escaped = false; state.caught = false; state.hides = 0; state.dodges = 0; state.corns = 0;
  }

  function free(list) {
    for (const item of list) if (!item.active) return item;
    return null;
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (!item) return;
    const stage = state.stageIndex;
    const roll = random();
    let kind = KIND_FENCE;
    if (stage === 0) kind = roll < 0.42 ? KIND_FENCE : roll < 0.7 ? KIND_HAY : roll < 0.88 ? KIND_LINE : KIND_CRATE;
    else if (stage === 1) kind = roll < 0.3 ? KIND_FENCE : roll < 0.52 ? KIND_CRATE : roll < 0.74 ? KIND_LINE : roll < 0.9 ? KIND_HAY : KIND_OVEN;
    else kind = roll < 0.24 ? KIND_OVEN : roll < 0.48 ? KIND_CRATE : roll < 0.68 ? KIND_LINE : roll < 0.86 ? KIND_FENCE : KIND_HAY;
    const size = obstacleSize(kind, random);
    item.active = true; item.kind = kind; item.width = size.width; item.height = size.height;
    item.x = FIELD.width + 40;
    item.y = kind === KIND_LINE ? FIELD.groundY - 108 : FIELD.groundY - size.height;
    item.passed = false; item.speed = 0; item.timer = 0;
  }

  function spawnCorn(golden) {
    const item = free(pickups);
    if (!item) return;
    item.active = true; item.kind = golden ? KIND_GOLDEN : KIND_CORN;
    item.width = 30; item.height = 30;
    item.x = FIELD.width + 40;
    // Corn floats at jump-arc height or at ground level, alternating the risk.
    item.y = random() < 0.5 ? FIELD.groundY - 150 : FIELD.groundY - 34;
    item.bob = random() * 6.28;
  }

  function spawnKnife() {
    const item = free(obstacles);
    if (!item) return;
    item.active = true; item.kind = KIND_KNIFE; item.width = 64; item.height = 18;
    item.x = Math.max(0, turkey.x - state.farmerGap - 40);
    // The farmer winds up first: the knife spins above his hand for
    // 0.7 s (a telegraph the player can see) before it flies low across
    // the ground — jump over it. Knives used to arrive 0.23 s after
    // spawning, which no one could react to.
    item.y = FIELD.groundY - 170;
    item.passed = false; item.speed = 520; item.timer = 0.7;
  }

  function spawnBush() {
    const item = free(obstacles);
    if (!item) return;
    item.active = true; item.kind = KIND_BUSH; item.width = 120; item.height = 52;
    item.x = FIELD.width + 40; item.y = FIELD.groundY - item.height; item.passed = false; item.speed = 0;
  }

  function speedNow() {
    return Math.min(420, 340 + state.stageIndex * 45 + Math.min(90, state.distance * 0.06));
  }

  function turkeyBox() {
    const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: turkey.x + 10, y: turkey.y + (TURKEY.height - height), width: turkey.width - 20, height };
  }

  function stumble(events) {
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    state.farmerGap = Math.max(FARMER.catchGap + 4, state.farmerGap - FARMER.lungeOnHit);
    state.shake = 0.45;
    state.banner = state.lives > 0 ? 'STUMBLE! THE FARMER GAINS!' : '';
    state.bannerTimer = 1.2;
    if (state.lives <= 0) {
      state.caught = true;
      return events | EVENT_HIT | EVENT_OVER | EVENT_CAUGHT;
    }
    return events | EVENT_HIT;
  }

  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.speed = speedNow();
    const scroll = state.speed * dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.shake > 0) state.shake -= dt;

    // --- turkey physics ---
    if (input.jump && turkey.grounded && !turkey.sliding) {
      turkey.vy = -TURKEY.jumpVelocity; turkey.grounded = false;
      events |= 0;
    }
    if (input.dash && turkey.dashCooldown <= 0 && turkey.dash <= 0) {
      turkey.dash = TURKEY.dashSeconds; turkey.dashCooldown = TURKEY.dashCooldown;
      turkey.invulnerable = Math.max(turkey.invulnerable, TURKEY.dashSeconds);
    }
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.dash > 0) turkey.dash -= dt;
    turkey.sliding = input.slide && turkey.grounded;
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - TURKEY.height) {
        turkey.y = FIELD.groundY - TURKEY.height; turkey.vy = 0; turkey.grounded = true;
      }
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    if (harmless) {
      // Title backdrop: the world scrolls, nothing scores, nothing hurts.
      state.distance += METRES_PER_SECOND * dt;
      return events;
    }

    // --- distance, score, stage ---
    const dashBoost = turkey.dash > 0 ? TURKEY.dashSpeed : 1;
    state.distance += (METRES_PER_SECOND * (state.speed / 340) * dashBoost) * dt;
    state.score += SCORE.metre * (METRES_PER_SECOND * (state.speed / 340) * dashBoost) * dt;
    const stageIndex = STAGES.findIndex((s, i) => state.distance >= s.from && (i === STAGES.length - 1 || state.distance < STAGES[i + 1].from));
    if (stageIndex > state.stageIndex) {
      state.stageIndex = stageIndex;
      state.score += SCORE.stageBonus;
      state.banner = `${STAGES[stageIndex].name} — +${SCORE.stageBonus}`;
      state.bannerTimer = 2;
      events |= EVENT_STAGE;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.score += 500;
      return events | EVENT_ESCAPED | EVENT_OVER;
    }

    // --- farmer chase ---
    const hiding = turkey.sliding && obstacles.some((o) => o.active && o.kind === KIND_BUSH && overlaps(turkeyBox(), o));
    state.hidden = hiding; // the renderer/audio read this: hiding must look and sound different from a plain slide
    if (hiding) {
      if (state.farmerSearching <= 0) { state.hides += 1; state.farmerSearching = FARMER.searchPause; }
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 26 * dt);
    } else if (state.farmerSearching > 0) {
      state.farmerSearching -= dt;
    } else {
      // The farmer gains only slowly on his own; stumbles are what really
      // close the gap — otherwise he would catch the turkey by the clock
      // alone long before the 1,200 m gate.
      state.farmerGap = Math.max(FARMER.catchGap, state.farmerGap - 0.7 * dt);
    }
    const wasSpotted = state.spotted;
    state.spotted = state.farmerGap < 95;
    if (state.spotted && !wasSpotted) events |= EVENT_SPOTTED;
    if (state.farmerGap <= FARMER.catchGap) {
      // Grabbed: lose a life, the farmer resets his run-up.
      state.farmerGap = FARMER.startGap;
      events |= EVENT_CAUGHT;
      return stumble(events);
    }

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      // Obstacles stay at least ~410 px apart: a jump lasts ~1.05 s
      // (about 430 px of scroll), so a tighter gap strands the turkey
      // airborne over the next obstacle — usually a washing line it
      // cannot slide under mid-air. The random factor never drops
      // below 0.95 for the same reason.
      const interval = Math.max(SPAWN.minInterval, SPAWN.baseInterval - state.stageIndex * 0.1 - state.distance * 0.0001);
      state.spawnTimer += interval * (0.95 + random() * 0.35);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn(random() < 0.12);
      state.cornTimer += SPAWN.cornInterval * (0.8 + random() * 0.7);
    }
    if (state.stageIndex >= 1) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        spawnKnife();
        state.knifeTimer += SPAWN.knifeInterval * (0.9 + random() * 0.6);
      }
    }
    state.bushTimer -= dt;
    if (state.bushTimer <= 0) {
      spawnBush();
      state.bushTimer += SPAWN.bushInterval * (0.9 + random() * 0.5);
    }

    // --- obstacles move and collide ---
    const box = turkeyBox();
    for (const item of obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE && item.timer > 0) {
        item.timer -= dt;
        if (item.timer <= 0) item.y = FIELD.groundY - 24; // launched: low and fast
        continue; // winding up above the farmer's hand: no movement, no hit
      }
      item.x -= (item.kind === KIND_KNIFE ? item.speed : state.speed) * dt;
      if (item.x + item.width < -60) { item.active = false; continue; }
      if (!item.passed && item.x + item.width < turkey.x) {
        item.passed = true;
        if (item.kind !== KIND_BUSH && item.kind !== KIND_KNIFE) {
          state.score += SCORE.dodge; state.dodges += 1;
          if (turkey.dash > 0) state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.recoverOnDash);
        }
      }
      if (item.kind === KIND_BUSH) continue;
      if (turkey.invulnerable > 0 || !overlaps(box, item)) continue;
      item.active = false;
      return stumble(events);
    }

    // --- corn pickups ---
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= state.speed * dt;
      item.bob += dt * 5;
      if (item.x + item.width < -40) { item.active = false; continue; }
      if (!overlaps(box, item)) continue;
      item.active = false;
      state.corns += 1;
      state.score += item.kind === KIND_GOLDEN ? SCORE.goldenCorn : SCORE.corn;
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.recoverOnCorn);
      events |= EVENT_CORN;
    }

    return events;
  }

  reset();
  return { state, reset, step, stageFor: () => stageFor(state.distance) };
}
