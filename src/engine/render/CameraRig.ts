import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ResizeListener, Viewport } from './Viewport';
import { inject, injectable } from 'inversify';
import { TYPES } from '@engine/di/Symbols';

export interface CameraRig extends ResizeListener {
    readonly camera: THREE.Camera;
    update(delta: number): void;
    dispose(): void;
}

@injectable()
export class OrbitCameraRig implements CameraRig {
    public readonly camera: THREE.PerspectiveCamera;
    public readonly controls: OrbitControls;
    private readonly unsubscribeResize: () => void;

    constructor(
        @inject(TYPES.ContainerElement) container: HTMLElement,
        @inject(TYPES.Viewport) viewport: Viewport,
    ) {
        this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
        this.controls = new OrbitControls(this.camera, container);
        this.controls.enableDamping = true; // smooth stop; needs update() every frame
        this.unsubscribeResize = viewport.subscribe(this);
    }

    public update(delta: number): void {
        this.controls.update(delta);
    }

    public resize(width: number, height: number): void {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    public dispose(): void {
        this.unsubscribeResize();
        this.controls.dispose();
    }
}
