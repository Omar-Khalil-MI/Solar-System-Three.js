export const TYPES = {
    ContainerElement: Symbol.for('ContainerElement'),
    Viewport: Symbol.for('Viewport'),
    RendererService: Symbol.for('RendererService'),
    SceneManager: Symbol.for('SceneManager'),
    Scheduler: Symbol.for('Scheduler'),
    GameLoop: Symbol.for('GameLoop'),
    System: Symbol.for('System'),
    PhysicsConfig: Symbol.for('PhysicsConfig'),

    OrbitCameraRig: Symbol.for('OrbitCameraRig'),
    TinyPlanetScene: Symbol.for('TinyPlanetScene'),
} as const;
