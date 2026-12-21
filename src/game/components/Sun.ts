import {
  AdditiveBlending, CanvasTexture, Group, Mesh, MeshBasicMaterial,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, Vector3,
  type DirectionalLight,
} from 'three';
import type { Behaviour } from '@engine/loop/Behaviour';

function glowTexture(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,240,200,1)');
  g.addColorStop(0.2, 'rgba(255,200,120,0.5)');
  g.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

const TILT = 0.35; // orbit tilted so the sun is not always on the equator

// The visible sun (bright sphere + glow sprite) and the DirectionalLight
// that does the actual lighting move together around the planet,
// which gives a day/night cycle.
export class Sun implements Behaviour {
  public readonly object = new Group();
  public speed = 0.08; // radians per second (GUI changes it)
  public angle = 0.6;
  public readonly direction = new Vector3(); // unit vector planet -> sun, used by shaders

  private readonly ball: Mesh<SphereGeometry, MeshBasicMaterial>;
  private readonly distance: number;
  private readonly lightDistance: number;

  constructor(private readonly sunLight: DirectionalLight, planetRadius: number) {
    this.object.name = 'sun';
    this.distance = planetRadius * 30;
    this.lightDistance = planetRadius * 4; // keeps the shadow camera tight

    // Unlit (MeshBasicMaterial): the sun is the light source, so it should not
    // be shaded. The texture is wrapped around the sphere by its UVs.
    const surface = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/sun.jpg`);
    surface.colorSpace = SRGBColorSpace;
    this.ball = new Mesh(
      new SphereGeometry(planetRadius * 1.5, 48, 24),
      new MeshBasicMaterial({ map: surface, color: 0xfff0d0, toneMapped: false }),
    );
    // Brighter than white (the scene renders to a half-float target, which
    // keeps values above 1) so the sun looks hot rather than painted.
    this.ball.material.color.multiplyScalar(1.6);
    const glow = new Sprite(new SpriteMaterial({
      map: glowTexture(), blending: AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    glow.scale.setScalar(planetRadius * 12);
    this.object.add(this.ball, glow);

    this.update(0);
  }

  public update(dt: number): void {
    this.angle += this.speed * dt;
    this.ball.rotation.y += 0.05 * dt; // slow spin so the surface moves
    this.direction.set(Math.cos(this.angle), Math.sin(TILT), Math.sin(this.angle)).normalize();
    this.object.position.copy(this.direction).multiplyScalar(this.distance);
    this.sunLight.position.copy(this.direction).multiplyScalar(this.lightDistance);
  }
}
