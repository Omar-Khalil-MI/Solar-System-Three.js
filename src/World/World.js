import { createCamera } from './components/camera.js';
import { createScene } from './components/scene.js';
import { loadSkybox } from './components/skybox.js';
import { createLights } from './components/lights.js';
import { createSun } from './components/sun.js';
import { createMoon } from './components/moon.js';
import { loadPlanet } from './components/planet.js';
import { loadSea } from './components/sea.js';
import { createAtmosphere } from './components/atmosphere.js';

import { createRenderer } from './systems/renderer.js';
import { createControls } from './systems/controls.js';
import { createGui } from './systems/gui.js';
import { Composer } from './systems/Composer.js';
import { Loop } from './systems/Loop.js';
import { Resizer } from './systems/Resizer.js';
import { PLANET_RADIUS } from './utils/terrain.js';

// Module-scoped: private to the World, cannot be reached from main.js.
let camera, scene, renderer, composer, loop, sun, atmosphere;

class World {
  constructor(container) {
    camera = createCamera();
    scene = createScene();
    renderer = createRenderer();
    container.append(renderer.domElement);

    const controls = createControls(camera, renderer.domElement, PLANET_RADIUS);
    const { ambient, sunLight } = createLights(PLANET_RADIUS);
    sun = createSun(sunLight, PLANET_RADIUS);
    const moon = createMoon(PLANET_RADIUS);
    atmosphere = createAtmosphere(sun, camera);

    composer = new Composer(renderer, scene, camera, atmosphere.material);
    loop = new Loop(renderer, () => composer.render());

    scene.add(ambient, sunLight, sunLight.target, sun, moon);
    loop.updatables.push(controls, sun, moon);

    new Resizer(container, camera, renderer, composer);
  }

  // Everything that needs files (textures, later models) loads here.
  async init() {
    const skybox = await loadSkybox();
    scene.background = skybox;

    const [planet, sea] = await Promise.all([loadPlanet(), loadSea(sun, skybox)]);
    scene.add(planet, sea);
    loop.updatables.push(sea);

    createGui({ sun, sea, atmosphere });
  }

  render() {
    composer.render();
  }

  start() {
    loop.start();
  }

  stop() {
    loop.stop();
  }
}

export { World };
