import { inject, injectable } from 'inversify';
import type GUI from 'lil-gui';
import { BaseScene, type SceneManager } from '@engine/scene/SceneManager';
import { TYPES } from '@engine/di/Symbols';
import type { RendererService } from '@engine/render/RendererService';
import { BehaviourSystem } from '@engine/loop/BehaviourSystem';
import type { Behaviour } from '@engine/loop/Behaviour';
import { PLANET_RADIUS } from '@game/world/Terrain';
import { Lights } from '@game/components/Lights';
import { Sun } from '@game/components/Sun';
import { Moon } from '@game/components/Moon';
import { Planet } from '@game/components/Planet';
import { Sea } from '@game/components/Sea';
import { Atmosphere } from '@game/components/Atmosphere';
import { loadSkybox } from '@game/components/Skybox';
import { createDebugGui } from '@game/ui/DebugGui';

// A small planet with an island, a sea, a moon, an atmosphere, and a sun
// circling it for a day/night cycle.
@injectable()
export class TinyPlanetScene extends BaseScene {
    private readonly behaviours: Behaviour[] = [];
    private gui: GUI | null = null;

    constructor(
        @inject(TYPES.SceneManager) private readonly sceneMgr: SceneManager,
        @inject(TYPES.RendererService) private readonly renderer: RendererService,
        @inject(BehaviourSystem) private readonly behaviourSystem: BehaviourSystem,
    ) {
        super();
    }

    public async init(): Promise<void> {
        const cameraRig = this.sceneMgr.cameraRig;
        if (!cameraRig) throw new Error('TinyPlanetScene needs a camera rig set first');

        const lights = new Lights(PLANET_RADIUS);
        const sun = new Sun(lights.sunLight, PLANET_RADIUS);
        const moon = new Moon(PLANET_RADIUS);
        this.scene.add(...lights.objects, sun.object, moon.object);

        // Everything that needs files (textures, later models) loads here.
        const skybox = await loadSkybox();
        this.scene.background = skybox;
        const [planet, sea] = await Promise.all([
            Planet.load(),
            Sea.load(sun.direction, skybox),
        ]);
        this.scene.add(planet.object, sea.object);

        // The atmosphere is a post-processing pass, not an object in the scene.
        const atmosphere = new Atmosphere(sun.direction, cameraRig.camera);
        this.renderer.setPostPass(atmosphere.material);

        this.addBehaviours(sun, moon, sea);
        this.gui = createDebugGui({ sun, sea, atmosphere });
    }

    private addBehaviours(...behaviours: Behaviour[]): void {
        this.behaviours.push(...behaviours);
        this.behaviourSystem.add(...behaviours);
    }

    public dispose(): void {
        this.behaviourSystem.remove(...this.behaviours);
        this.behaviours.length = 0;
        this.renderer.setPostPass(null);
        this.gui?.destroy();
        this.gui = null;
        this.scene.clear();
    }
}
