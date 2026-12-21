import {
  Mesh, MeshStandardMaterial, Object3D, SphereGeometry, SRGBColorSpace, TextureLoader,
} from 'three';
import type { Behaviour } from '@engine/loop/Behaviour';

// Moon = mesh offset from an invisible pivot at the planet centre.
// Rotating the pivot makes the moon orbit (scene-graph hierarchy).
export class Moon implements Behaviour {
  public readonly object = new Object3D(); // the pivot
  private readonly mesh: Mesh;

  constructor(planetRadius: number) {
    this.object.name = 'moonPivot';
    this.object.rotation.z = 0.25; // tilted orbit

    const loader = new TextureLoader();
    const surface = loader.load(`${import.meta.env.BASE_URL}textures/moon.jpg`);
    surface.colorSpace = SRGBColorSpace;
    surface.anisotropy = 8;
    // The same picture as a bump map: darker = lower, so craters get relief
    // from the sun's direction. (Bump maps are read as plain data, not sRGB.)
    const bump = loader.load(`${import.meta.env.BASE_URL}textures/moon.jpg`);

    this.mesh = new Mesh(
      new SphereGeometry(planetRadius * 0.18, 64, 32),
      new MeshStandardMaterial({ map: surface, bumpMap: bump, bumpScale: 2, roughness: 1 }),
    );
    this.mesh.position.x = planetRadius * 2.1;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.object.add(this.mesh);
  }

  public update(dt: number): void {
    this.object.rotation.y += 0.15 * dt; // orbit
    this.mesh.rotation.y += 0.3 * dt;    // spin
  }
}
