import {
  AdditiveBlending, CanvasTexture, Group, Mesh, MeshBasicMaterial,
  SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';

function glowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,240,200,1)');
  g.addColorStop(0.2, 'rgba(255,200,120,0.5)');
  g.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

// The visible sun (bright sphere + glow sprite) and the DirectionalLight
// that does the actual lighting move together around the planet,
// which gives a day/night cycle.
export function createSun(sunLight, planetRadius) {
  const sun = new Group();
  sun.name = 'sun';

  const DISTANCE = planetRadius * 30;
  const LIGHT_DISTANCE = planetRadius * 4; // keeps the shadow camera tight

  const ball = new Mesh(
    new SphereGeometry(planetRadius * 1.5, 32, 16),
    new MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false }),
  );
  const glow = new Sprite(new SpriteMaterial({
    map: glowTexture(), blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  glow.scale.setScalar(planetRadius * 12);
  sun.add(ball, glow);

  sun.speed = 0.08; // radians per second (GUI changes it)
  sun.angle = 0.6;
  sun.direction = new Vector3(); // unit vector planet -> sun, used by shaders later

  const TILT = 0.35; // orbit tilted so the sun is not always on the equator

  sun.tick = (delta) => {
    sun.angle += sun.speed * delta;
    sun.direction.set(Math.cos(sun.angle), Math.sin(TILT), Math.sin(sun.angle)).normalize();
    sun.position.copy(sun.direction).multiplyScalar(DISTANCE);
    sunLight.position.copy(sun.direction).multiplyScalar(LIGHT_DISTANCE);
  };
  sun.tick(0);

  return sun;
}
