import { injectable } from 'inversify';
import { Phase, type FrameContext, type System } from './System';
import type { Behaviour } from './Behaviour';

@injectable()
export class BehaviourSystem implements System {
    public readonly phase = Phase.Update;
    private readonly behaviours = new Set<Behaviour>();

    public add(...behaviours: Behaviour[]): void {
        for (const b of behaviours) this.behaviours.add(b);
    }

    public remove(...behaviours: Behaviour[]): void {
        for (const b of behaviours) this.behaviours.delete(b);
    }

    public update({ dt }: FrameContext): void {
        for (const b of this.behaviours) b.update(dt);
    }
}
