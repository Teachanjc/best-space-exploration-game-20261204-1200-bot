import { makeRng } from './random.js';
import {
  WORLD, WORLD_CX, WORLD_CY, STAR_R, PLANET_DEFS,
  ASTEROID_COUNT, DRONE_COUNT, CANISTER_COUNT,
} from './config.js';

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const star = { x: WORLD_CX, y: WORLD_CY, r: STAR_R };
  const planets = PLANET_DEFS.map((def, i) => {
    const angle = (i / PLANET_DEFS.length) * Math.PI * 2 + rng.range(-0.3, 0.3);
    return {
      name: def.name,
      color: def.color,
      glow: def.glow,
      r: def.r,
      orbit: def.orbit,
      ring: def.ring,
      angle,
      speed: (rng.range(0.008, 0.02) * (rng.next() < 0.5 ? 1 : -1)),
      charted: false,
      scan: 0,
      x: 0,
      y: 0,
    };
  });
  const placePlanets = () => {
    for (const p of planets) {
      p.x = WORLD_CX + Math.cos(p.angle) * p.orbit;
      p.y = WORLD_CY + Math.sin(p.angle) * p.orbit;
    }
  };
  placePlanets();
  const farFromAll = (x, y, min) => {
    if (dist(x, y, star.x, star.y) < star.r + min) return false;
    for (const p of planets) {
      if (dist(x, y, p.x, p.y) < p.r + min) return false;
    }
    return true;
  };
  const scatter = (min, tries) => {
    for (let i = 0; i < tries; i++) {
      const x = rng.range(220, WORLD - 220);
      const y = rng.range(220, WORLD - 220);
      if (farFromAll(x, y, min)) return { x, y };
    }
    return { x: rng.range(400, WORLD - 400), y: rng.range(400, WORLD - 400) };
  };
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const p = scatter(70, 40);
    asteroids.push({
      x: p.x,
      y: p.y,
      r: rng.range(12, 30),
      vx: rng.range(-14, 14),
      vy: rng.range(-14, 14),
      rot: rng.angle(),
      spin: rng.range(-0.6, 0.6),
      hp: 2,
      shade: rng.range(0.55, 1),
    });
  }
  const relics = [];
  for (let i = 0; i < 3; i++) {
    const p = scatter(160, 60);
    relics.push({ x: p.x, y: p.y, taken: false, scan: 0, pulse: rng.angle(), id: i });
  }
  const drones = [];
  for (let i = 0; i < DRONE_COUNT; i++) {
    const p = scatter(120, 40);
    drones.push({
      x: p.x, y: p.y, vx: 0, vy: 0, angle: rng.angle(),
      hp: 2, fire: rng.range(1, 3), alive: true, wander: rng.angle(),
    });
  }
  const canisters = [];
  for (let i = 0; i < CANISTER_COUNT; i++) {
    const p = scatter(90, 40);
    canisters.push({ x: p.x, y: p.y, taken: false, bob: rng.angle() });
  }
  const stationAngle = rng.angle();
  const station = {
    x: WORLD_CX + Math.cos(stationAngle) * 950,
    y: WORLD_CY + Math.sin(stationAngle) * 950,
    r: 46,
    angle: 0,
  };
  const gate = { x: WORLD - 320, y: 320, r: 90, active: false, spin: 0 };
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 0 ? 260 : layer === 1 ? 160 : 90;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, WORLD),
        y: rng.range(0, WORLD),
        layer,
        size: layer === 0 ? rng.range(0.6, 1.4) : layer === 1 ? rng.range(1.2, 2.2) : rng.range(1.8, 3),
        tw: rng.range(0, Math.PI * 2),
      });
    }
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    const p = scatter(300, 30);
    nebulae.push({
      x: p.x, y: p.y, r: rng.range(320, 640),
      color: rng.pick(['63, 94, 180', '140, 70, 180', '40, 140, 120', '180, 80, 90']),
      a: rng.range(0.05, 0.11),
    });
  }
  const spawn = { x: WORLD_CX, y: WORLD_CY - 620 };
  return {
    seed, star, planets, asteroids, relics, drones, canisters,
    station, gate, stars, nebulae, spawn, placePlanets,
  };
}

export function planetPos(p) {
  return { x: WORLD_CX + Math.cos(p.angle) * p.orbit, y: WORLD_CY + Math.sin(p.angle) * p.orbit };
}
