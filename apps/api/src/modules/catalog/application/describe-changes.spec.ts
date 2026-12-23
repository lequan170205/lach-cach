import { Money } from '../../../shared/domain/money.js';
import type { ProductSnapshot } from '../domain/product.js';
import { describeChanges } from './describe-changes.js';

const black = { base: '#111111', accent: '#222222', detail: '#333333' };
const before: ProductSnapshot = {
  id: '5b0f7e2c-3c9e-4c55-9d5c-0d9f0a3c1a11',
  slug: 'kailh-box-navy',
  name: 'Kailh BOX Navy',
  brand: 'Kailh',
  description: 'Switch linear',
  specs: {
    kind: 'switch',
    feel: 'linear',
    pins: 5,
    actuationGrams: 45,
    travelMm: 4,
    silent: false,
  },
  status: 'published',
  variants: [
    {
      sku: 'A',
      name: 'Box of 35',
      price: Money.vnd(100),
      packSize: 35,
      appearance: black,
    },
    {
      sku: 'B',
      name: 'Box of 70',
      price: Money.vnd(200),
      packSize: 70,
      appearance: black,
    },
  ],
};
const [a, b] = before.variants as [
  ProductSnapshot['variants'][0],
  ProductSnapshot['variants'][0],
];

describe('describeChanges', () => {
  it('finds nothing in an identical copy, whatever the order of its keys', () => {
    const { kind, ...rest } = before.specs;
    const copy = structuredClone({ ...rest, kind }) as typeof before.specs;
    expect(describeChanges(before, { ...before, specs: copy })).toEqual([]);
  });

  it('gives the old and the new price', () => {
    const variants = [{ ...a, price: Money.vnd(150) }, b];
    expect(describeChanges(before, { ...before, variants })).toEqual([
      { field: 'price', sku: 'A', from: 100, to: 150 },
    ]);
  });

  it('gives the old and the new pack size', () => {
    const variants = [{ ...a, packSize: 36 }, b];
    expect(describeChanges(before, { ...before, variants })).toEqual([
      { field: 'packSize', sku: 'A', from: 35, to: 36 },
    ]);
  });

  it('names added and removed variants', () => {
    const variants = [a, { ...b, sku: 'C', name: 'Box of 110' }];
    expect(describeChanges(before, { ...before, variants })).toEqual([
      { field: 'variant', sku: 'C', to: 'Box of 110' },
      { field: 'variant', sku: 'B', from: 'Box of 70' },
    ]);
  });

  it('mentions a new description without quoting it', () => {
    expect(describeChanges(before, { ...before, description: '…' })).toEqual([
      { field: 'description' },
    ]);
  });

  it('notices a new order of the variants', () => {
    expect(describeChanges(before, { ...before, variants: [b, a] })).toEqual([
      { field: 'variantOrder' },
    ]);
  });
});
