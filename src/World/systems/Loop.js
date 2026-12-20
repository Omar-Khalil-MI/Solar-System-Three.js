import { Clock } from 'three';

const clock = new Clock();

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
    clock.start();
    this.renderer.setAnimationLoop(() => {
      this.tick();
      this.renderer.render(this.scene, this.camera);
    });
  }

  stop() {
    this.renderer.setAnimationLoop(null);
  }

  tick() {
    const delta = Math.min(clock.getDelta(), 0.1); // avoid jumps after tab switch
    for (const object of this.updatables) object.tick(delta);
  }
}

export { Loop };
