// Sky Courier — Ring Run. Take off, thread the rings, land home. Three sorties.
import { newPlane, stepPlane } from './physics.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { MISSIONS } from './missions.js';
import { RUNWAY, FIELD_H } from './terrain.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const input = makeInput(canvas);
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = 'title';           // title | fly | done | crash
let missionIdx = 0, plane, game, t = 0, last = performance.now();

function startMission(i) {
  missionIdx = i;
  plane = newPlane();
  const m = MISSIONS[i];
  plane.fuel = m.fuel;
  game = { mission: m, nextRing: 0, time: 0, score: 0, wind: m.wind,
           objective: 'Full throttle (W), rotate at 110 kt (↓)' };
  state = 'fly';
}
function ringCheck() {
  const r = game.mission.rings[game.nextRing];
  if (!r) return;
  const d = Math.hypot(plane.x - r[0], plane.y - r[1], plane.z - r[2]);
  if (d < 64) {
    game.nextRing++; game.score += 500; audio.ring();
    game.objective = game.nextRing >= game.mission.rings.length
      ? 'All rings clear — land on runway 36 and stop'
      : `Ring ${game.nextRing + 1} ahead — follow the gold ring`;
  }
}
function update(dt) {
  t += dt;
  if (state === 'title') {
    if (input.pressed('Enter') || input.pressed('Space')) { audio.start(); startMission(0); }
    return;
  }
  if (state !== 'fly') {
    if (input.pressed('Enter') || input.pressed('Space')) {
      audio.start();
      startMission(state === 'done' ? Math.min(missionIdx + 1, MISSIONS.length - 1) : missionIdx);
    }
    return;
  }
  game.time += dt;
  stepPlane(plane, input.read(), dt, game.wind);
  audio.update(plane.throttle, plane.speed);
  if (plane.airborne && game.nextRing === 0 && plane.speed > 40)
    game.objective = 'Climb out and aim for the gold ring';
  ringCheck();
  if (plane.crashed) { state = 'crash'; audio.crash(); return; }
  const home = Math.abs(plane.x - RUNWAY.x) < 60 && Math.abs(plane.z - RUNWAY.z) < RUNWAY.len / 2;
  if (game.nextRing >= game.mission.rings.length && plane.landed && home && plane.speed < 6) {
    game.score += Math.max(0, 2000 - Math.round(game.time) * 4) + Math.round(plane.fuel) * 8;
    state = 'done'; audio.win();
  }
  if (input.pressed('KeyR')) startMission(missionIdx);
}
function draw() {
  const view = plane || demoPlane();
  const g = game || { mission: MISSIONS[0], nextRing: 0, time: 0, score: 0, wind: 0, objective: '' };
  drawWorld(ctx, W, H, view, g.mission.rings, g.nextRing, t);
  if (state !== 'title') drawHud(ctx, W, H, view, g);
  if (state === 'title') drawTitle();
  if (state === 'done') drawEnd(true);
  if (state === 'crash') drawEnd(false);
}
function demoPlane() {
  return { x: 120, y: FIELD_H + 190, z: 1750, hdg: -0.06, pitch: 0.05, roll: 0.12,
           speed: 72, throttle: 0.8, vy: 4, fuel: 92, damage: 0, agl: 190, airborne: true };
}
function drawTitle() {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,14,28,0.25)'); g.addColorStop(0.75, 'rgba(6,14,28,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 84px "Segoe UI",sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
  ctx.fillText('SKY COURIER', W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf6ff'; ctx.font = '600 27px "Segoe UI",sans-serif';
  ctx.fillText('R I N G   R U N', W / 2, 212);
  ctx.font = '19px "Segoe UI",sans-serif'; ctx.fillStyle = '#cfe9ff';
  const lines = [
    'Three delivery sorties over one island: take off from runway 36,',
    'thread every glowing ring in order, then land and stop at home.',
    'Watch your fuel, mind the stall, and grease the landing for bonus points.',
    '',
    'W / S — throttle        ↑ ↓ — pitch        ← → or A / D — bank',
    'Hold mouse — steer        R — restart sortie',
    '',
    'Press ENTER to fly',
  ];
  lines.forEach((s, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#ffd23c' : '#cfe9ff';
    ctx.font = i === lines.length - 1 ? 'bold 24px "Segoe UI",sans-serif' : '19px "Segoe UI",sans-serif';
    ctx.fillText(s, W / 2, 300 + i * 34);
  });
  ctx.restore();
}
function drawEnd(won) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,14,28,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#8fe388' : '#ff7a6b';
  ctx.font = 'bold 58px "Segoe UI",sans-serif';
  ctx.fillText(won ? 'DELIVERY COMPLETE' : 'SORTIE LOST', W / 2, H * 0.36);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '22px "Segoe UI",sans-serif';
  const msg = won
    ? `${game.mission.name} flown in ${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')} · fuel left ${Math.round(plane.fuel)}% · score ${game.score}`
    : (plane.crashWhy || 'The aircraft is down.');
  ctx.fillText(msg, W / 2, H * 0.36 + 48);
  ctx.fillStyle = '#ffd23c'; ctx.font = 'bold 23px "Segoe UI",sans-serif';
  ctx.fillText(won && missionIdx < MISSIONS.length - 1 ? 'Press ENTER for the next sortie' : 'Press ENTER to fly again', W / 2, H * 0.36 + 104);
  ctx.restore();
}
// Deterministic scenes for screenshots (?shot=cover|rings|final|title)
function setupShot(name) {
  startMission(0);
  if (name === 'cover') {
    Object.assign(plane, { x: -60, y: FIELD_H + 165, z: 1560, hdg: 0.03, pitch: 0.06, roll: -0.14,
      speed: 74, throttle: 0.85, vy: 5, fuel: 94, airborne: true, agl: 165 });
    game.objective = 'Climb out and aim for the gold ring';
  } else if (name === 'rings') {
    Object.assign(plane, { x: 1150, y: 395, z: -1250, hdg: 0.62, pitch: 0.02, roll: 0.34,
      speed: 88, throttle: 0.72, vy: 2, fuel: 76, airborne: true, agl: 300 });
    game.nextRing = 2; game.score = 1000; game.time = 74;
    game.objective = 'Ring 3 ahead — follow the gold ring';
  } else if (name === 'final') {
    Object.assign(plane, { x: 18, y: FIELD_H + 118, z: 2120, hdg: 0.015, pitch: -0.07, roll: 0.05,
      speed: 52, throttle: 0.3, vy: -4, fuel: 38, airborne: true, agl: 118 });
    game.nextRing = 6; game.score = 3000; game.time = 168;
    game.objective = 'All rings clear — land on runway 36 and stop';
  } else if (name === 'title') {
    state = 'title'; plane = null; game = null;
  }
  t = 3.2;
}
if (shot) { setupShot(shot); draw(); }
else {
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
