// A component with per-frame logic (like a script attached to an object).
// Scenes register behaviours with the BehaviourSystem, which calls update()
// once per frame with the seconds since the last frame, so movement speed
// does not depend on the monitor's frame rate.
export interface Behaviour {
    update(dt: number): void;
}
