import {
  DodecahedronGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial,
} from 'three';
import { placeOnPlanet } from '../utils/placeOnPlanet.js';

// Placeholder planet for part 1 (replaced by island + sea in part 2).
// A few rocks are placed on it so the shadows can be seen.
export function createPlanet(radius) {
  const planet = new Group();
  planet.name = 'planet';

  const ground = new Mesh(
    new IcosahedronGeometry(radius, 4),
    new MeshStandardMaterial({ color: 0x4f8a5b, roughness: 0.9, flatShading: true }),
  );
  ground.receiveShadow = true;
  planet.add(ground);

  const rockMat = new MeshStandardMaterial({ color: 0x8a8378, roughness: 1, flatShading: true });
  const rocks = [[10, 20, 1.2], [25, 40, 0.8], [-5, 60, 1], [35, -10, 0.7], [-20, 100, 1.4]];
  for (const [lat, lon, size] of rocks) {
    const rock = new Mesh(new DodecahedronGeometry(size, 0), rockMat);
    rock.castShadow = rock.receiveShadow = true;
    placeOnPlanet(rock, radius, lat, lon, size * 0.4);
    planet.add(rock);
  }

  return planet;
}
