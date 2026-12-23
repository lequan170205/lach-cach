import { describe, expect, it } from 'vitest';
import type { SpecsOf } from './build';
import { voiceOf } from './voice';

const kit: SpecsOf<'keyboard-kit'> = {
  kind: 'keyboard-kit',
  layout: '65',
  mount: 'gasket',
  caseMaterial: 'aluminium',
  switchPins: 5,
  wireless: true,
};
const linear: SpecsOf<'switch'> = {
  kind: 'switch',
  feel: 'linear',
  pins: 5,
  actuationGrams: 45,
  travelMm: 4,
  silent: false,
};

describe('voiceOf', () => {
  it('only clicks for a clicky switch', () => {
    expect(voiceOf(kit, linear).click).toBe(0);
    expect(voiceOf(kit, { ...linear, feel: 'clicky' }).click).toBeGreaterThan(
      0,
    );
  });

  it('is much quieter for a silent switch', () => {
    const loud = voiceOf(kit, linear).volume;
    expect(voiceOf(kit, { ...linear, silent: true }).volume).toBeLessThan(
      loud / 3,
    );
  });

  it('is brighter and shorter in a plastic case', () => {
    const metal = voiceOf(kit, linear);
    const plastic = voiceOf({ ...kit, caseMaterial: 'abs' }, linear);
    expect(plastic.body).toBeGreaterThan(metal.body);
    expect(plastic.bodySeconds).toBeLessThan(metal.bodySeconds);
  });
});
