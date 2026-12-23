'use client';

import type { ProductDetail, ProductVariant } from '@shop/contracts';
import { useState } from 'react';
import { productView } from '@/features/model/camera';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import { ProductArt } from '../art/product-art';

/** The large picture of a product. A kit can be turned around as well. */
export function ProductStage({
  product: { slug, name, specs },
  variant: { name: variantName, appearance },
}: {
  product: ProductDetail;
  variant: ProductVariant;
}) {
  const [isLive, setIsLive] = useState(false);
  const picture = (
    <ProductArt
      {...{ slug, specs, appearance }}
      whole
      sizes="(min-width: 76rem) 44rem, (min-width: 64rem) 58vw, 100vw"
      alt={`${name}, ${variantName}`}
    />
  );
  const size = 'aspect-[3/2] lg:aspect-[4/3]';
  if (specs.kind !== 'keyboard-kit') {
    return <div className={size}>{picture}</div>;
  }

  return (
    <div>
      {isLive ? (
        <LiveKeyboard
          build={{ kit: { slug, specs, appearance } }}
          view={productView}
          hasViews
          className={size}
        >
          {picture}
        </LiveKeyboard>
      ) : (
        <>
          <div className={size}>{picture}</div>
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setIsLive(true)}
              className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium"
            >
              Turn it around in 3D
            </button>
          </div>
        </>
      )}
    </div>
  );
}
