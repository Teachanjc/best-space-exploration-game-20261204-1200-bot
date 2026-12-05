import { buildWorld, planetPos } from './world.js';
import { initInput, keyDown, keyPressed, endFrameInput, thrustVector, setKey } from './input.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';
import { drawWorld, drawHUD, drawTitle, drawHowto, drawPause, drawEnd } from './render.js';
import {
  VIEW_W, VIEW_H, WORLD, SHIP_ACCEL, SHIP_MAX_SPEED, SHIP_DRAG, SHIP_RADIUS,
  FIRE_COOLDOWN, BULLET_SPEED, BULLET_LIFE, FUEL_MAX, HULL_MAX, FUEL_DRAIN,
  FIRE_FUEL, SCAN_TIME, RELIC_TIME, SCAN_RANGE, RELIC_RANGE, DOCK_RANGE,
  GATE_RANGE, REFUEL_COST, REPAIR_COST, ORE_VALUE, DRONE_VALUE,
  PLANET_SCORE, RELIC_SCORE,
} from './config.js';
import { hashSeed } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = hashSeed(params.get('seed') || String((Math.random() * 1e9) | 0));

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function bestScore() {
  try {
    return Number(localStorage.getItem('astral-cartographer-best') || 0);
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem('astral-cartographer-best', String(v));
  } catch {
    return;
  }
}

function newGame(seed) {
  const world = buildWorld(seed);
  const ship = {
    x: world.spawn.x,
    y: world.spawn.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    credits: 40,
    thrusting: false,
  };
  return {
    world,
    ship,
    mode: 'title',
    time: 0,
    elapsed: 0,
    score: 0,
    kills: 0,
    oreCollected: 0,
    bullets: [],
    enemyBullets: [],
    pickups: [],
    particles: [],
    messages: [],
    cam: { x: 0, y: 0 },
    fireTimer: 0,
    scanTarget: null,
    prompt: null,
    stranded: 0,
    overReason: '',
    best: bestScore(),
    seed,
  };
}

let G = newGame(SEED);

function addMessage(text, color) {
  G.messages.push({ text, color: color || '#ffffff', life: 3.2 });
  if (G.messages.length > 4) G.messages.shift();
}

function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    G.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.5,
      max: 1,
      size: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

function updateCamera(dt) {
  const tx = clamp(G.ship.x - VIEW_W / 2, 0, WORLD - VIEW_W);
  const ty = clamp(G.ship.y - VIEW_H / 2, 0, WORLD - VIEW_H);
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5);
}

function fireBullet() {
  const sh = G.ship;
  G.bullets.push({
    x: sh.x + Math.cos(sh.angle) * 20,
    y: sh.y + Math.sin(sh.angle) * 20,
    vx: Math.cos(sh.angle) * BULLET_SPEED + sh.vx,
    vy: Math.sin(sh.angle) * BULLET_SPEED + sh.vy,
    life: BULLET_LIFE,
  });
  sh.fuel = Math.max(0, sh.fuel - FIRE_FUEL);
  sfx.shoot();
}

function endGame(won, reason) {
  G.mode = won ? 'win' : 'over';
  G.overReason = reason || '';
  if (G.score > G.best) {
    G.best = G.score;
    saveBest(G.score);
  }
  if (won) sfx.win();
  else sfx.lose();
}

