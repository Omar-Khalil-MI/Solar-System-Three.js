import {
  BufferAttribute, Color, Mesh, RepeatWrapping, ShaderMaterial, SphereGeometry,
  TextureLoader, Vector3, type CubeTexture, type Texture,
} from 'three';
import type { Behaviour } from '@engine/loop/Behaviour';
import { PLANET_RADIUS, SPHERE_SEGMENTS, terrainHeight } from '@game/world/Terrain';

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uWaveScale;
  attribute float aDepth;      // sea level minus ground height at this vertex
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec2 vUv;
  varying float vDepth;

  // One travelling sine wave. Returns its height and adds its slope to grad.
  float wave(vec3 p, vec3 dir, float k, float amp, float speed, inout vec3 grad) {
    float phase = k * dot(p, dir) + speed * uTime;
    grad += amp * k * cos(phase) * dir;
    return amp * sin(phase);
  }

  void main() {
    vec3 n = normalize(position);
    vec3 grad = vec3(0.0);
    float h = 0.0;
    h += wave(position, normalize(vec3(1.0, 0.2, 0.3)), 1.2, 0.06, 1.1, grad);
    h += wave(position, normalize(vec3(-0.3, 0.5, 1.0)), 2.3, 0.035, 1.7, grad);
    h += wave(position, normalize(vec3(0.6, -0.8, 0.2)), 3.7, 0.018, 2.3, grad);
    h += wave(position, normalize(vec3(-0.9, -0.1, -0.4)), 5.1, 0.01, 2.9, grad);
    // Waves die down in shallow water near the shore, so they do not wash
    // up over the beach and leave blinking puddles behind.
    float calm = uWaveScale * mix(0.15, 1.0, smoothstep(0.0, 0.4, aDepth));
    h *= calm;
    grad *= calm;

    // Where the ground is above sea level (aDepth < 0), keep the water
    // surface a little below it, so it can never show through dry land
    // or flicker against it (z-fighting). The ground mesh uses the same
    // vertex grid, so checking per vertex is enough.
    if (aDepth < 0.0) h = min(h, -aDepth - 0.05);

    // Tilt the normal against the slope (only the part along the surface).
    vec3 slope = grad - dot(grad, n) * n;
    vec3 waveNormal = normalize(n - slope);

    vec4 world = modelMatrix * vec4(position + n * h, 1.0);
    vWorldPos = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * waveNormal);
    vUv = uv;
    vDepth = aDepth + h;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSkyColor;
  uniform sampler2D uNormalMap;
  uniform samplerCube uEnvMap;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec2 vUv;
  varying float vDepth;

  vec3 normalSample(vec2 uv) { return texture2D(uNormalMap, uv).xyz * 2.0 - 1.0; }

  void main() {
    vec3 up = normalize(vWorldPos);        // planet is at the origin
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Small ripples: two copies of a normal map scrolling in different
    // directions, applied in a tangent frame built on the sphere.
    vec3 N = normalize(vNormalW);
    vec3 axis = abs(N.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0); // avoid the poles
    vec3 T = normalize(cross(axis, N));
    vec3 B = cross(N, T);
    vec2 uv = vUv * vec2(24.0, 12.0);
    vec3 ripple = normalSample(uv + uTime * vec2(0.010, 0.006))
                + normalSample(uv * 1.7 - uTime * vec2(0.008, 0.011));
    ripple = normalize(vec3(ripple.xy * 0.3, ripple.z));
    N = normalize(T * ripple.x + B * ripple.y + N * ripple.z);

    float day = smoothstep(-0.15, 0.25, dot(up, L)); // 0 on the night side

    // Base colour: turquoise in shallow water, dark blue in deep water.
    float shallow = 1.0 - smoothstep(0.0, 0.8, vDepth);
    vec3 water = mix(uDeepColor, uShallowColor, shallow);
    vec3 color = water * (0.06 + 0.9 * max(dot(N, L), 0.0) * day * uSunColor);

    // Fresnel: the flatter you look at water, the more it reflects.
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 R = reflect(-V, N);
    vec3 stars = textureCube(uEnvMap, vec3(-R.x, R.y, R.z)).rgb; // x flipped like scene.background
    vec3 reflection = mix(stars * 0.4, uSkyColor, day);
    color = mix(color, reflection, fresnel * 0.7);

    // Sun reflection: Blinn-Phong specular, a sharp glint plus a soft sheen.
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0);
    color += uSunColor * (pow(nh, 400.0) * 8.0 + pow(nh, 40.0) * 0.25) * day;

    // Foam where the water is very shallow, wobbling with time.
    float foam = smoothstep(0.07, 0.0, vDepth + 0.03 * sin(uTime * 2.0 + vWorldPos.x * 4.0 + vWorldPos.z * 3.0));
    color = mix(color, vec3(0.9) * (0.02 + 0.98 * day), foam * 0.8);

    float alpha = mix(0.95, 0.6, shallow); // see the sand through shallow water
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The sea: a second sphere at sea level drawn with our own shader.
export class Sea implements Behaviour {
  public readonly object: Mesh<SphereGeometry, ShaderMaterial>;

  private constructor(sunDirection: Vector3, envMap: CubeTexture, normalMap: Texture) {
    const geometry = new SphereGeometry(PLANET_RADIUS, ...SPHERE_SEGMENTS);
    const pos = geometry.attributes.position;
    const depth = new Float32Array(pos.count);
    const n = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      depth[i] = -terrainHeight(n.fromBufferAttribute(pos, i).normalize());
    }
    geometry.setAttribute('aDepth', new BufferAttribute(depth, 1));

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uWaveScale: { value: 1 },
        uSunDir: { value: sunDirection },          // same Vector3, updated by the sun
        uSunColor: { value: new Color(1.0, 0.93, 0.82) },
        uDeepColor: { value: new Color(0x0a3d6b) },
        uShallowColor: { value: new Color(0x2fb6b0) },
        uSkyColor: { value: new Color(0x6fa8dc) },
        uNormalMap: { value: normalMap },
        uEnvMap: { value: envMap },
      },
    });

    this.object = new Mesh(geometry, material);
    this.object.name = 'sea';
  }

  public static async load(sunDirection: Vector3, envMap: CubeTexture): Promise<Sea> {
    const normalMap = await new TextureLoader().loadAsync(
      `${import.meta.env.BASE_URL}textures/waternormals.jpg`,
    );
    normalMap.wrapS = normalMap.wrapT = RepeatWrapping;
    return new Sea(sunDirection, envMap, normalMap);
  }

  public get material(): ShaderMaterial {
    return this.object.material;
  }

  public update(dt: number): void {
    this.material.uniforms.uTime.value += dt;
  }
}
