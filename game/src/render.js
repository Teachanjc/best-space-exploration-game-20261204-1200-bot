import { VIEW_W, VIEW_H, WORLD } from './config.js';

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight, font) {
  ctx.font = `${weight || 400} ${size}px ${font || "'Segoe UI', system-ui, sans-serif"}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, w * clamp(frac, 0, 1), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawShipShape(ctx, x, y, angle, flame, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flame > 0) {
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - 14 - flame * 14, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fillStyle = flame > 0.6 ? '#ffb347' : '#ff7b2f';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fillStyle = color || '#dfe8ff';
  ctx.fill();
  ctx.strokeStyle = '#7fa8ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#7fd4ff';
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, p, cam) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  if (x < -p.r - 140 || x > VIEW_W + p.r + 140 || y < -p.r - 140 || y > VIEW_H + p.r + 140) return;
  const g = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.4, p.r * 0.1, x, y, p.r * 1.15);
  g.addColorStop(0, p.glow);
  g.addColorStop(0.45, p.color);
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.strokeStyle = p.charted ? '#8dff9e' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = p.charted ? 2.5 : 1;
  ctx.stroke();
  if (p.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.42, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220,225,255,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x - p.r * 0.3, y - p.r * 0.35, p.r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  text(ctx, p.name, x, y - p.r - 18, 13, p.charted ? '#8dff9e' : '#cfd8ff', 'center', 600);
  if (p.charted) text(ctx, 'CHARTED', x, y + p.r + 16, 11, '#8dff9e', 'center', 600);
}

function drawAsteroid(ctx, a, cam) {
  const x = a.x - cam.x;
  const y = a.y - cam.y;
  if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const rr = a.r * (0.78 + 0.28 * Math.abs(Math.sin(i * 2.7 + a.shade * 9)));
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = `rgb(${Math.floor(120 * a.shade)},${Math.floor(110 * a.shade)},${Math.floor(105 * a.shade)})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawWorld(ctx, G) {
  const cam = G.cam;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of G.world.nebulae) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -n.r || x > VIEW_W + n.r || y < -n.r || y > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, `rgba(${n.color},${n.a})`);
    g.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of G.world.stars) {
    const par = s.layer === 0 ? 0.25 : s.layer === 1 ? 0.5 : 0.8;
    const x = ((s.x - cam.x * par) % VIEW_W + VIEW_W) % VIEW_W;
    const y = ((s.y - cam.y * par) % VIEW_H + VIEW_H) % VIEW_H;
    const tw = 0.5 + 0.5 * Math.sin(G.time * 1.5 + s.tw);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw})`;
    ctx.fillRect(x, y, s.size, s.size);
  }
  const st = G.world.star;
  const sx = st.x - cam.x;
  const sy = st.y - cam.y;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, st.r * 2.4);
  sg.addColorStop(0, 'rgba(255,214,120,0.85)');
  sg.addColorStop(0.35, 'rgba(255,150,60,0.28)');
  sg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - st.r * 2.4, sy - st.r * 2.4, st.r * 4.8, st.r * 4.8);
  ctx.beginPath();
  ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
  const cg = ctx.createRadialGradient(sx - st.r * 0.3, sy - st.r * 0.3, st.r * 0.2, sx, sy, st.r);
  cg.addColorStop(0, '#fff3c4');
  cg.addColorStop(0.6, '#ffb347');
  cg.addColorStop(1, '#ff7b2f');
  ctx.fillStyle = cg;
  ctx.fill();
  text(ctx, 'SOL PRIME', sx, sy - st.r - 18, 13, '#ffd98a', 'center', 600);
  for (const p of G.world.planets) drawPlanet(ctx, p, cam);
  const gt = G.world.gate;
  const gx = gt.x - cam.x;
  const gy = gt.y - cam.y;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(gt.spin);
  ctx.beginPath();
  ctx.arc(0, 0, gt.r, 0, Math.PI * 2);
  ctx.strokeStyle = gt.active ? '#7dffd4' : 'rgba(140,160,255,0.4)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, gt.r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = gt.active ? 'rgba(125,255,212,0.6)' : 'rgba(140,160,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * gt.r, Math.sin(a) * gt.r, 5, 0, Math.PI * 2);
    ctx.fillStyle = gt.active ? '#7dffd4' : '#5a6bb0';
    ctx.fill();
  }
  ctx.restore();
  if (gt.active) {
    const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gt.r * 0.7);
    gg.addColorStop(0, 'rgba(125,255,212,0.35)');
    gg.addColorStop(1, 'rgba(125,255,212,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(gx, gy, gt.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, gt.active ? 'JUMP GATE — OPEN' : 'JUMP GATE — LOCKED', gx, gy - gt.r - 18, 13, gt.active ? '#7dffd4' : '#8b96c9', 'center', 600);
  const stn = G.world.station;
  const stx = stn.x - cam.x;
  const sty = stn.y - cam.y;
  ctx.save();
  ctx.translate(stx, sty);
  ctx.rotate(stn.angle);
  ctx.fillStyle = '#2a3352';
  ctx.fillRect(-34, -12, 68, 24);
  ctx.fillStyle = '#3d4a75';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fa3d9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(-34, 0);
  ctx.moveTo(34, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'HAVEN STATION', stx, sty - 62, 13, '#9fd8ff', 'center', 600);
  text(ctx, 'Dock: E — refuel / repair', stx, sty + 62, 11, '#7c8ab5', 'center');
  for (const r of G.world.relics) {
    if (r.taken) continue;
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    const pulse = 1 + 0.18 * Math.sin(G.time * 3 + r.pulse);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(G.time * 0.8 + r.pulse);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,215,106,0.25)';
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, 26 + 6 * Math.sin(G.time * 3 + r.pulse), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,215,106,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, 'ANOMALY', x, y - 34, 11, '#ffd76a', 'center', 600);
  }
  for (const c of G.world.canisters) {
    if (c.taken) continue;
    const x = c.x - cam.x;
    const y = c.y - cam.y + Math.sin(G.time * 2 + c.bob) * 3;
    ctx.fillStyle = '#37d67a';
    roundRect(ctx, x - 7, y - 10, 14, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#0b3d22';
    ctx.fillRect(x - 7, y - 3, 14, 3);
    text(ctx, 'FUEL', x, y - 20, 10, '#37d67a', 'center', 600);
  }
  for (const a of G.world.asteroids) drawAsteroid(ctx, a, cam);
  for (const d of G.world.drones) {
    if (!d.alive) continue;
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.angle);
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fillStyle = '#c94f5e';
    ctx.fill();
    ctx.strokeStyle = '#ff8a96';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,90,110,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (const p of G.pickups) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  for (const b of G.bullets) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#9fe8ff';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of G.enemyBullets) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#ff7b8a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pt of G.particles) {
    const x = pt.x - cam.x;
    const y = pt.y - cam.y;
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(x, y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sh = G.ship;
  drawShipShape(ctx, sh.x - cam.x, sh.y - cam.y, sh.angle, sh.thrusting ? 1 : 0);
  if (G.scanTarget) {
    const t = G.scanTarget;
    const frac = t.kind === 'planet' ? t.obj.scan / 1.6 : t.obj.scan / 1.0;
    const x = sh.x - cam.x;
    const y = sh.y - cam.y;
    ctx.beginPath();
    ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(frac, 0, 1));
    ctx.strokeStyle = t.kind === 'planet' ? '#8dff9e' : '#ffd76a';
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, t.kind === 'planet' ? 'SCANNING…' : 'RECOVERING…', x, y - 48, 12, '#ffffff', 'center', 600);
  }
  if (G.prompt) {
    const x = sh.x - cam.x;
    const y = sh.y - cam.y;
    text(ctx, G.prompt, x, y - 56, 13, '#ffffff', 'center', 600);
  }
}

export function drawHUD(ctx, G) {
  const sh = G.ship;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, 12, 12, 400, 66, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'FUEL', 26, 30, 12, '#9fb4e8', 'left', 600);
  bar(ctx, 76, 22, 150, 14, sh.fuel / 100, sh.fuel < 25 ? '#ff5d5d' : '#37d67a');
  text(ctx, `${Math.ceil(sh.fuel)}`, 234, 30, 12, '#ffffff', 'left', 600);
  text(ctx, 'HULL', 26, 56, 12, '#9fb4e8', 'left', 600);
  bar(ctx, 76, 48, 150, 14, sh.hull / 100, sh.hull < 30 ? '#ff5d5d' : '#7fa8ff');
  text(ctx, `${Math.ceil(sh.hull)}`, 234, 56, 12, '#ffffff', 'left', 600);
  text(ctx, `CREDITS  ${sh.credits}`, 268, 30, 13, '#ffd76a', 'left', 700);
  text(ctx, `SCORE  ${G.score}`, 268, 56, 13, '#ffffff', 'left', 700);
  const charted = G.world.planets.filter((p) => p.charted).length;
  const relics = G.world.relics.filter((r) => r.taken).length;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, VIEW_W - 272, 12, 260, 92, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.3)';
  ctx.stroke();
  text(ctx, 'MISSION — CHART THE SYSTEM', VIEW_W - 258, 30, 12, '#9fd4ff', 'left', 700);
  text(ctx, `${charted >= 6 ? '✓' : '○'}  Chart planets   ${charted}/6`, VIEW_W - 258, 54, 13, charted >= 6 ? '#8dff9e' : '#dfe6ff', 'left', 600);
  text(ctx, `${relics >= 3 ? '✓' : '○'}  Recover relics   ${relics}/3`, VIEW_W - 258, 76, 13, relics >= 3 ? '#8dff9e' : '#dfe6ff', 'left', 600);
  text(ctx, `${G.world.gate.active ? '✓' : '○'}  Return to the jump gate`, VIEW_W - 258, 98, 13, G.world.gate.active ? '#8dff9e' : '#dfe6ff', 'left', 600);
  const ms = 176;
  const mx = VIEW_W - ms - 14;
  const my = VIEW_H - ms - 14;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, mx - 6, my - 6, ms + 12, ms + 12, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.35)';
  ctx.stroke();
  const sc = ms / WORLD;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(mx + G.world.star.x * sc, my + G.world.star.y * sc, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of G.world.planets) {
    ctx.fillStyle = p.charted ? '#8dff9e' : p.color;
    ctx.beginPath();
    ctx.arc(mx + p.x * sc, my + p.y * sc, p.charted ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(mx + G.world.station.x * sc - 2, my + G.world.station.y * sc - 2, 4, 4);
  ctx.strokeStyle = G.world.gate.active ? '#7dffd4' : '#5a6bb0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mx + G.world.gate.x * sc, my + G.world.gate.y * sc, 5, 0, Math.PI * 2);
  ctx.stroke();
  for (const r of G.world.relics) {
    if (r.taken) continue;
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(mx + r.x * sc - 2, my + r.y * sc - 2, 4, 4);
  }
  for (const d of G.world.drones) {
    if (!d.alive) continue;
    ctx.fillStyle = '#ff5d6e';
    ctx.beginPath();
    ctx.arc(mx + d.x * sc, my + d.y * sc, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + sh.x * sc, my + sh.y * sc, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(mx + sh.x * sc, my + sh.y * sc, 6, 0, Math.PI * 2);
  ctx.stroke();
  let yy = 118;
  for (const m of G.messages) {
    ctx.globalAlpha = clamp(m.life / 1.2, 0, 1);
    text(ctx, m.text, VIEW_W / 2, yy, 15, m.color || '#ffffff', 'center', 600);
    yy += 24;
  }
  ctx.globalAlpha = 1;
  text(ctx, 'WASD thrust   ·   SPACE fire   ·   E scan / dock   ·   P pause   ·   M mute', VIEW_W / 2, VIEW_H - 16, 12, '#7c8ab5', 'center');
  if (sh.fuel <= 0) {
    text(ctx, 'OUT OF FUEL — drift to Haven Station or a fuel canister', VIEW_W / 2, 132, 15, '#ff8a7a', 'center', 700);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,10,26,0.88)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of G.world.stars) {
    const x = (s.x % VIEW_W + VIEW_W) % VIEW_W;
    const y = (s.y % VIEW_H + VIEW_H) % VIEW_H;
    ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(G.time + s.tw))})`;
    ctx.fillRect(x, y, s.size, s.size);
  }
  const cx = VIEW_W / 2;
  drawShipShape(ctx, cx, 218, -Math.PI / 2 + Math.sin(G.time * 0.7) * 0.12, 0.7, '#e8f0ff');
  ctx.beginPath();
  ctx.arc(cx, 218, 74, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127,168,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'ASTRAL CARTOGRAPHER', cx, 330, 54, '#ffffff', 'center', 800);
  text(ctx, 'A  S P A C E  E X P L O R A T I O N  G A M E', cx, 372, 16, '#8fb4ff', 'center', 600);
  text(ctx, 'Chart six unmapped worlds. Recover three lost relics. Make it home through the jump gate.', cx, 412, 17, '#cfd8ff', 'center');
  panel(ctx, cx - 330, 452, 660, 150);
  text(ctx, 'WASD / ARROWS — thrust', cx, 480, 15, '#dfe6ff', 'center');
  text(ctx, 'SPACE — fire cannons      E — scan planet / recover relic / dock', cx, 508, 15, '#dfe6ff', 'center');
  text(ctx, 'P — pause      M — mute      R — restart', cx, 536, 15, '#dfe6ff', 'center');
  text(ctx, 'Fuel burns when you thrust. Mine asteroids for credits. Dock at Haven Station to refuel and repair.', cx, 572, 14, '#9fb4e8', 'center');
  const blink = 0.75 + 0.25 * Math.sin(G.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS  ENTER  TO  LAUNCH', cx, 652, 20, '#ffd76a', 'center', 700);
  ctx.globalAlpha = 1;
  text(ctx, 'H — HOW TO PLAY', cx, 690, 14, '#8fb4ff', 'center', 600);
  if (G.best > 0) text(ctx, `BEST SCORE  ${G.best}`, cx, 726, 14, '#8dff9e', 'center', 700);
}

