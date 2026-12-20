import GUI from 'lil-gui';

export function createGui({ sun }) {
  const gui = new GUI({ title: 'Tiny Planet' });
  gui.add(sun, 'speed', -0.5, 0.5, 0.01).name('sun speed');
  return gui;
}