function updatePlay(dt) {
  const sh = G.ship;
  const w = G.world;
  G.elapsed += dt;
  w.gate.spin += dt * 0.6;
  w.station.angle += dt * 0.15;
  for (const p of w.planets) {
    p.angle += p.speed * dt;
    const pos = planetPos(p);
    p.x = pos.x;
    p.y = pos.y;
  }
  for (const a of w.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 60) { a.x = 60; a.vx = Math.abs(a.vx); }
    if (a.x > WORLD - 60) { a.x = WORLD - 60; a.vx = -Math.abs(a.vx); }
    if (a.y < 60) { a.y = 60; a.vy = Math.abs(a.vy); }
    if (a.y > WORLD - 60) { a.y = WORLD - 60; a.vy = -Math.abs(a.vy); }
  }
  const tv = thrustVector();
  sh.thrusting = (tv.x !== 0 || tv.y !== 0) && sh.fuel > 0;
  if (sh.thrusting) {
    sh.vx += tv.x * SHIP_ACCEL * dt;
    sh.vy += tv.y * SHIP_ACCEL * dt;
    sh.fuel = Math.max(0, sh.fuel - FUEL_DRAIN * dt);
    const sp = Math.hypot(sh.vx, sh.vy);
    if (sp > 8) sh.angle = Math.atan2(sh.vy, sh.vx);
    if (Math.random() < dt * 30) {
      G.particles.push({
        x: sh.x - Math.cos(sh.angle) * 14,
        y: sh.y - Math.sin(sh.angle) * 14,
        vx: -Math.cos(sh.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(sh.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.3, max: 0.3, size: 2, color: '#ffb347',
      });
    }
  }
  const drag = Math.exp(-SHIP_DRAG * dt);
  sh.vx *= drag;
  sh.vy *= drag;
  const spd = Math.hypot(sh.vx, sh.vy);
  if (spd > SHIP_MAX_SPEED) {
    sh.vx = (sh.vx / spd) * SHIP_MAX_SPEED;
    sh.vy = (sh.vy / spd) * SHIP_MAX_SPEED;
  }
  sh.x = clamp(sh.x + sh.vx * dt, 30, WORLD - 30);
  sh.y = clamp(sh.y + sh.vy * dt, 30, WORLD - 30);
  if (sh.x === 30 || sh.x === WORLD - 30) sh.vx = 0;
  if (sh.y === 30 || sh.y === WORLD - 30) sh.vy = 0;
  G.fireTimer -= dt;
  if (keyDown(' ') && G.fireTimer <= 0 && sh.fuel > 0) {
    fireBullet();
    G.fireTimer = FIRE_COOLDOWN;
  }
  for (const b of G.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  G.bullets = G.bullets.filter((b) => b.life > 0 && b.x > 0 && b.x < WORLD && b.y > 0 && b.y < WORLD);
  for (const b of G.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  G.enemyBullets = G.enemyBullets.filter((b) => b.life > 0 && b.x > 0 && b.x < WORLD && b.y > 0 && b.y < WORLD);
  for (const p of G.pickups) {
    p.rot += dt * 4;
    const d = dist(p.x, p.y, sh.x, sh.y);
    if (d < 110) {
      p.x += ((sh.x - p.x) / d) * 260 * dt;
      p.y += ((sh.y - p.y) / d) * 260 * dt;
    }
    if (d < 26) {
      p.taken = true;
      sh.credits += ORE_VALUE;
      G.oreCollected += 1;
      G.score += 10;
      sfx.pickup();
      addMessage(`+${ORE_VALUE} credits — ore recovered`, '#ffd76a');
    }
  }
  G.pickups = G.pickups.filter((p) => !p.taken);
  for (const pt of G.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  G.particles = G.particles.filter((pt) => pt.life > 0);
  for (const m of G.messages) m.life -= dt;
  G.messages = G.messages.filter((m) => m.life > 0);
  const starD = dist(sh.x, sh.y, w.star.x, w.star.y);
  if (starD < w.star.r + SHIP_RADIUS + 6) {
    sh.hull -= 40 * dt;
    if (Math.random() < dt * 4) sfx.alarm();
    addMessage('WARNING — stellar corona burning the hull!', '#ff8a7a');
  }
  for (const a of w.asteroids) {
    const d = dist(sh.x, sh.y, a.x, a.y);
    if (d < a.r + SHIP_RADIUS) {
      const push = (a.r + SHIP_RADIUS - d) || 1;
      const nx = (sh.x - a.x) / (d || 1);
      const ny = (sh.y - a.y) / (d || 1);
      sh.x += nx * push;
      sh.y += ny * push;
      sh.vx = nx * 120;
      sh.vy = ny * 120;
      sh.hull -= 12;
      sfx.hit();
      burst(sh.x, sh.y, '#ffb347', 10, 160);
      addMessage('Hull breach — asteroid impact! −12 hull', '#ff8a7a');
    }
    for (const b of G.bullets) {
      if (dist(b.x, b.y, a.x, a.y) < a.r + 5) {
        b.life = 0;
        a.hp -= 1;
        burst(b.x, b.y, '#c9a37a', 6, 120);
        if (a.hp <= 0) {
          a.hp = 99;
          a.x = -9999;
          a.y = -9999;
          for (let i = 0; i < 3; i++) {
            G.pickups.push({
              x: b.x + (Math.random() - 0.5) * 30,
              y: b.y + (Math.random() - 0.5) * 30,
              rot: Math.random() * 3,
              taken: false,
            });
          }
          sfx.boom();
          burst(b.x, b.y, '#c9a37a', 16, 220);
        }
      }
    }
  }
  for (const d of w.drones) {
    if (!d.alive) continue;
    const dd = dist(d.x, d.y, sh.x, sh.y);
    if (dd < 560) {
      const ang = Math.atan2(sh.y - d.y, sh.x - d.x);
      d.angle = ang;
      d.vx += Math.cos(ang) * 130 * dt;
      d.vy += Math.sin(ang) * 130 * dt;
      d.fire -= dt;
      if (d.fire <= 0 && dd < 420) {
        d.fire = 1.6 + Math.random() * 0.8;
        G.enemyBullets.push({
          x: d.x + Math.cos(ang) * 16,
          y: d.y + Math.sin(ang) * 16,
          vx: Math.cos(ang) * 260,
          vy: Math.sin(ang) * 260,
          life: 2.2,
        });
        sfx.shoot();
      }
    } else {
      d.wander += (Math.random() - 0.5) * dt * 2;
      d.vx += Math.cos(d.wander) * 40 * dt;
      d.vy += Math.sin(d.wander) * 40 * dt;
    }
    const dsp = Math.hypot(d.vx, d.vy);
    if (dsp > 150) {
      d.vx = (d.vx / dsp) * 150;
      d.vy = (d.vy / dsp) * 150;
    }
    d.x = clamp(d.x + d.vx * dt, 30, WORLD - 30);
    d.y = clamp(d.y + d.vy * dt, 30, WORLD - 30);
    if (dist(d.x, d.y, sh.x, sh.y) < SHIP_RADIUS + 14) {
      d.alive = false;
      sh.hull -= 15;
      sfx.boom();
      burst(d.x, d.y, '#ff5d6e', 18, 240);
      addMessage('Pirate drone rammed you! −15 hull', '#ff8a7a');
    }
    for (const b of G.bullets) {
      if (b.life > 0 && dist(b.x, b.y, d.x, d.y) < 18) {
        b.life = 0;
        d.hp -= 1;
        burst(b.x, b.y, '#ff8a96', 6, 140);
        if (d.hp <= 0) {
          d.alive = false;
          sh.credits += DRONE_VALUE;
          G.kills += 1;
          G.score += 25;
          sfx.boom();
          burst(d.x, d.y, '#ff5d6e', 20, 260);
          addMessage(`Pirate drone destroyed! +${DRONE_VALUE} credits`, '#ffd76a');
        }
      }
    }
  }
  for (const b of G.enemyBullets) {
    if (b.life > 0 && dist(b.x, b.y, sh.x, sh.y) < SHIP_RADIUS + 4) {
      b.life = 0;
      sh.hull -= 8;
      sfx.hit();
      burst(sh.x, sh.y, '#ff7b8a', 8, 150);
      addMessage('Hit by pirate fire! −8 hull', '#ff8a7a');
    }
  }
  for (const c of w.canisters) {
    if (c.taken) continue;
    if (dist(c.x, c.y, sh.x, sh.y) < SHIP_RADIUS + 22) {
      c.taken = true;
      sh.fuel = Math.min(FUEL_MAX, sh.fuel + 30);
      sfx.pickup();
      addMessage('+30 fuel — canister recovered', '#37d67a');
    }
  }
  let nearPlanet = null;
  for (const p of w.planets) {
    if (!p.charted && dist(sh.x, sh.y, p.x, p.y) < p.r + SCAN_RANGE) nearPlanet = p;
  }
  let nearRelic = null;
  for (const r of w.relics) {
    if (!r.taken && dist(sh.x, sh.y, r.x, r.y) < RELIC_RANGE + 40) nearRelic = r;
  }
  const nearStation = dist(sh.x, sh.y, w.station.x, w.station.y) < DOCK_RANGE;
  G.scanTarget = null;
  G.prompt = null;
  if (nearPlanet) {
    G.prompt = `Hold E — scan ${nearPlanet.name}`;
    if (keyDown('e')) {
      G.scanTarget = { kind: 'planet', obj: nearPlanet };
      nearPlanet.scan += dt;
      if (Math.random() < dt * 6) sfx.scan();
      if (nearPlanet.scan >= SCAN_TIME) {
        nearPlanet.charted = true;
        G.score += PLANET_SCORE;
        sfx.relic();
        addMessage(`${nearPlanet.name} charted! +${PLANET_SCORE} score`, '#8dff9e');
        checkGate();
      }
    } else {
      nearPlanet.scan = Math.max(0, nearPlanet.scan - dt * 2);
    }
  }
  if (nearRelic) {
    G.prompt = 'Hold E — recover the relic';
    if (keyDown('e')) {
      G.scanTarget = { kind: 'relic', obj: nearRelic };
      nearRelic.scan += dt;
      if (nearRelic.scan >= RELIC_TIME) {
        nearRelic.taken = true;
        G.score += RELIC_SCORE;
        sfx.relic();
        addMessage(`Relic recovered! +${RELIC_SCORE} score`, '#ffd76a');
        checkGate();
      }
    } else {
      nearRelic.scan = Math.max(0, nearRelic.scan - dt * 2);
    }
  }
  if (nearStation) {
    const needFuel = sh.fuel < FUEL_MAX;
    const needRepair = sh.hull < HULL_MAX;
    if (needFuel || needRepair) {
      G.prompt = `Hold E — dock: refuel ${REFUEL_COST}cr / repair ${REPAIR_COST}cr`;
      if (keyDown('e')) {
        if (needFuel && sh.credits >= REFUEL_COST) {
          sh.credits -= REFUEL_COST;
          sh.fuel = FUEL_MAX;
          sfx.dock();
          addMessage('Tanks full. Safe travels, cartographer.', '#9fd8ff');
        } else if (needRepair && sh.credits >= REPAIR_COST) {
          sh.credits -= REPAIR_COST;
          sh.hull = HULL_MAX;
          sfx.dock();
          addMessage('Hull patched to full.', '#9fd8ff');
        } else if (sh.credits < REFUEL_COST && sh.credits < REPAIR_COST) {
          addMessage('Not enough credits to dock — mine asteroids for ore.', '#ff8a7a');
        }
      }
    } else {
      G.prompt = 'Haven Station — tanks full, hull sound';
    }
  }
  if (w.gate.active && dist(sh.x, sh.y, w.gate.x, w.gate.y) < GATE_RANGE) {
    G.score += 200;
    endGame(true);
    return;
  }
  if (sh.hull <= 0) {
    burst(sh.x, sh.y, '#ff8a7a', 40, 320);
    endGame(false, 'Your ship was destroyed. The charts were lost with her.');
    return;
  }
  if (sh.fuel <= 0 && Math.hypot(sh.vx, sh.vy) < 12) {
    G.stranded += dt;
    if (G.stranded > 5) {
      endGame(false, 'Out of fuel, adrift in the dark. No rescue came.');
      return;
    }
  } else {
    G.stranded = 0;
  }
  updateCamera(dt);
}

function checkGate() {
  const charted = G.world.planets.filter((p) => p.charted).length;
  const relics = G.world.relics.filter((r) => r.taken).length;
  if (charted >= 6 && relics >= 3 && !G.world.gate.active) {
    G.world.gate.active = true;
    sfx.win();
    addMessage('SURVEY COMPLETE — the jump gate is open. Fly home!', '#7dffd4');
  }
}

function draw() {
  if (G.mode === 'title') drawTitle(ctx, G);
  else if (G.mode === 'howto') drawHowto(ctx, G);
  else if (G.mode === 'pause') {
    drawWorld(ctx, G);
    drawHUD(ctx, G);
    drawPause(ctx);
  } else if (G.mode === 'win' || G.mode === 'over') {
    drawWorld(ctx, G);
    drawHUD(ctx, G);
    drawEnd(ctx, G, G.mode === 'win');
  } else {
    drawWorld(ctx, G);
    drawHUD(ctx, G);
  }
}

function startGame() {
  G = newGame(SEED);
  G.mode = 'play';
  G.cam.x = clamp(G.ship.x - VIEW_W / 2, 0, WORLD - VIEW_W);
  G.cam.y = clamp(G.ship.y - VIEW_H / 2, 0, WORLD - VIEW_H);
  addMessage('Survey the system: chart 6 planets, recover 3 relics.', '#9fd4ff');
  addMessage('Follow the minimap — gold diamonds are relics.', '#9fd4ff');
}

function step(dt) {
  G.time += dt;
  if (G.mode === 'play') updatePlay(dt);
  draw();
  endFrameInput();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  if (!SHOT) requestAnimationFrame(loop);
}

initInput();
window.addEventListener('keydown', (e) => {
  unlockAudio();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm' && keyPressed('m')) toggleMute();
  if (G.mode === 'title') {
    if (k === 'Enter') startGame();
    else if (k === 'h') G.mode = 'howto';
  } else if (G.mode === 'howto') {
    if (k === 'Enter') startGame();
    else if (k === 'Escape') G.mode = 'title';
  } else if (G.mode === 'play') {
    if (k === 'p' || k === 'Escape') G.mode = 'pause';
  } else if (G.mode === 'pause') {
    if (k === 'p' || k === 'Enter' || k === 'Escape') G.mode = 'play';
    else if (k === 'r') startGame();
  } else if (G.mode === 'win' || G.mode === 'over') {
    if (k === 'r' || k === 'Enter') startGame();
  }
});

window.__game = {
  get state() {
    return {
      mode: G.mode,
      score: G.score,
      fuel: G.ship.fuel,
      hull: G.ship.hull,
      credits: G.ship.credits,
      charted: G.world.planets.filter((p) => p.charted).length,
      relics: G.world.relics.filter((r) => r.taken).length,
      gateActive: G.world.gate.active,
      x: G.ship.x,
      y: G.ship.y,
    };
  },
  start: startGame,
  setKey,
  warpToPlanet(i) {
    const p = G.world.planets[i];
    G.ship.x = p.x - p.r - 60;
    G.ship.y = p.y;
    G.ship.vx = 0;
    G.ship.vy = 0;
  },
  warpToRelic(i) {
    const r = G.world.relics[i];
    G.ship.x = r.x - 30;
    G.ship.y = r.y;
    G.ship.vx = 0;
    G.ship.vy = 0;
  },
  warpToGate() {
    G.ship.x = G.world.gate.x;
    G.ship.y = G.world.gate.y;
    G.ship.vx = 0;
    G.ship.vy = 0;
  },
  step: (n) => {
    for (let i = 0; i < n; i++) step(1 / 60);
  },
};

if (SHOT === 'start') {
  G.mode = 'title';
  G.time = 2.4;
  draw();
} else if (SHOT === 'howto') {
  G.mode = 'howto';
  G.time = 1.2;
  draw();
} else if (SHOT === 'play') {
  startGame();
  const sh = G.ship;
  const p = G.world.planets[1];
  sh.x = p.x - p.r - 130;
  sh.y = p.y + 40;
  sh.angle = 0.4;
  const d = G.world.drones.find((dr) => dr.alive);
  if (d) {
    d.x = sh.x + 260;
    d.y = sh.y - 120;
  }
  setKey('d', true);
  setKey('w', true);
  for (let i = 0; i < 150; i++) step(1 / 60);
  setKey('d', false);
  setKey('w', false);
  setKey(' ', true);
  for (let i = 0; i < 30; i++) step(1 / 60);
  setKey(' ', false);
  draw();
} else if (SHOT === 'win') {
  startGame();
  for (const p of G.world.planets) p.charted = true;
  for (const r of G.world.relics) r.taken = true;
  G.world.gate.active = true;
  G.score = 940;
  G.kills = 3;
  G.oreCollected = 9;
  G.elapsed = 487;
  G.ship.credits = 128;
  G.ship.fuel = 61;
  G.ship.hull = 74;
  G.mode = 'win';
  G.time = 3;
  G.cam.x = clamp(G.ship.x - VIEW_W / 2, 0, WORLD - VIEW_W);
  G.cam.y = clamp(G.ship.y - VIEW_H / 2, 0, WORLD - VIEW_H);
  draw();
} else {
  requestAnimationFrame(loop);
}
