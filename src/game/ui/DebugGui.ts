import GUI from 'lil-gui';
import type { Sun } from '@game/components/Sun';
import type { Sea } from '@game/components/Sea';
import type { Atmosphere } from '@game/components/Atmosphere';

export function createDebugGui({ sun, sea, atmosphere }: {
  sun: Sun; sea: Sea; atmosphere: Atmosphere;
}): GUI {
  const gui = new GUI({ title: 'Tiny Planet' });
  gui.add(sun, 'speed', -0.5, 0.5, 0.01).name('sun speed');

  const water = gui.addFolder('Water');
  const u = sea.material.uniforms;
  water.add(u.uWaveScale, 'value', 0, 3, 0.05).name('wave height');

  const air = gui.addFolder('Atmosphere');
  const a = atmosphere.material.uniforms;
  air.add(a.uEnabled, 'value').name('show');
  air.add(a.uDensity, 'value', 0, 4, 0.05).name('density');
  air.add(a.uSunIntensity, 'value', 0, 60, 1).name('sun intensity');
  return gui;
}
