import { Timer } from 'three';

const timer = new Timer();
timer.connect(document); // pauses time while the tab is hidden

// The animation loop. Every object in `updatables` has a tick(delta) method
// that is called once per frame with the seconds since the last frame,
// so movement speed does not depend on the monitor's frame rate.
class Loop {
  constructor(camera, scene, renderer) {
    this.camera = camera;
    this.scene = scene;
    this.renderer = renderer;
    this.updatables = [];
  }

  start() {
    this.renderer.setAnimationLoop((timestamp) => {
      timer.update(timestamp);
      this.tick();
      this.renderer.render(this.scene, this.camera);
    });
  }

  stop() {
    this.renderer.setAnimationLoop(null);
  }

  tick() {
    const delta = Math.min(timer.getDelta(), 0.1); // avoid jumps after tab switch
    for (const object of this.updatables) object.tick(delta);
  }
}

export { Loop };
