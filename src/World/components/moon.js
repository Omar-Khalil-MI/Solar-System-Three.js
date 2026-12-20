import { IcosahedronGeometry, Mesh, MeshStandardMaterial, Object3D } from 'three';

// Moon = mesh offset from an invisible pivot at the planet centre.
// Rotating the pivot makes the moon orbit (scene-graph hierarchy).
export function createMoon(planetRadius) {
  const pivot = new Object3D();
  pivot.name = 'moonPivot';
  pivot.rotation.z = 0.25; // tilted orbit

  const moon = new Mesh(
    new IcosahedronGeometry(planetRadius * 0.18, 1),
    new MeshStandardMaterial({ color: 0xb8b4ac, roughness: 1, flatShading: true }),
  );
  moon.position.x = planetRadius * 2.1;
  moon.castShadow = true;
  moon.receiveShadow = true;
  pivot.add(moon);

  pivot.tick = (delta) => {
    pivot.rotation.y += 0.15 * delta; // orbit
    moon.rotation.y += 0.3 * delta;   // spin
  };

  return pivot;
}
