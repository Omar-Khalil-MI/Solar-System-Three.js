import {
    DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene,
    WebGLRenderTarget,
    type Camera, type ShaderMaterial, type WebGLRenderer,
} from 'three';

// Two-step rendering:
// 1. Draw the scene into an off-screen texture (colour + depth), in HDR
//    (half float) so bright values survive until tone mapping.
// 2. Draw one rectangle covering the screen with a "pass" material that
//    reads those textures and writes the final image.
// The pass material must declare `tScene` and `tDepth` sampler2D uniforms.
export class FullScreenPass {
    private readonly target: WebGLRenderTarget;
    private readonly quadScene = new Scene();
    private readonly quadCamera = new OrthographicCamera(); // unused by the quad shader
    private readonly quad: Mesh<PlaneGeometry, ShaderMaterial>;

    constructor(passMaterial: ShaderMaterial) {
        this.target = new WebGLRenderTarget(1, 1, {
            type: HalfFloatType,
            samples: 4, // antialiasing for the off-screen render
            depthTexture: new DepthTexture(1, 1),
        });

        passMaterial.uniforms.tScene.value = this.target.texture;
        passMaterial.uniforms.tDepth.value = this.target.depthTexture;
        this.quad = new Mesh(new PlaneGeometry(2, 2), passMaterial);
        this.quadScene.add(this.quad);
    }

    public setSize(width: number, height: number): void {
        this.target.setSize(width, height);
    }

    public render(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
        renderer.setRenderTarget(this.target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.render(this.quadScene, this.quadCamera);
    }

    public dispose(): void {
        this.target.dispose();
        this.quad.geometry.dispose();
    }
}
