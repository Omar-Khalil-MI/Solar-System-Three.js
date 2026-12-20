import {
  BufferAttribute, DodecahedronGeometry, Group, Mesh, MeshStandardMaterial,
  RepeatWrapping, SRGBColorSpace, SphereGeometry, TextureLoader, Vector3,
} from 'three';
import { PLANET_RADIUS, terrainHeight } from '../utils/terrain.js';
import { placeOnPlanet } from '../utils/placeOnPlanet.js';

export const SPHERE_SEGMENTS = [256, 128]; // shared with the sea so vertices line up

async function loadTexture(loader, file) {
  const t = await loader.loadAsync(`${import.meta.env.BASE_URL}textures/${file}`);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8; // keeps the texture sharp at grazing angles
  return t;
}

// The ground: a sphere whose vertices are pushed in or out by terrainHeight().
// Each vertex also stores its height, and the fragment shader blends
// sand (near the water line) into grass (higher up).
export async function loadPlanet() {
  const loader = new TextureLoader();
  const [grass, sand] = await Promise.all([
    loadTexture(loader, 'grass.jpg'),
    loadTexture(loader, 'sand.jpg'),
  ]);
  grass.repeat.set(32, 16); // the sphere's UVs wrap once around, so tile many times

  const geometry = new SphereGeometry(PLANET_RADIUS, ...SPHERE_SEGMENTS);
  const pos = geometry.attributes.position;
  const heights = new Float32Array(pos.count);
  const n = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(pos, i).normalize();
    heights[i] = terrainHeight(n);
    n.multiplyScalar(PLANET_RADIUS + heights[i]);
    pos.setXYZ(i, n.x, n.y, n.z);
  }
  geometry.setAttribute('aHeight', new BufferAttribute(heights, 1));
  geometry.computeVertexNormals(); // new shape -> new normals for lighting

  const material = new MeshStandardMaterial({ map: grass, roughness: 0.95 });
  // Keep three.js lighting and shadows, only change how the colour is picked.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sandMap = { value: sand };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHeight;\nvarying float vHeight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeight = aHeight;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D sandMap;\nvarying float vHeight;')
      .replace('#include <map_fragment>', /* glsl */ `
        vec4 grassColor = texture2D(map, vMapUv);
        vec4 sandColor = texture2D(sandMap, vMapUv * 1.5);
        vec4 ground = mix(sandColor, grassColor, smoothstep(0.16, 0.24, vHeight));
        ground.rgb *= mix(0.5, 1.0, smoothstep(-0.7, 0.0, vHeight)); // darker deeper down
        diffuseColor *= ground;
      `);
  };

  const ground = new Mesh(geometry, material);
  ground.receiveShadow = true;

  const planet = new Group();
  planet.name = 'planet';
  planet.add(ground);

  // Placeholder rocks so shadows are visible until the models arrive (part 4).
  const rockMat = new MeshStandardMaterial({ color: 0x8a8378, roughness: 1, flatShading: true });
  for (const [lat, lon, size] of [[18, 4, 0.45], [12, -6, 0.3], [22, -3, 0.35]]) {
    const rock = new Mesh(new DodecahedronGeometry(size, 0), rockMat);
    rock.castShadow = rock.receiveShadow = true;
    placeOnPlanet(rock, lat, lon, { offset: size * 0.3 });
    planet.add(rock);
  }

  return planet;
}
