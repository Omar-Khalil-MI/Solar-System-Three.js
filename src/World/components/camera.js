import { PerspectiveCamera } from 'three';

export function createCamera() {
  const camera = new PerspectiveCamera(50, 1, 0.1, 2000); // aspect set by Resizer
  camera.position.set(0, 14, 38);
  return camera;
}
