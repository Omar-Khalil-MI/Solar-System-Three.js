import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import { PLANET_RADIUS, dirFromLatLon, terrainHeight } from './Terrain';

const UP = new Vector3(0, 1, 0);
const q = new Quaternion();

// Stand an object on the ground at (lat, lon) in degrees: move it to the
// surface and turn it so its local +Y axis points away from the planet centre.
// `offset` lifts it (or sinks it if negative), `heading` spins it around +Y.
export function placeOnPlanet<T extends Object3D>(
  obj: T, lat: number, lon: number, { offset = 0, heading = 0 } = {},
): T {
  const normal = dirFromLatLon(lat, lon);
  const radius = PLANET_RADIUS + terrainHeight(normal) + offset;
  obj.position.copy(normal).multiplyScalar(radius);
  obj.quaternion.setFromUnitVectors(UP, normal);
  obj.quaternion.multiply(q.setFromAxisAngle(UP, MathUtils.degToRad(heading)));
  return obj;
}
