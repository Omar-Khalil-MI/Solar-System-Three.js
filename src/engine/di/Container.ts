import { Container } from 'inversify';
import { TYPES } from './Symbols';
import { Viewport } from '@engine/render/Viewport';
import { type CameraRig, OrbitCameraRig } from '@engine/render/CameraRig';
import { RendererService } from '@engine/render/RendererService';
import { SceneManager } from '@engine/scene/SceneManager';
import { GameLoop } from '@engine/loop/GameLoop';
import { Scheduler } from '@engine/loop/Scheduler';
import type { System } from '@engine/loop/System';
import { BehaviourSystem } from '@engine/loop/BehaviourSystem';
import type { PhysicsConfig } from '@engine/physics/PhysicsConfig';
import { GameConfig } from '@game/config/GameConfig';
import { TinyPlanetScene } from '@game/scenes/TinyPlanet.scene';

export function createAppContainer(rootElement: HTMLElement): Container {
    const container = new Container();

    container.bind<HTMLElement>(TYPES.ContainerElement).toConstantValue(rootElement);
    container.bind<Viewport>(TYPES.Viewport).to(Viewport).inSingletonScope();
    container
        .bind<RendererService>(TYPES.RendererService)
        .to(RendererService)
        .inSingletonScope();
    container.bind<SceneManager>(TYPES.SceneManager).to(SceneManager).inSingletonScope();
    container.bind<Scheduler>(TYPES.Scheduler).to(Scheduler).inSingletonScope();
    container.bind<GameLoop>(TYPES.GameLoop).to(GameLoop).inSingletonScope();
    container.bind<BehaviourSystem>(BehaviourSystem).toSelf().inSingletonScope();
    container.bind<System>(TYPES.System).toService(BehaviourSystem); // to map to one instance
    container.bind<PhysicsConfig>(TYPES.PhysicsConfig).toConstantValue({
        fixedTimeStep: GameConfig.fixedTimeStep,
        interpolation: GameConfig.interpolation,
        maxFrameDelta: GameConfig.maxFrameDelta,
    });

    container.bind<CameraRig>(TYPES.OrbitCameraRig).to(OrbitCameraRig).inTransientScope();
    container
        .bind<TinyPlanetScene>(TYPES.TinyPlanetScene)
        .to(TinyPlanetScene)
        .inTransientScope();

    return container;
}
