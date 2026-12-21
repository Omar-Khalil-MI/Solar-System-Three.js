import {
  DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene,
  WebGLRenderTarget,
} from 'three';

// Two-step rendering:
// 1. Draw the scene into an off-screen texture (colour + depth), in HDR
//    (half float) so bright values survive until tone mapping.
// 2. Draw one rectangle covering the screen with a "pass" material that
//    reads those textures (here: the atmosphere) and writes the final image.
class Composer {
  constructor(renderer, scene, camera, passMaterial) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: 4, // antialiasing for the off-screen render
      depthTexture: new DepthTexture(1, 1),
    });

    passMaterial.uniforms.tScene.value = this.target.texture;
    passMaterial.uniforms.tDepth.value = this.target.depthTexture;
    this.quadScene = new Scene();
    this.quadScene.add(new Mesh(new PlaneGeometry(2, 2), passMaterial));
    this.quadCamera = new OrthographicCamera(); // unused by the quad shader
  }

  setSize(width, height) {
    const pr = this.renderer.getPixelRatio();
    this.target.setSize(width * pr, height * pr);
  }

  render() {
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCamera);
  }
}

export { Composer };
