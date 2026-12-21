import { AmbientLight, DirectionalLight } from 'three';

export class Lights {
  public readonly ambient: AmbientLight;
  public readonly sunLight: DirectionalLight;

  constructor(planetRadius: number) {
    // Faint blue fill so the night side is dark but not pitch black.
    this.ambient = new AmbientLight(0x6070a0, 0.25);

    // The sun is so far away its rays are parallel: a DirectionalLight.
    // Its position only sets the direction; the Sun component moves it every frame.
    const sunLight = new DirectionalLight(0xfff1dd, 3);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;

    // Shadow camera = orthographic box around the planet and the moon orbit.
    const r = planetRadius * 2.5;
    const cam = sunLight.shadow.camera;
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
    cam.near = 1; cam.far = planetRadius * 8;
    this.sunLight = sunLight;
  }

  // Everything that has to be added to the scene (the light's target too).
  public get objects() {
    return [this.ambient, this.sunLight, this.sunLight.target];
  }
}
