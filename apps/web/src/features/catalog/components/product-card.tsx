import type { Part, ProductSummary } from '@shop/contracts';
import Link from 'next/link';
import { formatVnd } from '@/shared/format';
import { matOf } from '../art/mat';
import { ProductArt } from '../art/product-art';
import { specHeadline } from '../labels';

/** The builder's view of a product, cut down to what a card shows. */
export function summaryOf({
  slug,
  name,
  brand,
  specs,
  variants,
}: Part): ProductSummary {
  const [cheapest, ...others] = variants.toSorted(
    (a, b) => a.priceVnd - b.priceVnd,
  );
  const { priceVnd: priceFromVnd, packSize: fromPackSize } = cheapest!;
  return {
    ...{ slug, name, brand, specs, priceFromVnd, fromPackSize },
    hasPriceRange: others.some(({ priceVnd }) => priceVnd > priceFromVnd),
    appearances: variants.map(({ appearance }) => appearance),
  };
}

export function ProductCard({ product }: { product: ProductSummary }) {
  const [appearance] = product.appearances;
  // Variants can differ in pack size only, which needs no extra swatch.
  const swatches = [...new Set(product.appearances.map(({ base }) => base))];

  return (
    <article className="group relative">
      {appearance && (
        <div
          className="aspect-[4/3] overflow-hidden rounded-xl"
          style={{ background: matOf(appearance) }}
        >
          <div className="size-full transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none">
            <ProductArt
              slug={product.slug}
              specs={product.specs}
              appearance={appearance}
              sizes="(min-width: 76rem) 24rem, (min-width: 64rem) 33vw, 50vw"
            />
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4">
        <h3 className="leading-snug font-semibold sm:text-lg">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0"
          >
            {product.name}
          </Link>
        </h3>
        {swatches.length > 1 && (
          <p className="mt-1.5 flex shrink-0 gap-1">
            <span className="sr-only">{swatches.length} colours</span>
            {swatches.map((colour) => (
              <span
                key={colour}
                className="size-3.5 rounded-[4px] ring-1 ring-ink/20"
                style={{ background: colour }}
              />
            ))}
          </p>
        )}
      </div>
      <p className="text-sm text-muted">{specHeadline(product.specs)}</p>
      <p className="mt-1 font-medium tabular-nums">
        {product.hasPriceRange && 'From '}
        {formatVnd(product.priceFromVnd)}
        {product.fromPackSize > 1 && (
          <span className="font-normal text-muted">
            {' '}
            for {product.fromPackSize}
          </span>
        )}
      </p>
    </article>
  );
}

export const productGrid =
  'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3';

export function ProductGridSkeleton({ count }: { count: number }) {
  return (
    <div className={productGrid} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <div className="aspect-[4/3] animate-pulse rounded-xl bg-tile motion-reduce:animate-none" />
          <div className="mt-4 h-5 w-1/2 rounded bg-tile" />
          <div className="mt-2 h-4 w-1/3 rounded bg-tile" />
        </div>
      ))}
    </div>
  );
}
