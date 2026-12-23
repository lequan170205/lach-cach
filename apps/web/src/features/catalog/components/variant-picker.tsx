'use client';

import type { ProductDetail } from '@shop/contracts';
import { useState, type ReactNode } from 'react';
import { formatVnd } from '@/shared/format';
import { ProductArt } from '../art/product-art';

export function VariantPicker({
  product,
  heading,
  purchase,
  children,
}: {
  product: ProductDetail;
  heading: ReactNode;
  /** What to show for buying each variant, by SKU. */
  purchase: Record<string, ReactNode>;
  children: ReactNode;
}) {
  const [sku, setSku] = useState(product.variants[0]?.sku);
  const selected =
    product.variants.find((variant) => variant.sku === sku) ??
    product.variants[0];
  if (!selected) return null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
      <div className="aspect-[4/3] self-start overflow-hidden rounded-2xl bg-tile lg:sticky lg:top-6">
        <ProductArt specs={product.specs} appearance={selected.appearance} />
      </div>
      <div>
        {heading}
        <p
          className="mt-5 text-2xl font-semibold tabular-nums"
          aria-live="polite"
        >
          {formatVnd(selected.priceVnd)}
        </p>
        {product.variants.length > 1 && (
          <fieldset className="mt-6">
            <legend className="text-sm text-muted">Phiên bản</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {product.variants.map((variant) => (
                <button
                  key={variant.sku}
                  type="button"
                  aria-pressed={variant.sku === selected.sku}
                  onClick={() => setSku(variant.sku)}
                  className="keycap flex min-h-11 cursor-pointer items-center gap-2.5 px-4 text-sm font-medium"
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
        {children}
      </div>
    </div>
  );
}
