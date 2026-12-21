// Global settings of the game, read by the engine through the DI container.
export class GameConfig {
    static readonly fixedTimeStep: number = 1 / 60; // seconds per physics step
    static readonly interpolation: boolean = false;
    static readonly maxFrameDelta: number = 0.1; // avoid jumps after a tab switch
}
