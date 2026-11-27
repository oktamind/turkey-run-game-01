// Drawing only: the world's state and the current screen in, pixels out.
// Golden-hour autumn palette throughout — the lesson from the flight-game
// competitor analysis: a warm sunset sky beats a flat blue one, and the
// objective must read in a still image, so the HUD carries huge numbers,
// a progress bar to the Freedom Gate, and a distance label on every shot.
// The turkey, the farmer, the oven and the knives are all drawn shapes:
// no image assets, nothing to load over the network.
import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, STAGES, TURKEY } from './config.js';
import {
  KIND_BUSH, KIND_CORN, KIND_CRATE, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_KNIFE, KIND_LINE, KIND_OVEN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 780, top: 150, line: 34, bottom: 78 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}-${bold ? 'b' : 'n'}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function stageOf(state) {
    let stage = STAGES[0];
    for (const candidate of STAGES) if (state.distance >= candidate.from) stage = candidate;
    return stage;
  }

  function drawSky(state) {
    const stage = stageOf(state);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(0.55, stage.sky[1]);
    gradient.addColorStop(1, stage.sky[2]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low golden sun with a glow, always in frame on the right: the escape direction.
    const sunX = 1080; const sunY = 150;
    const glow = context.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 243, 176, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 190, 90, 0.45)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    context.fillStyle = glow;
    context.fillRect(sunX - 200, sunY - 200, 400, 400);
    context.fillStyle = stage.sun;
    context.beginPath(); context.arc(sunX, sunY, 58, 0, Math.PI * 2); context.fill();
    // Drifting clouds, parallax by distance.
    context.fillStyle = 'rgba(255, 240, 210, 0.85)';
    const scroll = state.distance * 14;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 - scroll * 0.4) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 38;
      context.beginPath();
      context.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 52, cy + 8, 52, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills / barn silhouettes, slow parallax.
    context.fillStyle = stage.far;
    const farScroll = state.distance * 22;
    for (let i = 0; i < 8; i += 1) {
      const hx = ((i * 211 - farScroll) % 1500 + 1500) % 1500 - 110;
      context.beginPath();
      context.moveTo(hx, FIELD.groundY);
      context.lineTo(hx + 90, FIELD.groundY - 64 - (i % 3) * 22);
      context.lineTo(hx + 190, FIELD.groundY);
      context.closePath(); context.fill();
    }
    // A red barn silhouette in the middle distance.
    const barnX = ((640 - state.distance * 30) % 1600 + 1600) % 1600 - 160;
    context.fillStyle = '#7a2e22';
    context.fillRect(barnX, FIELD.groundY - 118, 150, 118);
    context.beginPath();
    context.moveTo(barnX - 12, FIELD.groundY - 118); context.lineTo(barnX + 75, FIELD.groundY - 168); context.lineTo(barnX + 162, FIELD.groundY - 118);
    context.closePath(); context.fill();
  }

  function drawGround(state) {
    const stage = stageOf(state);
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = stage.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 14);
    // Scrolling ground texture: stones and grass tufts.
    const scroll = state.distance * 38;
    context.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 26; i += 1) {
      const gx = ((i * 97 - scroll) % 1400 + 1400) % 1400 - 60;
      context.fillRect(gx, FIELD.groundY + 34 + (i % 4) * 16, 26, 5);
    }
    context.fillStyle = stage.grass;
    for (let i = 0; i < 18; i += 1) {
      const gx = ((i * 173 - scroll * 1.15) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.moveTo(gx, FIELD.groundY + 12); context.lineTo(gx + 5, FIELD.groundY - 6); context.lineTo(gx + 10, FIELD.groundY + 12);
      context.closePath(); context.fill();
    }
    // The Freedom Gate, fixed in the world at 1,200 m: it only slides
    // into view in the last ~22 m (the scroll is ~45 px per metre), so
    // it never crowds the early farmyard frames.
    const remainingGate = ESCAPE_DISTANCE - state.distance;
    const gateX = TURKEY.x + remainingGate * 45;
    if (remainingGate <= 22) {
      context.fillStyle = '#2f6b2f';
      context.fillRect(gateX - 8, FIELD.groundY - 190, 16, 190);
      context.fillRect(gateX + 92, FIELD.groundY - 190, 16, 190);
      context.fillStyle = '#ffd94d';
      context.fillRect(gateX - 8, FIELD.groundY - 196, 116, 18);
      text('FREEDOM', gateX + 50, FIELD.groundY - 206, 22, '#ffd94d', 'center', true);
    }
  }

  function drawTurkey(turkey, elapsed, sliding, dashing) {
    const cx = turkey.x + turkey.width / 2;
    const base = turkey.y + TURKEY.height;
    const runPhase = elapsed * 11;
    const legSwing = turkey.grounded ? Math.sin(runPhase) * 10 : 6;
    // Tail fan, four feathers.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.turkeyTail[i];
      context.beginPath();
      context.arc(cx - 18, base - 26, 34 - i * 5, Math.PI * 0.95, Math.PI * 1.95);
      context.fill();
    }
    // Legs, pumping when running.
    context.strokeStyle = '#f2a93b';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, base - 8); context.lineTo(cx - 8 + legSwing, base + 2);
    context.moveTo(cx + 8, base - 8); context.lineTo(cx + 8 - legSwing, base + 2);
    context.stroke();
    // Body.
    context.fillStyle = sliding ? PALETTE.turkeyDark : PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 24, sliding ? 40 : 34, sliding ? 18 : 26, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping hard when airborne or dashing.
    const flap = turkey.grounded ? Math.sin(runPhase) * 4 : -14;
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6, base - 28 + flap, 20, 11, -0.5, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye — facing right, toward freedom.
    const headX = cx + 26; const headY = sliding ? base - 26 : base - 52;
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath(); context.arc(headX, headY, 13, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath(); context.moveTo(headX + 10, headY - 2); context.lineTo(headX + 24, headY + 3); context.lineTo(headX + 10, headY + 7); context.closePath(); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(headX + 8, headY + 6, 6, 12);
    context.fillStyle = '#1a1a1a';
    context.beginPath(); context.arc(headX + 5, headY - 3, 2.5, 0, Math.PI * 2); context.fill();
    if (dashing) {
      context.strokeStyle = 'rgba(255, 217, 77, 0.9)';
      context.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath(); context.moveTo(turkey.x - 12 - i * 18, base - 18 - i * 8); context.lineTo(turkey.x + 6 - i * 18, base - 18 - i * 8); context.stroke();
      }
    }
  }

  function drawFarmer(state) {
    const turkey = state.turkey;
    const gap = state.farmerGap;
    const fx = turkey.x - gap - 62;
    if (fx < -90) return;
    const fy = FIELD.groundY;
    const phase = state.elapsed * 13;
    const bob = Math.abs(Math.sin(phase)) * 6;
    // Body: blue shirt, overalls, straw hat, red face of effort.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(fx + 18, fy - 62 + bob, 30, 62);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx + 14, fy - 96 + bob, 38, 38);
    // Pumping arms, one reaching forward for the turkey.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(fx + 46, fy - 88 + bob); context.lineTo(fx + 74, fy - 76 + bob + Math.sin(phase) * 8);
    context.moveTo(fx + 16, fy - 88 + bob); context.lineTo(fx - 6, fy - 70 + bob - Math.sin(phase) * 8);
    context.stroke();
    // Legs mid-stride.
    context.strokeStyle = '#2e3a4a';
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(fx + 24, fy - 4); context.lineTo(fx + 12 + Math.sin(phase) * 12, fy);
    context.moveTo(fx + 40, fy - 4); context.lineTo(fx + 52 - Math.sin(phase) * 12, fy);
    context.stroke();
    // Head + straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(fx + 33, fy - 108 + bob, 15, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(fx + 12, fy - 122 + bob, 42, 7);
    context.fillRect(fx + 22, fy - 136 + bob, 22, 15);
    context.fillStyle = '#1a1a1a';
    context.beginPath(); context.arc(fx + 38, fy - 110 + bob, 2.5, 0, Math.PI * 2); context.fill();
    // Shout bubble when he is close.
    if (state.spotted) {
      context.fillStyle = '#fff7e8';
      context.beginPath(); context.ellipse(fx + 40, fy - 168 + bob, 82, 22, 0, 0, Math.PI * 2); context.fill();
      text('COME BACK!', fx + 40, fy - 160 + bob, 15, '#c22a1e', 'center', true);
    }
  }

  function drawObstacle(item, elapsed) {
    const { x, y, width, height } = item;
    if (item.kind === KIND_FENCE) {
      context.fillStyle = '#6b4426';
      context.fillRect(x, y, 8, height); context.fillRect(x + width - 8, y, 8, height);
      context.fillRect(x - 4, y + 12, width + 8, 9); context.fillRect(x - 4, y + 38, width + 8, 9);
    } else if (item.kind === KIND_HAY) {
      context.fillStyle = '#d9a441';
      context.beginPath(); context.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#a67c2e'; context.lineWidth = 3;
      context.beginPath(); context.arc(x + width / 2, y + height / 2, width / 2 - 8, 0.4, 2.6); context.stroke();
      context.beginPath(); context.arc(x + width / 2, y + height / 2, width / 2 - 16, 3.6, 5.6); context.stroke();
    } else if (item.kind === KIND_LINE) {
      context.strokeStyle = '#8a6b45'; context.lineWidth = 4;
      context.beginPath(); context.moveTo(x - 6, y + 6); context.lineTo(x + width + 6, y + 6); context.stroke();
      context.fillStyle = '#e8eef7';
      for (let i = 0; i < 3; i += 1) {
        const sx = x + 14 + i * 28;
        context.fillRect(sx, y + 6, 16, 22);
        context.fillStyle = i === 1 ? '#f2a93b' : '#e8eef7';
      }
      context.fillStyle = '#5d4030';
      context.fillRect(x - 2, y - 40, 6, 46); context.fillRect(x + width - 4, y - 40, 6, 46);
    } else if (item.kind === KIND_CRATE) {
      context.fillStyle = '#9a6b3f';
      context.fillRect(x, y, width, height);
      context.strokeStyle = '#6b4426'; context.lineWidth = 4;
      context.strokeRect(x + 2, y + 2, width - 4, height - 4);
      context.beginPath(); context.moveTo(x, y); context.lineTo(x + width, y + height); context.moveTo(x + width, y); context.lineTo(x, y + height); context.stroke();
    } else if (item.kind === KIND_OVEN) {
      context.fillStyle = PALETTE.ovenBody;
      context.fillRect(x, y, width, height);
      context.fillStyle = PALETTE.ovenGlow;
      const flicker = 0.75 + Math.sin(elapsed * 9 + x) * 0.25;
      context.globalAlpha = flicker;
      context.fillRect(x + 14, y + 30, width - 28, 44);
      context.globalAlpha = 1;
      context.fillStyle = '#22222a';
      context.fillRect(x + 14, y + 10, width - 28, 14);
      context.fillStyle = '#ffd94d';
      text('HOT!', x + width / 2, y + 24, 15, '#ffd94d', 'center', true);
      text('OVEN', x + width / 2, y + height - 6, 15, '#fff7e8', 'center', true);
    } else if (item.kind === KIND_KNIFE) {
      context.save();
      context.translate(x + width / 2, y + height / 2);
      context.rotate(0.5 + Math.sin(elapsed * 6) * 0.15);
      context.fillStyle = PALETTE.knifeBlade;
      context.beginPath(); context.moveTo(-32, -6); context.lineTo(18, -6); context.lineTo(32, 0); context.lineTo(18, 6); context.lineTo(-32, 6); context.closePath(); context.fill();
      context.fillStyle = PALETTE.knifeHandle;
      context.fillRect(-32, -7, 16, 14);
      context.restore();
    } else if (item.kind === KIND_BUSH) {
      context.fillStyle = '#2f6b2f';
      context.beginPath(); context.arc(x + 30, y + 30, 30, 0, Math.PI * 2); context.arc(x + 60, y + 20, 34, 0, Math.PI * 2); context.arc(x + 92, y + 32, 28, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#3f8a3f';
      context.beginPath(); context.arc(x + 45, y + 22, 16, 0, Math.PI * 2); context.arc(x + 78, y + 26, 14, 0, Math.PI * 2); context.fill();
      text('HIDE — slide here', x + width / 2, y - 8, 15, '#dff5c9', 'center', true);
    }
  }

  function drawCorn(item) {
    const bobY = Math.sin(item.bob) * 4;
    context.fillStyle = item.kind === KIND_GOLDEN ? PALETTE.goldenCorn : PALETTE.corn;
    context.beginPath(); context.ellipse(item.x + 15, item.y + 15 + bobY, 11, 15, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(item.x + 12, item.y + 4 + bobY, 3, 22);
    context.fillRect(item.x + 18, item.y + 4 + bobY, 3, 22);
    if (item.kind === KIND_GOLDEN) {
      context.strokeStyle = '#fff3b0'; context.lineWidth = 2;
      context.beginPath(); context.arc(item.x + 15, item.y + 15 + bobY, 19, 0, Math.PI * 2); context.stroke();
    }
  }

  function drawField(state, screen) {
    drawSky(state);
    drawGround(state);
    for (const item of state.obstacles) if (item.active) drawObstacle(item, state.elapsed);
    for (const item of state.pickups) if (item.active) drawCorn(item);
    drawFarmer(state);
    const turkey = state.turkey;
    // Blink while invulnerable after a hit — fade to half opacity instead
    // of vanishing, so the turkey never disappears from a still image.
    context.globalAlpha = turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0 ? 0.45 : 1;
    drawTurkey(turkey, state.elapsed, turkey.sliding, turkey.dash > 0);
    context.globalAlpha = 1;
    // Hidden in a bush: leaves over the turkey and a HIDDEN tag, so the
    // stealth state reads at a glance instead of looking like a slide.
    if (state.hidden) {
      context.fillStyle = 'rgba(47, 107, 47, 0.85)';
      context.beginPath();
      context.arc(turkey.x + 22, turkey.y + 18, 16, 0, Math.PI * 2);
      context.arc(turkey.x + 52, turkey.y + 10, 18, 0, Math.PI * 2);
      context.arc(turkey.x + 40, turkey.y + 30, 14, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(32, 18, 12, 0.7)';
      context.fillRect(turkey.x + 2, turkey.y - 26, 72, 22);
      text('HIDDEN', turkey.x + 38, turkey.y - 10, 15, '#7ddb6a', 'center', true);
    }
    if (screen === SCREEN_TITLE) {
      // A big hero turkey on the title, right of the panel.
      const hero = { x: 1090, y: FIELD.groundY - TURKEY.height, width: TURKEY.width, height: TURKEY.height, grounded: true, sliding: false, dash: 0 };
      drawTurkey(hero, 1.2, false, false);
    }
  }

  function drawHud(state, best) {
    const stage = stageOf(state);
    // Top bar: score left, distance centre, lives right — all huge.
    context.fillStyle = 'rgba(32, 18, 12, 0.78)';
    context.fillRect(0, 0, FIELD.width, 86);
    text(`SCORE ${Math.floor(state.score)}`, 22, 48, 36, PALETTE.text, 'left', true);
    const remaining = Math.max(0, Math.ceil(ESCAPE_DISTANCE - state.distance));
    text(`${Math.floor(state.distance)} m  ·  ${remaining} m TO FREEDOM`, FIELD.width / 2, 46, 30, '#ffd94d', 'center', true);
    text(stage.name, FIELD.width / 2, 76, 17, PALETTE.muted, 'center', true);
    // Lives as hearts, one clear shape each, spaced apart.
    let lx = FIELD.width - 30;
    for (let i = 0; i < LIVES; i += 1) {
      const cx = lx - i * 40;
      context.fillStyle = i < state.lives ? '#ff5347' : 'rgba(255,255,255,0.28)';
      context.beginPath();
      context.arc(cx - 7, 34, 9, 0, Math.PI * 2);
      context.arc(cx + 7, 34, 9, 0, Math.PI * 2);
      context.fill();
      context.beginPath(); context.moveTo(cx - 15, 38); context.lineTo(cx + 15, 38); context.lineTo(cx, 56); context.closePath(); context.fill();
    }
    text('LIVES', FIELD.width - 30 - LIVES * 40 - 8, 48, 20, PALETTE.text, 'right', true);
    // Progress bar to the Freedom Gate, with turkey and farmer markers.
    const barX = 220; const barW = FIELD.width - 440; const barY = 100;
    context.fillStyle = 'rgba(32, 18, 12, 0.55)';
    context.fillRect(barX - 6, barY - 6, barW + 12, 22);
    context.fillStyle = '#3f2a1a';
    context.fillRect(barX, barY, barW, 10);
    context.fillStyle = '#7ddb6a';
    context.fillRect(barX, barY, barW * Math.min(1, state.distance / ESCAPE_DISTANCE), 10);
    const turkeyPos = barX + barW * Math.min(1, state.distance / ESCAPE_DISTANCE);
    context.fillStyle = '#ffd94d';
    context.beginPath(); context.arc(turkeyPos, barY + 5, 9, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#8a5230';
    context.beginPath(); context.arc(turkeyPos, barY + 5, 4, 0, Math.PI * 2); context.fill();
    text('YOU', turkeyPos, barY - 10, 13, '#ffd94d', 'center', true);
    context.fillStyle = 'rgba(32, 18, 12, 0.7)';
    context.fillRect(barX - 4, barY + 20, 52, 20);
    context.fillRect(barX + barW - 118, barY + 20, 122, 20);
    text('FARM', barX, barY + 34, 14, PALETTE.muted, 'left', true);
    text('FREEDOM GATE', barX + barW, barY + 34, 14, '#ffd94d', 'right', true);
    // Farmer danger meter, bottom-left.
    const danger = 1 - (state.farmerGap - 26) / (210 - 26);
    text('FARMER', 22, FIELD.height - 52, 18, state.spotted ? '#ff5347' : PALETTE.text, 'left', true);
    context.fillStyle = 'rgba(32, 18, 12, 0.55)';
    context.fillRect(22, FIELD.height - 44, 220, 16);
    context.fillStyle = state.spotted ? '#ff5347' : '#f2a93b';
    context.fillRect(22, FIELD.height - 44, 220 * Math.max(0, Math.min(1, danger)), 16);
    text(state.spotted ? 'SPOTTED! RUN!' : state.farmerSearching > 0 ? 'SEARCHING…' : 'CHASING', 252, FIELD.height - 30, 18, state.spotted ? '#ff5347' : PALETTE.text, 'left', true);
    // Dash cooldown, bottom-right.
    const dashReady = state.turkey.dashCooldown <= 0;
    text(dashReady ? 'DASH READY  [Shift]' : `DASH ${state.turkey.dashCooldown.toFixed(1)}s`, FIELD.width - 22, FIELD.height - 30, 18, dashReady ? '#7ddb6a' : PALETTE.muted, 'right', true);
    if (best > 0) text(`BEST ${best}`, FIELD.width - 22, FIELD.height - 58, 16, PALETTE.muted, 'right');
    // Centre banner (stage change, stumble, run). Measure with the
    // banner's own font, or the pill comes out too narrow for the text.
    if (state.bannerTimer > 0 && state.banner) {
      context.font = `700 28px ${FONT}`;
      context.fillStyle = 'rgba(32, 18, 12, 0.72)';
      const bw = context.measureText(state.banner).width + 60;
      context.fillRect(FIELD.width / 2 - bw / 2, 150, bw, 52);
      text(state.banner, FIELD.width / 2, 186, 28, '#ffd94d', 'center', true);
    }
    if (state.spotted) {
      context.strokeStyle = 'rgba(255, 83, 71, 0.85)';
      context.lineWidth = 10;
      context.strokeRect(5, 5, FIELD.width - 10, FIELD.height - 10);
    }
  }

  function drawPanel(title, lines, prompt, accent = '#f2a93b') {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, accent, 'center', true);
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1a0f08';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 10 * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state, screen);
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE RUN', [
        'Thanksgiving is coming. The farmer is coming faster.',
        'Run 1,200 m: farmyard, barn, kitchen — out the Freedom Gate.',
        'Jump fences  [Space / Up / click left]',
        'Slide under lines and knives  [Down]',
        'Dash through gaps  [Shift / click right]  ·  Hide in bushes  [slide]',
        'Corn +10  ·  Golden corn +25  ·  Stumbles let the farmer lunge closer',
        best > 0 ? `Best score: ${best}` : 'No turkey has escaped yet. Be the first.',
      ], 'Press Space or click to run', '#ffd94d');
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits. The oven stays lit.', 'Your turkey is catching its breath.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT FOR DINNER', [
        `Score ${Math.floor(state.score)}  ·  Distance ${Math.floor(state.distance)} m of 1,200 m`,
        `Corn eaten: ${state.corns}  ·  Dodges: ${state.dodges}  ·  Hides: ${state.hides}`,
        best > 0 ? `Best score: ${best}` : '',
        'The farmer is already sharpening the carving knife.',
      ], 'Press Space or click to run again', '#ff5347');
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel('ESCAPED!', [
        `Score ${Math.floor(state.score)}  ·  Full 1,200 m run`,
        `Corn eaten: ${state.corns}  ·  Dodges: ${state.dodges}  ·  Hides: ${state.hides}`,
        best > 0 ? `Best score: ${best}` : '',
        'The turkey is free — and Thanksgiving is cancelled.',
      ], 'Press Space or click to run again', '#7ddb6a');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
