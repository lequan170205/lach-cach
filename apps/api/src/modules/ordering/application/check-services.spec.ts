import { describe, expect, it } from 'vitest';
import { checkServices } from './check-services.js';

const variants = new Map([
  [
    'KIT',
    {
      specs: {
        kind: 'keyboard-kit',
        layout: '65',
        mount: 'gasket',
        caseMaterial: 'abs',
        switchPins: 5,
        wireless: true,
      },
    },
  ],
  ['BUILD', { specs: { kind: 'service' } }],
  ['BUILD-LUBED', { specs: { kind: 'service' } }],
] as const);

const check = (lines: Record<string, number>) => () =>
  checkServices(
    Object.entries(lines).map(([sku, quantity]) => ({ sku, quantity })),
    new Map([...variants].map(([sku, { specs }]) => [sku, { specs }])),
  );

describe('checkServices', () => {
  it('builds as many keyboards as there are kits', () => {
    expect(check({ KIT: 2, BUILD: 1, 'BUILD-LUBED': 1 })).not.toThrow();
  });

  it('allows kits that nobody has to build', () => {
    expect(check({ KIT: 2 })).not.toThrow();
  });

  it('refuses to build what is not in the order', () => {
    expect(check({ BUILD: 1 })).toThrow(/fewer kits/);
    expect(check({ KIT: 1, BUILD: 1, 'BUILD-LUBED': 1 })).toThrow(/fewer kits/);
  });
});
