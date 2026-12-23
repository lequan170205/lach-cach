import { describe, expect, it } from 'vitest';
import { seedProducts } from '../../../../api/src/database/seed/products';
import { extraServices } from './extra-services';

const kits = (quantity: number) => ({
  quantity,
  specs: seedProducts.find(({ specs }) => specs.kind === 'keyboard-kit')!.specs,
});
const service = { quantity: 2, specs: { kind: 'service' } } as const;

describe('extraServices', () => {
  it('counts keyboards to build that have no kit', () => {
    expect(extraServices([service])).toBe(2);
    expect(extraServices([service, kits(1)])).toBe(1);
    expect(extraServices([service, kits(3)])).toBe(0);
    expect(extraServices([kits(1)])).toBe(0);
  });
});
