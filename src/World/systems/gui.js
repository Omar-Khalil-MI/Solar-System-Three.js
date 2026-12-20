import GUI from 'lil-gui';

export function createGui({ sun, sea }) {
  const gui = new GUI({ title: 'Tiny Planet' });
  gui.add(sun, 'speed', -0.5, 0.5, 0.01).name('sun speed');

  const water = gui.addFolder('Water');
  const u = sea.material.uniforms;
  water.add(u.uWaveScale, 'value', 0, 3, 0.05).name('wave height');
  return gui;
}
