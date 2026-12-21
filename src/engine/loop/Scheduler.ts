import { injectable, multiInject } from 'inversify';
import type { FrameContext, Phase, System } from './System';
import { TYPES } from '../di/Symbols';

@injectable()
export class Scheduler {
    constructor(@multiInject(TYPES.System) private readonly systems: System[]) {}

    public register(system: System): void {
        this.systems.push(system);
    }

    public run(phase: Phase, ctx: FrameContext): void {
        for (const s of this.systems) {
            if (s.phase === phase) s.update(ctx);
        }
    }
}
