import { MathUtils, Vector3 } from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

// Shared description of the planet's shape. Used by the ground mesh, the sea
// (to know the water depth) and placeOnPlanet (to stand objects on the ground).

export const PLANET_RADIUS = 10; // = sea level

export function dirFromLatLon(lat: number, lon: number, target = new Vector3()): Vector3 {
  return target.setFromSphericalCoords(
    1,
    MathUtils.degToRad(90 - lat), // polar angle measured from +Y
    MathUtils.degToRad(lon),
  );
}

export const ISLAND_CENTER = dirFromLatLon(15, 0);
const PEAK = dirFromLatLon(22, 8); // a mountain, a bit off-centre

const perlin = new ImprovedNoise();

// Fractal noise: several layers of Perlin noise, each twice as detailed
// and half as strong as the one before. Gives natural, rough shapes.
function fbm(n: Vector3, scale: number, octaves: number, seed = 0): number {
  let sum = 0, amp = 0.5, freq = scale;
  for (let i = 0; i < octaves; i++) {
    sum += amp * perlin.noise(n.x * freq + seed, n.y * freq + seed, n.z * freq + seed);
    amp *= 0.5;
    freq *= 2;
  }
  return sum; // about -0.5 .. 0.5
}

// The raw shape, before hollows are filled (see below).
function rawHeight(n: Vector3): number {
  // 1. Island mask: distance from the centre, pushed around by noise so the
  //    coast gets bays and headlands instead of a circle.
  const d = n.angleTo(ISLAND_CENTER) + fbm(n, 2.2, 4, 3.7) * 0.7;
  const island = 1 - MathUtils.smoothstep(d, 0.15, 1.25); // 1 inland, 0 at sea

  // 2. Base shape: seabed out at sea, rising to land.
  let h = -0.8 + 1.15 * island;

  // 3. Rolling hills inland, and one mountain. Only ever adds height
  //    (fbm + 0.5 >= 0), so it cannot dig hollows below sea level.
  h += island * island * 0.5 * (fbm(n, 5, 4, 11.1) + 0.5);
  h += 0.8 * Math.exp(-(n.angleTo(PEAK) ** 2) / 0.02) * island;

  // 4. Small bumps: up and down on the seabed, only up on land.
  const bump = perlin.noise(n.x * 30, n.y * 30, n.z * 30);
  h += 0.04 * bump * (1 - island) + 0.03 * (bump + 0.5) * island;

  // 5. Flatten the land just above the water a little, for gentle beaches
  //    (kept mild so the beach stays above the wave tops).
  if (h > 0) h = (h * h) / (h + 0.03);
  return h;
}

// --- Filling hollows and narrow channels -------------------------------
// Noise can leave closed dips below sea level inside the island, and thin
// channels or tiny lagoons along the coast. The sea sphere shows through
// them as little puddles, which blink in and out as the waves rise and fall.
// Once, at load time, sample the terrain at the vertices of the planet mesh
// and keep only the "open" ocean:
//   1. erode:  keep water points whose whole (2R+1)x(2R+1) neighbourhood is
//              water, which cuts off anything narrower than that;
//   2. flood:  flood-fill those from the deepest point (the open ocean);
//   3. dilate: grow the result back by R, restoring the real coastline.
// Every below-sea point left out is a puddle; terrainHeight() lifts it
// just above the water. (Erode then dilate = a morphological "opening".)

// Mesh resolution shared by the ground and the sea, so their vertices match.
export const SPHERE_SEGMENTS = [384, 192] as const;
const [W, H] = SPHERE_SEGMENTS;
const R = 3; // in grid cells (~0.16 units each): removes channels under ~1 unit wide

// Same layout as three's SphereGeometry: column i goes around (u = i / W),
// row j goes from the north pole down (v = j / H).
function gridDir(i: number, j: number, target: Vector3): Vector3 {
  const u = (i / W) * Math.PI * 2, v = (j / H) * Math.PI;
  return target.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v));
}
function gridIndex(n: Vector3): number {
  const u = Math.atan2(n.z, -n.x) / (Math.PI * 2);
  const i = ((Math.round(u * W) % W) + W) % W;
  const j = Math.round((Math.acos(MathUtils.clamp(n.y, -1, 1)) / Math.PI) * H);
  return j * W + i;
}

// Calls fn(k) for every grid point within R cells of (i, j), wrapping around.
function forNeighbours(i: number, j: number, r: number, fn: (k: number) => void): void {
  for (let dj = -r; dj <= r; dj++) {
    const jj = j + dj;
    if (jj < 0 || jj > H) continue;
    for (let di = -r; di <= r; di++) fn(jj * W + ((i + di + W) % W));
  }
}

const hollow = new Uint8Array(W * (H + 1));
{
  const N = W * (H + 1);
  const water = new Uint8Array(N);
  const v = new Vector3();
  let deepest = 0, deepestH = Infinity;
  for (let j = 0; j <= H; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      const h = rawHeight(gridDir(i, j, v));
      water[k] = h < 0 ? 1 : 0;
      if (h < deepestH) { deepestH = h; deepest = k; }
    }
  }

  // 1. Erode.
  const core = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (!water[k]) continue;
    let all = true;
    forNeighbours(k % W, (k / W) | 0, R, (kk) => { if (!water[kk]) all = false; });
    core[k] = all ? 1 : 0;
  }

  // 2. Flood fill the core from the deepest point.
  const reached = new Uint8Array(N);
  const stack = [deepest];
  reached[deepest] = 1;
  while (stack.length) {
    const k = stack.pop()!;
    forNeighbours(k % W, (k / W) | 0, 1, (kk) => {
      if (core[kk] && !reached[kk]) { reached[kk] = 1; stack.push(kk); }
    });
  }

  // 3. Dilate back; water outside the open ocean becomes land.
  const ocean = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    if (reached[k]) forNeighbours(k % W, (k / W) | 0, R, (kk) => { ocean[kk] = 1; });
  }
  for (let k = 0; k < N; k++) if (water[k] && !ocean[k]) hollow[k] = 1;
}

// Height of the ground above sea level for a unit direction `n`
// (negative = under water).
export function terrainHeight(n: Vector3): number {
  const h = rawHeight(n);
  return h < 0.04 && hollow[gridIndex(n)] ? 0.04 : h;
}
