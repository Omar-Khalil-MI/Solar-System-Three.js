export enum Phase {
    Input,
    Fixed, // fixed time step (physics)
    Update, // once per frame, variable dt (animation, gameplay)
    Camera,
    Render,
}
export interface FrameContext {
    dt: number;
    alpha: number;
}
export interface System {
    readonly phase: Phase;
    update(ctx: FrameContext): void;
}
