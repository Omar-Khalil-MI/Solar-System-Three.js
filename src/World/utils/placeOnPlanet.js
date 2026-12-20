import { MathUtils, Quaternion, Vector3 } from 'three';

const UP = new Vector3(0, 1, 0);
const q = new Quaternion();

// Put an object on the surface at (lat, lon) in degrees and turn it so its
// local +Y axis points away from the planet centre (it "stands" on the ground).
// `heading` (degrees) spins it around that up axis.
export function placeOnPlanet(obj, radius, lat, lon, height = 0, heading = 0) {
  const normal = new Vector3().setFromSphericalCoords(
    1,
    MathUtils.degToRad(90 - lat), // polar angle from +Y
    MathUtils.degToRad(lon),
  );
  obj.position.copy(normal).multiplyScalar(radius + height);
  obj.quaternion.setFromUnitVectors(UP, normal);
  obj.quaternion.multiply(q.setFromAxisAngle(UP, MathUtils.degToRad(heading)));
  return obj;
}
