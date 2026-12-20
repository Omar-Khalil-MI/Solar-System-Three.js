import { MathUtils, Vector3 } from 'three';

// Shared description of the planet's shape. Used by the ground mesh, the sea
// (to know the water depth) and placeOnPlanet (to stand objects on the ground).

export const PLANET_RADIUS = 10; // = sea level

export function dirFromLatLon(lat, lon, target = new Vector3()) {
  return target.setFromSphericalCoords(
    1,
    MathUtils.degToRad(90 - lat), // polar angle measured from +Y
    MathUtils.degToRad(lon),
  );
}

export const ISLAND_CENTER = dirFromLatLon(15, 0);

// Height of the ground above sea level for a unit direction `n`
// (negative = under water). One island bump plus a little wobble.
export function terrainHeight(n) {
  const wobble = Math.sin(n.x * 9 + 1.3) * Math.sin(n.y * 11 + 0.4) * Math.sin(n.z * 8 + 2.1);
  const d = n.angleTo(ISLAND_CENTER) * (1 + 0.25 * Math.sin(n.x * 6) * Math.cos(n.y * 5));
  const island = 1 - MathUtils.smoothstep(d, 0.1, 1.3); // 1 at the centre, 0 at sea
  // Gentle beach slope plus a small hill in the middle (the cube term).
  return -0.7 + 1.3 * island + 0.8 * island ** 3 + 0.3 * wobble * island + 0.08 * wobble;
}
