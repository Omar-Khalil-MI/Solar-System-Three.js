# Solar-System-Three.js
A simple solar system scene for the computer graphics project. Inspired by  SebLague (Sebastian Lague)

A tiny planet with an island, an animated sea, a moon, a ray-marched atmosphere and a sun that circles it for a day/night cycle, built with [three.js](https://threejs.org/) and TypeScript.

Texture and asset sources are listed in [CREDITS.md](CREDITS.md).

## Running

```bash
npm install
npm run dev      # dev server with hot reload
npm run build    # type-check (tsc) and build to dist/
npm run preview  # serve the built dist/
```

Pushing to `main` builds the project and deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`).

## Project structure

The code is organised like a small game engine: a reusable **engine** that knows nothing about planets, and the **game** built on top of it. Objects are wired together by dependency injection ([InversifyJS](https://inversify.io/)).

```
src/
├── main.ts                     Entry point: builds the DI container, sets up the camera, loads the scene, starts the loop
├── styles/main.css
├── engine/                     Reusable, game-independent code
│   ├── di/
│   │   ├── Container.ts        Registers every service, system and scene
│   │   └── Symbols.ts          Injection tokens (TYPES)
│   ├── loop/
│   │   ├── GameLoop.ts         Frame loop: fixed steps, then the phases, then render
│   │   ├── Scheduler.ts        Runs every registered System in a given Phase
│   │   ├── System.ts           System interface and the Phase enum
│   │   ├── Behaviour.ts        Interface for components with per-frame logic: update(dt)
│   │   └── BehaviourSystem.ts  Calls update(dt) on every registered Behaviour
│   ├── physics/
│   │   └── PhysicsConfig.ts    Fixed time step, interpolation, max frame delta
│   ├── render/
│   │   ├── RendererService.ts  WebGLRenderer (shadows, tone mapping) and optional post pass
│   │   ├── FullScreenPass.ts   Renders the scene to a texture, then a full-screen shader over it
│   │   ├── CameraRig.ts        CameraRig interface and OrbitCameraRig (camera + OrbitControls)
│   │   └── Viewport.ts         Watches the container size and notifies resize listeners
│   └── scene/
│       └── SceneManager.ts     BaseScene and the SceneManager holding the active scene and camera rig
└── game/                       Everything specific to this project
    ├── config/
    │   └── GameConfig.ts       Global settings passed to the engine
    ├── scenes/
    │   └── TinyPlanet.scene.ts Builds the world: creates components, loads textures, registers behaviours
    ├── components/
    │   ├── Planet.ts           Ground mesh shaped by the terrain, sand/grass/rock shader
    │   ├── Sea.ts              Water sphere with waves, foam and reflections (Behaviour)
    │   ├── Atmosphere.ts       Rayleigh/Mie scattering shader, used as the post pass
    │   ├── Sun.ts              Visible sun that orbits the planet and moves the light (Behaviour)
    │   ├── Moon.ts             Moon orbiting on a pivot (Behaviour)
    │   ├── Lights.ts           Ambient light and the shadow-casting sun light
    │   └── Skybox.ts           Cube-map star background
    ├── world/
    │   ├── Terrain.ts          Planet shape: noise heights, island mask, hollow filling
    │   └── placeOnPlanet.ts    Stands an object on the ground at a latitude/longitude
    └── ui/
        └── DebugGui.ts         lil-gui panel (sun speed, waves, atmosphere)
```

Imports use path aliases: `@engine/...`, `@game/...` and `@/...` for `src/...` (set in both `tsconfig.json` and `vite.config.ts`).

## How a frame runs

`GameLoop` runs once per animation frame:

1. **`Phase.Fixed`**: zero or more fixed-size steps (`GameConfig.fixedTimeStep`) for physics.
2. **`Phase.Update`**: once per frame with the real time step. `BehaviourSystem` runs here and updates the sun, moon and sea.
3. The camera rig updates (orbit controls with damping).
4. **`Phase.Render`**: systems that need to run just before drawing.
5. `RendererService` draws the active scene. If the scene set a post pass (the atmosphere), the scene is drawn to an HDR texture first and the pass shader draws the final image.

## Extending it

- **New component with per-frame logic:** write a class that implements `Behaviour` (`update(dt)`), add its `object` to the scene, and register it in the scene with `addBehaviours(...)`.
- **New system:** implement `System` with a `phase`, bind it in `engine/di/Container.ts` and add it to `TYPES.System` (`toService`), like `BehaviourSystem`.
- **New scene:** extend `BaseScene` (`init()` / `dispose()`), bind it in the container with a token from `Symbols.ts`, and pass it to `SceneManager.setScene()`.
