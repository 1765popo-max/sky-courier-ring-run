// Software 3D renderer: projected heightfield, runway, rings, chase-view aircraft.
import { terrainHeight, groundColor, RUNWAY, FIELD_H } from './terrain.js';

const FOV = 1.15;
export function makeCamera(p) {
  const back = 46, up = 15;
  const cx = p.x - Math.sin(p.hdg) * back, cz = p.z + Math.cos(p.hdg) * back;
  return { x: cx, y: p.y + up, z: cz, hdg: p.hdg, pitch: p.pitch * 0.55 - 0.10, roll: p.roll * 0.45 };
}
function project(cam, W, H, x, y, z) {
  let dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sh = Math.sin(-cam.hdg), ch = Math.cos(-cam.hdg);
  let rx = dx * ch - dz * sh, rz = dx * sh + dz * ch;
  const sp = Math.sin(-cam.pitch), cp = Math.cos(-cam.pitch);
  let ry = dy * cp - rz * sp; rz = dy * sp + rz * cp;
  if (rz > -4) return null;
  const f = (H * 0.5) / Math.tan(FOV / 2);
  let sx = W / 2 + (rx / -rz) * f, sy = H / 2 - (ry / -rz) * f;
  const sr = Math.sin(-cam.roll), cr = Math.cos(-cam.roll);
  const ox = sx - W / 2, oy = sy - H / 2;
  return { x: W / 2 + ox * cr - oy * sr, y: H / 2 + ox * sr + oy * cr, d: -rz, s: f / -rz };
}
const shade = (c, k, fog) => {
  const r = c[0] * k + 168 * fog, g = c[1] * k + 196 * fog, b = c[2] * k + 226 * fog;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
};

