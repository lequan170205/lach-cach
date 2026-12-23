import { Box3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { shapeOf, type KitSpecs } from './kits';
import { caseOf, keycapOf, plateOf, switchOf } from './parts';

const specs = (layout: KitSpecs['layout']): KitSpecs => ({
  ...{ kind: 'keyboard-kit', layout, mount: 'gasket' },
  ...{ caseMaterial: 'aluminium', switchPins: 5, wireless: true },
});
const boxOf = (geometry: BufferGeometry) =>
  new Box3().setFromBufferAttribute(geometry.getAttribute('position') as never);

describe('caseOf', () => {
  it('has the size that the maker publishes', () => {
    const { min, max } = boxOf(caseOf(shapeOf('keychron-q1-max', specs('75'))));
    expect(max.x - min.x).toBeCloseTo(327.5);
    expect(max.z - min.z).toBeCloseTo(145);
    // Thicker at the back, because the keys lean towards the typist.
    expect(max.y - min.y).toBeGreaterThan(30);
  });

  it.each(['60', '65', '75', 'tkl'] as const)(
    'has room for all keys of an unknown %s%% kit',
    (layout) => {
      const shape = shapeOf('something-new', specs(layout));
      const { max } = boxOf(caseOf(shape));
      expect(max.x).toBeGreaterThan((shape.layout.width / 2) * 19.05);
      expect(max.z).toBeGreaterThan((shape.layout.height / 2) * 19.05);
    },
  );

  it('covers the edge of the plate', () => {
    const shape = shapeOf('kbdfans-tofu60-redux', specs('60'));
    const plate = boxOf(plateOf(shape));
    expect(plate.max.x).toBeLessThan(shape.width / 2);
    expect(plate.max.z).toBeLessThan(shape.depth / 2);
  });
});

describe('keycapOf', () => {
  it('leaves a gap to the next key', () => {
    const { min, max } = boxOf(keycapOf('cherry', 2, 1));
    expect(max.x - min.x).toBeCloseTo(18.1);
  });

  it('is as wide as its key', () => {
    const { min, max } = boxOf(keycapOf('oem', 5, 6.25));
    expect(max.x - min.x).toBeCloseTo(6.25 * 19.05 - 0.95);
  });

  it('knows that SA is tall and XDA is flat', () => {
    const tall = (profile: 'sa' | 'xda' | 'cherry', row: number) =>
      boxOf(keycapOf(profile, row, 1)).max.y;
    expect(tall('sa', 1)).toBeGreaterThan(tall('cherry', 1) + 3);
    expect(tall('xda', 1)).toBeCloseTo(tall('xda', 4));
  });
});

describe('switchOf', () => {
  it('stops at the plate and reaches through the circuit board', () => {
    const { bottom, stem } = switchOf('cross');
    expect(boxOf(bottom).max.x).toBeCloseTo(7.8);
    expect(boxOf(bottom).min.y).toBeLessThan(-6.6);
    expect(boxOf(stem).max.y).toBeCloseTo(11.55);
  });
});
