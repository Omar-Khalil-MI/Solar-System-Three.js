export interface PhysicsConfig {
    readonly fixedTimeStep: number;
    readonly interpolation: boolean;
    readonly maxFrameDelta: number; // longest frame (seconds) the loop will simulate
}