export function drawWorld(ctx, W, H, p, rings, nextRing, t) {
  const cam = makeCamera(p);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2c5f9e'); sky.addColorStop(0.42, '#7fb2dd');
  sky.addColorStop(0.62, '#f6c98b'); sky.addColorStop(0.72, '#f2a56b'); sky.addColorStop(1, '#8a5a44');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun ahead-left
  const sun = project(cam, W, H, cam.x - 2600, 1500, cam.z - 5200);
  if (sun) {
    const g = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
    g.addColorStop(0, 'rgba(255,244,200,0.95)'); g.addColorStop(0.18, 'rgba(255,214,140,0.55)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g; ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sun.x, sun.y, 26, 0, 7); ctx.fill();
  }
  drawClouds(ctx, W, H, cam, t);
  drawTerrain(ctx, W, H, cam, p);
  drawRunway(ctx, W, H, cam);
  drawRings(ctx, W, H, cam, rings, nextRing, t);
  drawPlane(ctx, W, H, p, t);
  return cam;
}

function drawClouds(ctx, W, H, cam, t) {
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996, r = 1800 + (i % 7) * 620;
    const x = Math.cos(a) * r + Math.sin(t * 0.01 + i) * 60;
    const z = Math.sin(a) * r - 600;
    const y = 760 + (i % 5) * 130;
    const s = project(cam, W, H, x, y, z);
    if (!s || s.d > 7000) continue;
    const w = Math.min(340, 9000 / s.d * 26);
    ctx.fillStyle = 'rgba(255,250,244,0.82)';
    for (const [ox, oy, ow] of [[0, 0, 1], [-0.55, 0.12, 0.7], [0.55, 0.1, 0.75], [0.1, -0.22, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(s.x + ox * w, s.y + oy * w * 0.4, w * ow * 0.62, w * ow * 0.20, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,180,140,0.35)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + w * 0.13, w * 0.6, w * 0.13, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawTerrain(ctx, W, H, cam, p) {
  const STEP = 190, R = 17;
  const gx = Math.round(p.x / STEP), gz = Math.round(p.z / STEP);
  const polys = [];
  for (let iz = -R; iz < R; iz++) for (let ix = -R; ix < R; ix++) {
    const x0 = (gx + ix) * STEP, z0 = (gz + iz) * STEP;
    const pts = [[x0, z0], [x0 + STEP, z0], [x0 + STEP, z0 + STEP], [x0, z0 + STEP]];
    const hs = pts.map(([x, z]) => terrainHeight(x, z));
    const scr = pts.map(([x, z], i) => project(cam, W, H, x, hs[i], z));
    if (scr.some(s => !s || s.d < 30 || Math.abs(s.x) > W * 2.2 || Math.abs(s.y) > H * 2.2)) continue;
    const d = scr.reduce((a, s) => a + s.d, 0) / 4;
    if (d > 6800) continue;
    const hAvg = hs.reduce((a, b) => a + b, 0) / 4;
    const slope = Math.max(...hs) - Math.min(...hs);
    const light = Math.max(0.55, Math.min(1.18, 1.05 - slope / 260 + (hs[0] - hs[2]) / 500));
    polys.push({ scr, d, col: groundColor(x0 + STEP / 2, z0 + STEP / 2, hAvg), light });
  }
  polys.sort((a, b) => b.d - a.d);
  for (const q of polys) {
    const fog = Math.min(0.72, Math.pow(q.d / 6800, 1.6) * 0.85);
    ctx.fillStyle = shade(q.col, q.light, fog);
    ctx.beginPath();
    q.scr.forEach((s, i) => i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y));
    ctx.closePath(); ctx.fill();
  }
  // sea plane to the horizon
  const sea = [[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]]
    .map(([x, z]) => project(cam, W, H, x, 0, z));
  if (sea.every(s => s)) {
    ctx.fillStyle = 'rgba(52,110,158,0.35)';
    ctx.beginPath(); sea.forEach((s, i) => i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y));
    ctx.closePath(); ctx.fill();
  }
}

function quad(ctx, W, H, cam, pts, fill) {
  const scr = pts.map(([x, y, z]) => project(cam, W, H, x, y, z));
  if (scr.some(s => !s)) return null;
  ctx.fillStyle = fill; ctx.beginPath();
  scr.forEach((s, i) => i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y));
  ctx.closePath(); ctx.fill();
  return scr;
}
function drawRunway(ctx, W, H, cam) {
  const { x, z, len, wid } = RUNWAY, y = FIELD_H + 0.6;
  quad(ctx, W, H, cam, [[x - wid, y, z - len / 2 - 90], [x + wid, y, z - len / 2 - 90],
                        [x + wid, y, z + len / 2 + 90], [x - wid, y, z + len / 2 + 90]], '#5d6b57');
  quad(ctx, W, H, cam, [[x - wid / 2, y + 0.4, z - len / 2], [x + wid / 2, y + 0.4, z - len / 2],
                        [x + wid / 2, y + 0.4, z + len / 2], [x - wid / 2, y + 0.4, z + len / 2]], '#33373d');
  // centreline dashes + threshold bars
  for (let i = 0; i < 16; i++) {
    const zz = z - len / 2 + 70 + i * (len - 140) / 15;
    quad(ctx, W, H, cam, [[x - 1.6, y + 0.8, zz - 22], [x + 1.6, y + 0.8, zz - 22],
                          [x + 1.6, y + 0.8, zz + 22], [x - 1.6, y + 0.8, zz + 22]], '#f4f6f8');
  }
  for (const end of [-1, 1]) for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const zz = z + end * (len / 2 - 46);
    quad(ctx, W, H, cam, [[x + i * 7 - 2, y + 0.8, zz - 26], [x + i * 7 + 2, y + 0.8, zz - 26],
                          [x + i * 7 + 2, y + 0.8, zz + 26], [x + i * 7 - 2, y + 0.8, zz + 26]], '#f4f6f8');
  }
  // edge lights
  for (let i = 0; i <= 12; i++) {
    const zz = z - len / 2 + i * len / 12;
    for (const side of [-1, 1]) {
      const s = project(cam, W, H, x + side * (wid / 2 + 7), y + 2, zz);
      if (!s) continue;
      const r = Math.max(1.6, Math.min(7, 260 / s.d));
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 3.4);
      g.addColorStop(0, 'rgba(255,230,160,0.95)'); g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, r * 3.4, 0, 7); ctx.fill();
    }
  }
  // hangars + tower
  building(ctx, W, H, cam, x + 190, z + 260, 120, 34, 70, '#8a4f3a', '#5d3a2c');
  building(ctx, W, H, cam, x + 210, z + 60, 90, 26, 56, '#7a6a58', '#54483c');
  building(ctx, W, H, cam, x - 170, z - 180, 34, 74, 34, '#c8ccd2', '#3c4a58');
}
function building(ctx, W, H, cam, x, z, w, h, d, wall, roof) {
  const y = FIELD_H;
  quad(ctx, W, H, cam, [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2],
                        [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2]], wall);
  quad(ctx, W, H, cam, [[x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2],
                        [x + w / 2, y + h, z - d / 2], [x + w / 2, y + h, z + d / 2]], shade([90, 80, 74], 0.8, 0));
  quad(ctx, W, H, cam, [[x - w / 2 - 6, y + h, z + d / 2 + 6], [x + w / 2 + 6, y + h, z + d / 2 + 6],
                        [x + w / 2 + 6, y + h + 7, z - d / 2 - 6], [x - w / 2 - 6, y + h + 7, z - d / 2 - 6]], roof);
}