export function drawHowto(ctx, G) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of G.world.stars) {
    const x = (s.x % VIEW_W + VIEW_W) % VIEW_W;
    const y = (s.y % VIEW_H + VIEW_H) % VIEW_H;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, s.size, s.size);
  }
  const cx = VIEW_W / 2;
  text(ctx, 'HOW TO PLAY', cx, 74, 38, '#ffffff', 'center', 800);
  text(ctx, 'You are the cartographer of the survey ship ASTRAEA, alone in an unmapped star system.', cx, 116, 16, '#cfd8ff', 'center');
  const rows = [
    ['YOUR MISSION', '#8fb4ff', [
      '1.  Chart all 6 planets — fly close, hold E until the scan ring completes.',
      '2.  Recover 3 relics — golden anomalies drift in deep space. Hold E beside one.',
      '3.  Return to the jump gate — it opens only when the survey is complete.',
    ]],
    ['FLYING & FIGHTING', '#8fb4ff', [
      'WASD or arrow keys thrust in any direction. Your ship drifts — tap, don\'t hold, for fine control.',
      'SPACE fires your cannons. Pirate drones hunt near the planets; destroying one pays 30 credits.',
      'Asteroids hurt on impact. Shoot them apart and collect the golden ore — 12 credits each.',
    ]],
    ['FUEL, HULL & CREDITS', '#8fb4ff', [
      'Thrust burns fuel. Green canisters floating in space restore 30 fuel on pickup.',
      'Dock at Haven Station (hold E) — refuel costs 25 credits, full repair costs 35.',
      'Hull at zero destroys your ship. Fuel at zero leaves you stranded. Watch both gauges.',
    ]],
    ['WIN & LOSE', '#8fb4ff', [
      'WIN: fly through the open jump gate after charting 6 planets and recovering 3 relics.',
      'LOSE: hull destroyed, or stranded with no fuel and no way to reach help.',
    ]],
  ];
  let y = 158;
  for (const [title, color, lines] of rows) {
    text(ctx, title, cx, y, 17, color, 'center', 700);
    y += 30;
    for (const line of lines) {
      text(ctx, line, cx, y, 14.5, '#dfe6ff', 'center');
      y += 24;
    }
    y += 14;
  }
  const blink = 0.75 + 0.25 * Math.sin(G.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS  ENTER  TO  LAUNCH      ·      ESC  TO  GO  BACK', cx, 686, 16, '#ffd76a', 'center', 700);
  ctx.globalAlpha = 1;
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2,4,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 30, 44, '#ffffff', 'center', 800);
  text(ctx, 'P — resume      R — restart      ENTER — resume', VIEW_W / 2, VIEW_H / 2 + 24, 16, '#cfd8ff', 'center');
}

