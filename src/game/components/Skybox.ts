import { CubeTextureLoader, SRGBColorSpace, type CubeTexture } from 'three';

// Skybox = a cube map: six square images, one per face of a huge cube around
// the camera (+x, -x, +y, -y, +z, -z). Set as scene.background, three.js
// draws it behind everything, and it never moves closer as the camera moves.
export async function loadSkybox(): Promise<CubeTexture> {
  const loader = new CubeTextureLoader();
  loader.setPath(`${import.meta.env.BASE_URL}textures/skybox/`);
  const texture = await loader.loadAsync([
    'px.jpg', 'nx.jpg', 'py.jpg', 'ny.jpg', 'pz.jpg', 'nz.jpg',
  ]);
  texture.colorSpace = SRGBColorSpace; // the JPEGs store sRGB colours
  return texture;
}
