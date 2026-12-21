import { inject, injectable } from 'inversify';
import { TYPES } from '@engine/di/Symbols';

export interface ResizeListener {
    resize(width: number, height: number): void;
}

// Watches the container element and tells every listener (renderer,
// camera, post-processing) its new size.
@injectable()
export class Viewport {
    private readonly listeners: Set<ResizeListener>;
    private readonly observer: ResizeObserver;

    constructor(@inject(TYPES.ContainerElement) private readonly container: HTMLElement) {
        this.listeners = new Set<ResizeListener>();
        this.observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            if (width > 0 && height > 0) {
                this.listeners.forEach((l) => l.resize(width, height));
            }
        });
        this.observer.observe(this.container);
    }

    public get size() {
        return { width: this.container.clientWidth, height: this.container.clientHeight };
    }

    public subscribe(listener: ResizeListener): () => void {
        this.listeners.add(listener);
        listener.resize(this.size.width, this.size.height);
        return () => this.listeners.delete(listener);
    }

    public dispose(): void {
        this.observer.disconnect();
        this.listeners.clear();
    }
}