export function drawEnd(ctx, G, won) {
  ctx.fillStyle = 'rgba(2,4,12,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  text(ctx, won ? 'SURVEY COMPLETE' : 'MISSION FAILED', cx, 218, 48, won ? '#7dffd4' : '#ff7b8a', 'center', 800);
  text(ctx, won ? 'The jump gate carries your charts home. The system is mapped — every world, every relic.' : G.overReason, cx, 272, 18, '#dfe6ff', 'center');
  panel(ctx, cx - 260, 320, 520, 220);
  const mins = Math.floor(G.elapsed / 60);
  const secs = Math.floor(G.elapsed % 60);
  const stats = [
    ['FINAL SCORE', `${G.score}`],
    ['PLANETS CHARTED', `${G.world.planets.filter((p) => p.charted).length} / 6`],
    ['RELICS RECOVERED', `${G.world.relics.filter((r) => r.taken).length} / 3`],
    ['DRONES DESTROYED', `${G.kills}`],
    ['ORE COLLECTED', `${G.oreCollected}`],
    ['TIME', `${mins}:${String(secs).padStart(2, '0')}`],
  ];
  let y = 350;
  for (const [k, v] of stats) {
    text(ctx, k, cx - 230, y, 15, '#9fb4e8', 'left', 600);
    text(ctx, v, cx + 230, y, 15, '#ffffff', 'right', 700);
    y += 30;
  }
  if (G.score > G.best) text(ctx, 'NEW BEST SCORE!', cx, 578, 18, '#ffd76a', 'center', 700);
  else if (G.best > 0) text(ctx, `BEST SCORE  ${G.best}`, cx, 578, 15, '#8dff9e', 'center', 700);
  const blink = 0.75 + 0.25 * Math.sin(G.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS  R  TO  FLY  AGAIN', cx, 640, 18, '#ffd76a', 'center', 700);
  ctx.globalAlpha = 1;
}
