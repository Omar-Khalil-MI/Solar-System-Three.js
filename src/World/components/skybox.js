import { CubeTexture, SRGBColorSpace } from 'three';

// A cube map skybox: six square images, one per face of a cube surrounding
// the camera. The faces are painted on canvases (random stars + a faint
// nebula tint) so no image download is needed.
function paintFace(size, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Small seeded random so the sky is the same on every reload.
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  ctx.fillStyle = '#02030a';
  ctx.fillRect(0, 0, size, size);

  // Soft coloured blobs = distant nebula.
  for (let i = 0; i < 3; i++) {
    const x = rand() * size, y = rand() * size, r = size * (0.3 + rand() * 0.4);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const hue = 200 + rand() * 120;
    g.addColorStop(0, `hsla(${hue}, 60%, 30%, 0.12)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Stars: many faint, a few bright.
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size, y = rand() * size;
    const b = rand() ** 6; // most stars dim
    const r = 0.4 + b * 1.4;
    const tint = rand();
    const color = tint < 0.15 ? '255,210,180' : tint < 0.3 ? '190,210,255' : '255,255,255';
    ctx.fillStyle = `rgba(${color},${0.25 + b * 0.75})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

export function createSkybox() {
  const faces = [1, 2, 3, 4, 5, 6].map((seed) => paintFace(1024, seed * 9973));
  const texture = new CubeTexture(faces);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
