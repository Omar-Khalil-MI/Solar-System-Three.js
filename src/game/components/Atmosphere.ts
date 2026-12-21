import { ShaderMaterial, Vector3, type Camera } from 'three';
import { PLANET_RADIUS } from '@game/world/Terrain';

export const ATMOSPHERE_RADIUS = PLANET_RADIUS * 1.25;

// Atmospheric scattering, ray-marched per pixel as a full-screen pass:
// 1. The scene is first rendered to a texture together with its depth buffer
//    (see engine/render/FullScreenPass.ts). From the depth we know how far away the
//    visible surface is at this pixel: ground, sea, moon, or nothing (space).
// 2. Shoot a ray from the camera through this pixel and walk along the part
//    that is inside the atmosphere shell, stopping at that surface.
//    At each step sunlight arrives (unless the planet blocks it), some of it
//    is scattered towards the camera, and some is lost on the way.
// 3. Air molecules (Rayleigh) scatter blue much more than red -> blue sky,
//    orange sunsets. Dust (Mie) scatters all colours, mostly forward -> the
//    bright halo around the sun.

const fragmentShader = /* glsl */ `
  #define VIEW_STEPS 20
  #define LIGHT_STEPS 8
  #define PI 3.14159265

  uniform vec3 uSunDir;
  uniform float uSunIntensity;
  uniform float uPlanetRadius;
  uniform float uAtmosphereRadius;
  uniform vec3 uRayleigh;      // scattering per unit length, per colour (blue biggest)
  uniform float uMie;
  uniform float uRayleighHeight; // density halves roughly every 0.7 of these
  uniform float uMieHeight;
  uniform float uDensity;      // GUI multiplier
  uniform bool uEnabled;
  uniform sampler2D tScene;    // the rendered scene (colour)
  uniform sampler2D tDepth;    // ... and its depth buffer
  uniform mat4 uInvProjection;
  uniform mat4 uCameraWorld;
  uniform vec3 uCameraPos;
  varying vec2 vUv;

  // Where does the ray (ro + t*rd) enter and leave a sphere at the origin?
  vec2 raySphere(vec3 ro, vec3 rd, float r) {
    float b = dot(ro, rd);
    float c = dot(ro, ro) - r * r;
    float d = b * b - c;
    if (d < 0.0) return vec2(1e5, -1e5); // miss
    d = sqrt(d);
    return vec2(-b - d, -b + d);
  }

  // Air gets thinner with altitude (exponential falloff).
  vec2 density(vec3 p) {
    float h = max(length(p) - uPlanetRadius, 0.0);
    return vec2(exp(-h / uRayleighHeight), exp(-h / uMieHeight)) * uDensity;
  }

  vec4 finish(vec3 color) {
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return gl_FragColor;
  }

  void main() {
    vec3 scene = texture2D(tScene, vUv).rgb;
    if (!uEnabled) { gl_FragColor = finish(scene); return; }

    // Depth buffer value -> world position of the surface seen at this pixel.
    float depth = texture2D(tDepth, vUv).x;
    vec4 view = uInvProjection * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
    vec3 surface = (uCameraWorld * vec4(view.xyz / view.w, 1.0)).xyz;

    vec3 ro = uCameraPos;
    vec3 rd = normalize(surface - ro);
    float surfaceDist = depth >= 1.0 ? 1e9 : length(surface - ro); // 1.0 = empty space

    vec2 atmo = raySphere(ro, rd, uAtmosphereRadius);
    float tStart = max(atmo.x, 0.0);
    float tEnd = min(atmo.y, surfaceDist);
    if (atmo.x > atmo.y || tEnd <= tStart) { gl_FragColor = finish(scene); return; }

    float ds = (tEnd - tStart) / float(VIEW_STEPS);
    vec3 L = normalize(uSunDir);
    vec3 sumR = vec3(0.0), sumM = vec3(0.0);
    vec2 viewDepth = vec2(0.0); // air (Rayleigh, Mie) passed through so far

    // Random offset per pixel: turns visible step "bands" into fine noise.
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);

    for (int i = 0; i < VIEW_STEPS; i++) {
      vec3 p = ro + rd * (tStart + (float(i) + jitter) * ds);
      vec2 d = density(p) * ds;
      viewDepth += d;

      // Is this point in the planet's shadow? If not, how much air does
      // sunlight cross to get here?
      // Planet's shadow, with a soft edge: how close does the ray towards the
      // sun pass by the planet centre? Inside the planet = dark, just outside
      // it = fading in (a hard cut shows as straight lines in thick air).
      float tc = -dot(p, L);
      float closest = tc > 0.0 ? length(p + L * tc) : length(p);
      float lit = smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.08, closest);
      if (lit <= 0.0) continue;
      float lightLen = raySphere(p, L, uAtmosphereRadius).y;
      float ls = lightLen / float(LIGHT_STEPS);
      vec2 lightDepth = vec2(0.0);
      for (int j = 0; j < LIGHT_STEPS; j++) {
        lightDepth += density(p + L * (float(j) + 0.5) * ls) * ls;
      }

      // Light lost on the way in (from the sun) and out (to the camera).
      vec2 depth = viewDepth + lightDepth;
      vec3 transmittance = exp(-(uRayleigh * depth.x + uMie * 1.1 * depth.y));
      sumR += d.x * transmittance * lit;
      sumM += d.y * transmittance * lit;
    }

    // Phase functions: how much light turns towards the camera at this angle.
    float mu = dot(rd, L);
    float phaseR = 3.0 / (16.0 * PI) * (1.0 + mu * mu);
    float g = 0.76;
    float phaseM = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + mu * mu))
                 / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));

    vec3 color = uSunIntensity * (sumR * uRayleigh * phaseR + sumM * uMie * phaseM);

    // What is behind (ground, stars) is dimmed by the air in front of it.
    vec3 behind = exp(-(uRayleigh * viewDepth.x + uMie * 1.1 * viewDepth.y));
    gl_FragColor = finish(scene * behind + color);
  }
`;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0); // full-screen quad, no camera
  }
`;

// The atmosphere is not an object in the scene: it is a material for a
// full-screen pass that runs after the scene is drawn: hand `material` to
// RendererService.setPostPass().
export class Atmosphere {
  public readonly material: ShaderMaterial;

  constructor(sunDirection: Vector3, camera: Camera) {
    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: null },     // set by FullScreenPass
        tDepth: { value: null },
        uInvProjection: { value: camera.projectionMatrixInverse },
        uCameraWorld: { value: camera.matrixWorld },
        uCameraPos: { value: camera.position },
        uEnabled: { value: true },
        uSunDir: { value: sunDirection }, // same Vector3, updated by the sun
        uSunIntensity: { value: 16 },
        uPlanetRadius: { value: PLANET_RADIUS },
        uAtmosphereRadius: { value: ATMOSPHERE_RADIUS },
        uRayleigh: { value: new Vector3(0.025, 0.06, 0.145) }, // ~ 1/wavelength^4
        uMie: { value: 0.03 },
        uRayleighHeight: { value: 0.55 },
        uMieHeight: { value: 0.25 },
        uDensity: { value: 1 },
      },
    });
  }

  public dispose(): void {
    this.material.dispose();
  }
}
