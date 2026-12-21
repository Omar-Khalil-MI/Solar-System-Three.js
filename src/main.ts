import 'reflect-metadata';
import './styles/main.css';
import { createAppContainer } from '@engine/di/Container';
import type { SceneManager } from '@engine/scene/SceneManager';
import { TYPES } from '@engine/di/Symbols';
import type { OrbitCameraRig } from '@engine/render/CameraRig';
import type { GameLoop } from '@engine/loop/GameLoop';
import type { TinyPlanetScene } from '@game/scenes/TinyPlanet.scene';
import { PLANET_RADIUS } from '@game/world/Terrain';

function setupCamera(rig: OrbitCameraRig): void {
    rig.camera.fov = 50;
    rig.camera.far = 2000;
    rig.camera.position.set(0, 14, 38);
    rig.camera.updateProjectionMatrix();

    rig.controls.enablePan = false;
    rig.controls.minDistance = PLANET_RADIUS * 1.4;
    rig.controls.maxDistance = PLANET_RADIUS * 15;
}

async function main() {
    const appRoot = document.getElementById('app')!;
    const container = createAppContainer(appRoot);

    const sceneManager = container.get<SceneManager>(TYPES.SceneManager);
    const gameLoop = container.get<GameLoop>(TYPES.GameLoop);
    const gameplayScene = container.get<TinyPlanetScene>(TYPES.TinyPlanetScene);
    const cameraRig = container.get<OrbitCameraRig>(TYPES.OrbitCameraRig);

    setupCamera(cameraRig);

    // must not be unbound like passing (sceneManager.start)
    sceneManager.setCameraRig(cameraRig);
    await sceneManager.setScene(gameplayScene); // loads textures before the first frame
    gameLoop.start();
}

main().catch((err) => console.error(err));
