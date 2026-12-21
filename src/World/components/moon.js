import { Mesh, MeshStandardMaterial, Object3D, SphereGeometry, SRGBColorSpace, TextureLoader } from 'three';

// Moon = mesh offset from an invisible pivot at the planet centre.
// Rotating the pivot makes the moon orbit (scene-graph hierarchy).
export function createMoon(planetRadius) {
  const pivot = new Object3D();
  pivot.name = 'moonPivot';
  pivot.rotation.z = 0.25; // tilted orbit

  const loader = new TextureLoader();
  const surface = loader.load(`${import.meta.env.BASE_URL}textures/moon.jpg`);
  surface.colorSpace = SRGBColorSpace;
  surface.anisotropy = 8;
  // The same picture as a bump map: darker = lower, so craters get relief
  // from the sun's direction. (Bump maps are read as plain data, not sRGB.)
  const bump = loader.load(`${import.meta.env.BASE_URL}textures/moon.jpg`);

  const moon = new Mesh(
    new SphereGeometry(planetRadius * 0.18, 64, 32),
    new MeshStandardMaterial({ map: surface, bumpMap: bump, bumpScale: 2, roughness: 1 }),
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
