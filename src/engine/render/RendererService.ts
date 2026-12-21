import * as THREE from 'three';
import type { ResizeListener, Viewport } from './Viewport';
import { inject, injectable } from 'inversify';
import { TYPES } from '@engine/di/Symbols';
import { FullScreenPass } from './FullScreenPass';

@injectable()
export class RendererService implements ResizeListener {
    public readonly instance: THREE.WebGLRenderer;
    private postPass: FullScreenPass | null = null;

    constructor(
        @inject(TYPES.ContainerElement) container: HTMLElement,
        @inject(TYPES.Viewport) private readonly viewport: Viewport,
    ) {
        this.instance = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance',
        });

        this.instance.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.instance.setSize(window.innerWidth, window.innerHeight);
        this.instance.shadowMap.enabled = true;
        this.instance.shadowMap.type = THREE.PCFShadowMap;
        this.instance.toneMapping = THREE.ACESFilmicToneMapping; // HDR -> screen
        this.instance.toneMappingExposure = 1.0;

        container.appendChild(this.instance.domElement);
        viewport.subscribe(this);
    }

    public resize(width: number, height: number): void {
        const pr = Math.min(window.devicePixelRatio, 2);
        this.instance.setPixelRatio(pr);
        this.instance.setSize(width, height);
        this.postPass?.setSize(width * pr, height * pr);
    }

    // Route rendering through a full-screen post-processing material
    // (see FullScreenPass), or pass null to render straight to the screen.
    public setPostPass(material: THREE.ShaderMaterial | null): void {
        this.postPass?.dispose();
        this.postPass = material ? new FullScreenPass(material) : null;
        if (this.postPass) {
            const { width, height } = this.viewport.size;
            const pr = this.instance.getPixelRatio();
            this.postPass.setSize(width * pr, height * pr);
        }
    }

    public render(scene: THREE.Scene, camera: THREE.Camera): void {
        if (this.postPass) this.postPass.render(this.instance, scene, camera);
        else this.instance.render(scene, camera);
    }

    public setAnimationLoop(callback: ((time: number) => void) | null) {
        this.instance.setAnimationLoop(callback);
    }

    public dispose(): void {
        this.postPass?.dispose();
        this.instance.dispose();
    }
}
