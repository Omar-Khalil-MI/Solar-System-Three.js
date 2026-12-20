import { createCamera } from './components/camera.js';
import { createScene } from './components/scene.js';
import { loadSkybox } from './components/skybox.js';
import { createLights } from './components/lights.js';
import { createSun } from './components/sun.js';
import { createMoon } from './components/moon.js';
import { createPlanet } from './components/planet.js';

import { createRenderer } from './systems/renderer.js';
import { createControls } from './systems/controls.js';
import { createGui } from './systems/gui.js';
import { Loop } from './systems/Loop.js';
import { Resizer } from './systems/Resizer.js';

// Module-scoped: private to the World, cannot be reached from main.js.
let camera, scene, renderer, loop;

export const PLANET_RADIUS = 10;

class World {
  constructor(container) {
    camera = createCamera();
    scene = createScene();
    renderer = createRenderer();
    loop = new Loop(camera, scene, renderer);
    container.append(renderer.domElement);

    const controls = createControls(camera, renderer.domElement, PLANET_RADIUS);

    const { ambient, sunLight } = createLights(PLANET_RADIUS);
    const sun = createSun(sunLight, PLANET_RADIUS);
    const moon = createMoon(PLANET_RADIUS);
    const planet = createPlanet(PLANET_RADIUS);

    scene.add(ambient, sunLight, sunLight.target, sun, moon, planet);
    loop.updatables.push(controls, sun, moon);

    createGui({ sun });
    new Resizer(container, camera, renderer);
  }

  async init() {
    // Async assets: textures now, models in later parts.
    scene.background = await loadSkybox();
  }

  render() {
    renderer.render(scene, camera);
  }

  start() {
    loop.start();
  }

  stop() {
    loop.stop();
  }
}

export { World };
