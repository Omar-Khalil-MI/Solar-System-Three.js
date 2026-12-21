# Solar-System-Three.js
A simple solar system scene for the computer graphics project. Inspired by  SebLague (Sebastian Lague)

A tiny planet with an island, an animated sea, a moon, a ray-marched atmosphere and a sun that circles it for a day/night cycle, built with [three.js](https://threejs.org/).

Texture and asset sources are listed in [CREDITS.md](CREDITS.md).

## Running

```bash
npm install
npm run dev      # dev server with hot reload
npm run build    # build to dist/
npm run preview  # serve the built dist/
```

Pushing to `main` builds the project and deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`).

## Project structure

`main.js` knows nothing about three.js: it only creates the `World` and starts it. The `World` builds everything from **components** (things in the scene) and **systems** (things that run the scene).

```
src/
├── main.js                  Entry point: creates the World, waits for init(), starts the loop
├── style.css
└── World/
    ├── World.js             Creates the camera, scene, renderer and objects; loads textures in init()
    ├── components/          Things that appear in the scene
    │   ├── scene.js         The three.js Scene
    │   ├── camera.js        PerspectiveCamera
    │   ├── lights.js        Ambient light and the shadow-casting sun light
    │   ├── sun.js           Visible sun that orbits the planet and moves the light
    │   ├── moon.js          Moon orbiting on a pivot
    │   ├── planet.js        Ground mesh shaped by the terrain, sand/grass/rock shader
    │   ├── sea.js           Water sphere with waves, foam and reflections
    │   ├── atmosphere.js    Rayleigh/Mie scattering shader, used as a full-screen pass
    │   └── skybox.js        Cube-map star background
    ├── systems/             Things that run the scene
    │   ├── renderer.js      WebGLRenderer (shadows, tone mapping)
    │   ├── Composer.js      Renders the scene to a texture, then the atmosphere pass over it
    │   ├── Loop.js          Animation loop: calls tick(delta) on every updatable, then draws
    │   ├── Resizer.js       Keeps the canvas, render target and camera matched to the window
    │   ├── controls.js      OrbitControls
    │   └── gui.js           lil-gui panel (sun speed, waves, atmosphere)
    └── utils/
        ├── terrain.js       Planet shape: noise heights, island mask, hollow filling
        └── placeOnPlanet.js Stands an object on the ground at a latitude/longitude
```

## How a frame runs

`Loop` runs once per animation frame. It calls `tick(delta)` on every object in `loop.updatables` (controls, sun, moon, sea), with `delta` in seconds so movement does not depend on the frame rate. Then the `Composer` draws the scene into an HDR texture and runs the atmosphere shader over it to produce the final image.

To animate a new object, give it a `tick(delta)` method and push it into `loop.updatables` in `World.js`.
