// Entry point. Knows nothing about three.js: it only drives the World app.
import { World } from './World/World.js';

async function main() {
  const container = document.querySelector('#scene-container');
  const world = new World(container);
  await world.init(); // loads async assets (models, textures) in later parts
  world.start();
}

main().catch((err) => console.error(err));
