import { z } from 'zod';

export const LAYOUTS = ['60', '65', '75', 'tkl'] as const;
/** What a keyboard is made of. */
export const PART_KINDS = ['keyboard-kit', 'switch', 'keycap-set'] as const;
/** The shop also sells work: putting those parts together. */
export const PRODUCT_KINDS = [...PART_KINDS, 'service'] as const;
export const PRODUCT_SORTS = ['newest', 'price-asc', 'price-desc'] as const;

export const MAX_PAGE_SIZE = 48;

const layoutSchema = z.enum(LAYOUTS);

/** Technical specs differ per kind; `kind` tells the client which shape it got. */
export const productSpecsSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('keyboard-kit'),
    layout: layoutSchema,
    mount: z.enum(['gasket', 'top', 'tray']),
    caseMaterial: z.enum(['aluminium', 'polycarbonate', 'abs']),
    switchPins: z.union([z.literal(3), z.literal(5)]),
    wireless: z.boolean(),
  }),
  z.object({
    kind: z.literal('switch'),
    feel: z.enum(['linear', 'tactile', 'clicky']),
    pins: z.union([z.literal(3), z.literal(5)]),
    actuationGrams: z.int().positive(),
    travelMm: z.number().positive(),
    /** Damped at both ends of the travel. */
    silent: z.boolean(),
  }),
  z.object({
    kind: z.literal('keycap-set'),
    profile: z.enum(['cherry', 'oem', 'sa', 'xda']),
    material: z.enum(['pbt', 'abs']),
    layouts: z.array(layoutSchema).min(1),
  }),
  z.object({ kind: z.literal('service') }),
]);

/** Colours used to draw the product illustration. */
export const appearanceSchema = z.object({
  base: z.string(),
  accent: z.string(),
  detail: z.string(),
});

export const productVariantSchema = z.object({
  sku: z.string(),
  name: z.string(),
  /** Whole Vietnamese dong. VND has no minor unit. */
  priceVnd: z.int().nonnegative(),
  /** Pieces in the box. Only switches come in boxes of more than one. */
  packSize: z.int().positive(),
  appearance: appearanceSchema,
});

export const productSummarySchema = z.object({
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  specs: productSpecsSchema,
  priceFromVnd: z.int().nonnegative(),
  /** How many pieces that price buys. An older API does not say. */
  fromPackSize: z.int().positive().default(1),
  hasPriceRange: z.boolean(),
  appearances: z.array(appearanceSchema),
});

export const productDetailSchema = z.object({
  slug: z.string(),
  name: z.string(),
  brand: z.string(),
  description: z.string(),
  specs: productSpecsSchema,
  variants: z.array(productVariantSchema).min(1),
});

/** What the Keyboard Builder needs to know about a product. */
export const partSchema = productDetailSchema.omit({ description: true });
export const partListSchema = z.array(partSchema);

export const productListSchema = z.object({
  items: z.array(productSummarySchema),
  total: z.int().nonnegative(),
  page: z.int().positive(),
  pageSize: z.int().positive(),
  /** Brands matching every filter except the brand filter itself. */
  brands: z.array(z.object({ name: z.string(), count: z.int().positive() })),
});

export const listProductsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    kind: z.enum(PRODUCT_KINDS).optional(),
    brand: z.string().trim().min(1).max(80).optional(),
    minPrice: z.coerce.number().int().nonnegative().max(1e9).optional(),
    maxPrice: z.coerce.number().int().nonnegative().max(1e9).optional(),
    sort: z.enum(PRODUCT_SORTS).default('newest'),
    page: z.coerce.number().int().positive().max(10_000).default(1),
    pageSize: z.coerce.number().int().positive().max(MAX_PAGE_SIZE).default(12),
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    { path: ['minPrice'], message: 'minPrice must not exceed maxPrice' },
  );

export type Layout = z.infer<typeof layoutSchema>;
export type ProductKind = (typeof PRODUCT_KINDS)[number];
export type PartKind = (typeof PART_KINDS)[number];
export type ProductSort = (typeof PRODUCT_SORTS)[number];
export type ProductSpecs = z.infer<typeof productSpecsSchema>;
export type Appearance = z.infer<typeof appearanceSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;
export type ProductSummary = z.infer<typeof productSummarySchema>;
export type ProductDetail = z.infer<typeof productDetailSchema>;
export type Part = z.infer<typeof partSchema>;
export type ProductList = z.infer<typeof productListSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
