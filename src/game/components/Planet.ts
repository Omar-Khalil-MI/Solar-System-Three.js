import {
  BufferAttribute, DodecahedronGeometry, Group, Mesh, MeshStandardMaterial,
  RepeatWrapping, SRGBColorSpace, SphereGeometry, TextureLoader, Vector3, type Texture,
} from 'three';
import { PLANET_RADIUS, SPHERE_SEGMENTS, terrainHeight } from '@game/world/Terrain';
import { placeOnPlanet } from '@game/world/placeOnPlanet';

export class Planet {
  private constructor(public readonly object: Group) {}

  public static async load(): Promise<Planet> {
    return new Planet(await buildPlanet());
  }
}

async function loadTexture(loader: TextureLoader, file: string): Promise<Texture> {
  const t = await loader.loadAsync(`${import.meta.env.BASE_URL}textures/${file}`);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8; // keeps the texture sharp at grazing angles
  return t;
}

// The ground: a sphere whose vertices are pushed in or out by terrainHeight().
// Each vertex also stores its height, and the fragment shader blends
// sand (near the water line) into grass (higher up).
async function buildPlanet(): Promise<Group> {
  const loader = new TextureLoader();
  const [grass, sand, rock] = await Promise.all([
    loadTexture(loader, 'grass.jpg'),
    loadTexture(loader, 'sand.jpg'),
    loadTexture(loader, 'rock.jpg'),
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

  // Slope: 0 = flat ground, 1 = vertical cliff (normal vs. "straight up").
  const normals = geometry.attributes.normal;
  const slopes = new Float32Array(pos.count);
  const up = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    up.fromBufferAttribute(pos, i).normalize();
    n.fromBufferAttribute(normals, i);
    slopes[i] = 1 - n.dot(up);
  }
  geometry.setAttribute('aSlope', new BufferAttribute(slopes, 1));

  const material = new MeshStandardMaterial({ map: grass, roughness: 0.95 });
  // Keep three.js lighting and shadows, only change how the colour is picked.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sandMap = { value: sand };
    shader.uniforms.rockMap = { value: rock };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHeight;\nattribute float aSlope;\nvarying float vHeight;\nvarying float vSlope;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeight = aHeight;\nvSlope = aSlope;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D sandMap;\nuniform sampler2D rockMap;\nvarying float vHeight;\nvarying float vSlope;')
      .replace('#include <map_fragment>', /* glsl */ `
        vec4 grassColor = texture2D(map, vMapUv);
        // Anti-tiling: the same texture, sampled much larger, makes big
        // lighter/darker patches so the repeat is not obvious.
        grassColor.rgb *= 0.7 + 0.6 * texture2D(map, vMapUv * 0.07).g;
        vec4 sandColor = texture2D(sandMap, vMapUv * 1.5);
        vec4 rockColor = texture2D(rockMap, vMapUv * 0.8);

        // Sand on the beach, grass above it, rock on steep slopes and high up.
        vec4 ground = mix(sandColor, grassColor, smoothstep(0.02, 0.07, vHeight));
        float rocky = max(smoothstep(0.08, 0.2, vSlope), smoothstep(0.9, 1.3, vHeight));
        ground = mix(ground, rockColor, rocky);
        ground.rgb *= mix(0.45, 1.0, smoothstep(-0.7, 0.0, vHeight)); // darker deeper down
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
  for (const [lat, lon, size] of [[10, 8, 0.45], [4, -4, 0.3], [16, 12, 0.35]]) {
    const rock = new Mesh(new DodecahedronGeometry(size, 0), rockMat);
    rock.castShadow = rock.receiveShadow = true;
    placeOnPlanet(rock, lat, lon, { offset: size * 0.3 });
    planet.add(rock);
  }

  return planet;
}