function drawRings(ctx, W, H, cam, rings, nextRing, t) {
  rings.forEach((r, i) => {
    if (i < nextRing) return;
    const s = project(cam, W, H, r[0], r[1], r[2]);
    if (!s) return;
    const rad = Math.max(6, 62 * s.s);
    const active = i === nextRing;
    const pulse = active ? 1 + Math.sin(t * 4) * 0.05 : 1;
    ctx.save();
    ctx.shadowColor = active ? 'rgba(255,190,60,0.95)' : 'rgba(120,220,255,0.7)';
    ctx.shadowBlur = active ? 26 : 12;
    ctx.strokeStyle = active ? '#ffc93c' : 'rgba(140,225,255,0.85)';
    ctx.lineWidth = Math.max(2.5, rad * 0.075);
    ctx.beginPath(); ctx.arc(s.x, s.y, rad * pulse, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1.2, rad * 0.03);
    ctx.beginPath(); ctx.arc(s.x, s.y, rad * pulse * 0.9, 0, 7); ctx.stroke();
    ctx.restore();
    if (active) {
      ctx.fillStyle = '#fff2cf';
      ctx.font = 'bold 17px "Segoe UI",sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`▼ ${Math.round(s.d)} m`, s.x, s.y - rad - 16);
    }
  });
}

function drawPlane(ctx, W, H, p, t) {
  const cx = W / 2, cy = H * 0.60;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-p.roll * 0.55);
  const s = 1.55;
  ctx.scale(s, s);
  // shadow blob handled by terrain; draw aircraft from behind-above
  const grad = ctx.createLinearGradient(0, -46, 0, 40);
  grad.addColorStop(0, '#f2f5f8'); grad.addColorStop(0.55, '#c9d4de'); grad.addColorStop(1, '#8fa3b5');
  // wings
  ctx.fillStyle = '#d8452e';
  wing(ctx, -1); wing(ctx, 1);
  // tailplane
  ctx.fillStyle = '#b93a26';
  ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(-52, 46); ctx.lineTo(-50, 54); ctx.lineTo(-6, 42); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, 30); ctx.lineTo(52, 46); ctx.lineTo(50, 54); ctx.lineTo(6, 42); ctx.closePath(); ctx.fill();
  // fuselage
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.bezierCurveTo(15, -44, 17, -8, 13, 26);
  ctx.bezierCurveTo(10, 46, 6, 56, 0, 58);
  ctx.bezierCurveTo(-6, 56, -10, 46, -13, 26);
  ctx.bezierCurveTo(-17, -8, -15, -44, 0, -58);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  // cheatline
  ctx.fillStyle = '#d8452e';
  ctx.beginPath(); ctx.moveTo(-13.5, 6); ctx.lineTo(13.5, 6); ctx.lineTo(12, 16); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill();
  // canopy
  const cg = ctx.createLinearGradient(0, -40, 0, -4);
  cg.addColorStop(0, '#bfe6ff'); cg.addColorStop(0.5, '#3d7fb8'); cg.addColorStop(1, '#173d5e');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -20, 9.5, 21, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-3.4, -30, 2.6, 9, -0.25, 0, 7); ctx.fill();
  // vertical fin
  ctx.fillStyle = '#d8452e';
  ctx.beginPath(); ctx.moveTo(-3, 34); ctx.lineTo(0, 8); ctx.lineTo(3, 34); ctx.lineTo(5, 52); ctx.lineTo(-5, 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(0, 30, 3.4, 0, 7); ctx.fill();
  // prop blur at nose
  if (p.throttle > 0.03 || p.speed > 4) {
    ctx.save(); ctx.translate(0, -58);
    ctx.fillStyle = 'rgba(30,34,40,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 5.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,40,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 5.5, 0, 0, 7); ctx.stroke();
    ctx.restore();
  }
  // nav lights
  const blink = (t % 1.1) < 0.12;
  light(ctx, -118, 14, '#ff3b30', blink); light(ctx, 118, 14, '#2ee66b', blink);
  light(ctx, 0, 58, '#ffffff', blink);
  ctx.restore();
}
function wing(ctx, side) {
  ctx.beginPath();
  ctx.moveTo(side * 10, -14);
  ctx.lineTo(side * 122, 8);
  ctx.lineTo(side * 124, 18);
  ctx.lineTo(side * 12, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(side * 96, 3.4); ctx.lineTo(side * 122, 8); ctx.lineTo(side * 124, 18); ctx.lineTo(side * 98, 13.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8452e';
}
function light(ctx, x, y, col, bright) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, bright ? 17 : 9);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, bright ? 17 : 9, 0, 7); ctx.fill();
}
