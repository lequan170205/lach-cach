import type {
  AdminProduct,
  Appearance,
  ProductKind,
  ProductSpecs,
  ProductStatus,
} from '@shop/contracts';

/** What is in the form. Prices are kept as typed until they are sent. */
export interface ProductDraft {
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
  status: ProductStatus;
  variants: VariantDraft[];
}

export interface VariantDraft {
  /** Identifies the row while its SKU is still being typed. */
  key: string;
  sku: string;
  name: string;
  price: string;
  /** Only asked for switches. */
  packSize: string;
  appearance: Appearance;
}

const defaultSpecs: Record<ProductKind, ProductSpecs> = {
  'keyboard-kit': {
    kind: 'keyboard-kit',
    layout: '65',
    mount: 'gasket',
    caseMaterial: 'aluminium',
    switchPins: 5,
    wireless: false,
  },
  switch: {
    kind: 'switch',
    feel: 'linear',
    pins: 5,
    actuationGrams: 45,
    travelMm: 4,
    silent: false,
  },
  'keycap-set': {
    kind: 'keycap-set',
    profile: 'cherry',
    material: 'pbt',
    layouts: ['60', '65'],
  },
  service: { kind: 'service' },
};

export const emptyDraft = (kind: ProductKind): ProductDraft => ({
  slug: '',
  name: '',
  brand: '',
  description: '',
  specs: defaultSpecs[kind],
  status: 'draft',
  variants: [newVariant()],
});

export const newVariant = (previous?: VariantDraft): VariantDraft => ({
  key: crypto.randomUUID(),
  sku: '',
  name: '',
  price: previous?.price ?? '',
  packSize: previous?.packSize ?? '1',
  appearance: previous?.appearance ?? {
    base: '#e9e4d8',
    accent: '#cf3820',
    detail: '#17233a',
  },
});

export const toDraft = (product: AdminProduct): ProductDraft => ({
  slug: product.slug,
  name: product.name,
  brand: product.brand,
  description: product.description,
  specs: product.specs,
  status: product.status,
  variants: product.variants.map(({ priceVnd, packSize, ...variant }) => ({
    ...variant,
    packSize: String(packSize),
    key: variant.sku,
    price: priceVnd.toLocaleString('en-US'),
  })),
});

/** Still unchecked: the server action validates it against the contract. */
export const toInput = ({ variants, ...product }: ProductDraft) => ({
  ...product,
  variants: variants.map(({ sku, name, price, packSize, appearance }) => ({
    sku,
    name,
    appearance,
    packSize: product.specs.kind === 'switch' ? parseWhole(packSize) : 1,
    priceVnd: parseWhole(price),
  })),
});

/** Reads "175,000", "₫175,000" and "175000" alike. @returns NaN for none. */
export function parseWhole(text: string): number {
  const digits = text.replace(/[\s.,₫]/g, '');
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/** "BOX Navy 35" becomes "box-navy-35". */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}
