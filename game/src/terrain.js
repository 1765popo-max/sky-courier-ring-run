// Procedural island terrain: heightfield, runway plateau, lake, field colours.
export const WORLD = 9000;           // metres across
export const RUNWAY = { x: 0, z: 900, len: 1500, wid: 60, hdg: 0 }; // heading north (-z)

function hash(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const s = (a, b, t) => a + (b - a) * (t * t * (3 - 2 * t));
  return s(s(hash(xi, zi), hash(xi + 1, zi), xf), s(hash(xi, zi + 1), hash(xi + 1, zi + 1), xf), zf);
}
export function terrainHeight(x, z) {
  const d = Math.hypot(x, z) / (WORLD * 0.5);
  let h = Math.pow(Math.max(0, 1 - d), 1.4) * 260;
  h += noise(x / 1400, z / 1400) * 420 * Math.max(0, 1 - d * 0.9);
  h += noise(x / 420, z / 420) * 90;
  h += noise(x / 130, z / 130) * 16;
  // mountain ridge to the north-west
  const ridge = Math.exp(-Math.pow((x + 1900) / 900, 2)) * Math.exp(-Math.pow((z + 2100) / 1500, 2));
  h += ridge * 780;
  // lake basin to the east
  const lake = Math.exp(-(Math.pow((x - 2300) / 950, 2) + Math.pow((z - 400) / 1250, 2)));
  h = h * (1 - lake * 0.92) - lake * 6;
  // flatten around the airfield
  const ad = Math.hypot((x - RUNWAY.x) * 1.15, (z - RUNWAY.z) * 0.52);
  const flat = Math.min(1, Math.max(0, (ad - 520) / 850));
  h = 42 * (1 - flat) + h * flat;
  if (d > 1) h = -14; // sea floor
  return h;
}
export const FIELD_H = 42;
export function groundColor(x, z, h) {
  if (h < 2) return [38, 96, 140];                       // water
  if (h < 9) return [216, 196, 140];                     // sand
  const patch = hash(Math.floor(x / 620), Math.floor(z / 620));
  if (h > 620) return [238, 242, 248];                   // snow
  if (h > 430) return [128, 118, 112];                   // rock
  if (h > 300) return [96, 118, 84];                     // high pasture
  if (patch < 0.22) return [196, 168, 84];               // wheat
  if (patch < 0.4) return [122, 160, 74];                // meadow
  if (patch < 0.58) return [84, 138, 66];                // crop green
  if (patch < 0.76) return [62, 116, 62];                // forest floor
  return [140, 170, 88];                                 // light grass
}
