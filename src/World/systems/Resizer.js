function setSize(container, camera, renderer) {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

// Keeps the canvas and camera aspect matched to the container.
class Resizer {
  constructor(container, camera, renderer) {
    setSize(container, camera, renderer);
    window.addEventListener('resize', () => setSize(container, camera, renderer));
  }
}

export { Resizer };
