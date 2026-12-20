import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createControls(camera, canvas, planetRadius) {
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; // smooth stop; needs update() every frame
  controls.enablePan = false;
  controls.minDistance = planetRadius * 1.4;
  controls.maxDistance = planetRadius * 15;
  controls.tick = () => controls.update();
  return controls;
}
