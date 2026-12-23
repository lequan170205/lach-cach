'use client';

import type { ProductDetail } from '@shop/contracts';
import { useState, type ReactNode } from 'react';
import { formatVnd } from '@/shared/format';
import { matOf } from '../art/mat';
import { ProductArt } from '../art/product-art';

export function VariantPicker({
  product,
  breadcrumb,
  heading,
  purchase,
  terms,
}: {
  product: ProductDetail;
  breadcrumb: ReactNode;
  heading: ReactNode;
  /** What to show for buying each variant, by SKU. */
  purchase: Record<string, ReactNode>;
  terms: ReactNode;
}) {
  const [sku, setSku] = useState(product.variants[0]?.sku);
  const selected =
    product.variants.find((variant) => variant.sku === sku) ??
    product.variants[0];
  if (!selected) return null;

  return (
    <section
      className="bleed pt-5 pb-12 transition-colors duration-500 ease-out motion-reduce:transition-none lg:pb-16"
      style={{ background: matOf(selected.appearance) }}
    >
      {breadcrumb}
      <div className="mt-4 grid items-center gap-x-14 gap-y-6 lg:grid-cols-[1.45fr_1fr]">
        <div className="aspect-[3/2] sm:aspect-[2/1] lg:aspect-[4/3]">
          <ProductArt
            specs={product.specs}
            appearance={selected.appearance}
            whole
          />
        </div>
        <div>
          {heading}
          <p
            className="mt-4 text-3xl font-bold tabular-nums"
            aria-live="polite"
          >
            {formatVnd(selected.priceVnd)}
          </p>
          {product.variants.length === 1 && (
            <p className="mt-1 font-medium">{selected.name}</p>
          )}
          {product.variants.length > 1 && (
            <fieldset className="mt-6">
              <legend className="text-sm font-medium">Variant</legend>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {product.variants.map((variant) => (
                  <button
                    key={variant.sku}
                    type="button"
                    aria-pressed={variant.sku === selected.sku}
                    onClick={() => setSku(variant.sku)}
                    className="keycap flex min-h-12 cursor-pointer items-center gap-2.5 px-3 text-sm font-medium"
                  >
                    <span
                      className="size-4 rounded-[5px] ring-1 ring-ink/25"
                      style={{ background: variant.appearance.base }}
                    />
                    {variant.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div key={selected.sku} className="mt-7">
            {purchase[selected.sku]}
          </div>
          {terms}
        </div>
      </div>
    </section>
  );
}
