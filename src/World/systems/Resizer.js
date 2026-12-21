function setSize(container, camera, renderer, composer) {
  const { clientWidth: w, clientHeight: h } = container;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
}

// Keeps the canvas, the off-screen render target and the camera aspect
// matched to the container.
class Resizer {
  constructor(container, camera, renderer, composer) {
    setSize(container, camera, renderer, composer);
    window.addEventListener('resize', () => setSize(container, camera, renderer, composer));
  }
}

export { Resizer };
