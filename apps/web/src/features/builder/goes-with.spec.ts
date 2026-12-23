import type { Part, ProductSpecs } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { goesWith } from './goes-with';

const kit = (layout: '65' | 'tkl', switchPins: 3 | 5): ProductSpecs => ({
  ...{ kind: 'keyboard-kit', layout, mount: 'tray', caseMaterial: 'abs' },
  ...{ switchPins, wireless: false },
});
const switches = (pins: 3 | 5): ProductSpecs => ({
  ...{ kind: 'switch', feel: 'linear', actuationGrams: 45, travelMm: 4 },
  ...{ pins, silent: false },
});
const keycaps = (...layouts: ('65' | 'tkl')[]): ProductSpecs => ({
  ...{ kind: 'keycap-set', profile: 'cherry', material: 'pbt', layouts },
});
const part = (slug: string, specs: ProductSpecs): Part =>
  ({ slug, name: slug, specs, variants: [] }) as unknown as Part;

const parts = [
  part('switch-3', switches(3)),
  part('switch-5', switches(5)),
  part('caps-65', keycaps('65')),
  part('caps-all', keycaps('65', 'tkl')),
  part('kit-65-3', kit('65', 3)),
  part('kit-tkl-5', kit('tkl', 5)),
];
const namesFor = (specs: ProductSpecs, count = 4) =>
  goesWith(specs, parts, count).map(({ slug }) => slug);

describe('goesWith', () => {
  it('suggests only keycaps and switches that fit a kit, taking turns', () => {
    expect(namesFor(kit('tkl', 3))).toEqual(['caps-all', 'switch-3']);
    expect(namesFor(kit('65', 5))).toEqual([
      ...['caps-65', 'switch-3', 'caps-all', 'switch-5'],
    ]);
  });

  it('suggests only kits that take a switch or a keycap set', () => {
    expect(namesFor(switches(5))).toEqual(['kit-tkl-5']);
    expect(namesFor(keycaps('65'))).toEqual(['kit-65-3']);
  });

  it('stops at the number asked for', () => {
    expect(namesFor(kit('65', 5), 2)).toHaveLength(2);
  });
});
