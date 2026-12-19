// Arcade-but-honest flight model: throttle discipline, stall, ground effect, damage.
import { terrainHeight, RUNWAY, FIELD_H } from './terrain.js';

export function newPlane() {
  return {
    x: RUNWAY.x, y: FIELD_H + 2.2, z: RUNWAY.z + 620,
    hdg: 0, pitch: 0, roll: 0, speed: 0, throttle: 0,
    vy: 0, fuel: 100, damage: 0, airborne: false, crashed: false, landed: false,
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function stepPlane(p, input, dt, wind) {
  if (p.crashed) return;
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - p.throttle * dt * 0.55);

  const authority = clamp(p.speed / 55, 0, 1);
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 3.2) * (0.35 + authority);
  p.pitch += ((input.pitch * 0.42) - p.pitch) * Math.min(1, dt * 2.6) * (0.3 + authority);
  const turn = Math.sin(p.roll) * 0.62 * authority;
  p.hdg += turn * dt;

  const thrust = p.throttle * 46;
  const drag = 0.0042 * p.speed * p.speed + Math.abs(Math.sin(p.roll)) * 4;
  const gravityAlong = -Math.sin(p.pitch) * 26;
  p.speed = clamp(p.speed + (thrust - drag + gravityAlong) * dt, 0, 150);

  const stall = p.speed < 34 && p.airborne;
  let climb = Math.sin(p.pitch) * p.speed;
  if (stall) climb -= (34 - p.speed) * 0.55;
  p.vy += (climb - p.vy) * Math.min(1, dt * 2.2);

  p.x += (Math.sin(p.hdg) * Math.cos(p.pitch) * p.speed + wind) * dt;
  p.z += (-Math.cos(p.hdg) * Math.cos(p.pitch) * p.speed) * dt;
  p.y += p.vy * dt;

  const ground = terrainHeight(p.x, p.z);
  const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.wid / 2 + 14 &&
                   Math.abs(p.z - RUNWAY.z) < RUNWAY.len / 2 + 60;
  const floorY = (onRunway ? FIELD_H : ground) + 2.2;
  if (p.y <= floorY) {
    const sink = -p.vy, bank = Math.abs(p.roll);
    if (!onRunway && ground > FIELD_H + 25 && p.speed > 26) return crash(p, 'You flew into the hillside.');
    if (sink > 13 || bank > 0.75) return crash(p, sink > 13 ? 'You slammed into the ground.' : 'A wingtip caught the ground.');
    p.y = floorY; p.vy = 0;
    if (p.airborne && onRunway && p.speed < 62) p.landed = true;
    p.airborne = false;
    p.pitch *= 0.6; p.roll *= 0.6;
    if (p.throttle < 0.15) p.speed = Math.max(0, p.speed - 14 * dt);
  } else if (p.y > floorY + 6) {
    p.airborne = true; p.landed = false;
  }
  p.stall = stall;
  p.agl = p.y - ground;
}
function crash(p, why) { p.crashed = true; p.crashWhy = why; p.speed = 0; }
