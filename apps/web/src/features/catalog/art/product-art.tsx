'use client';

// Drawn in the browser too, or every page would carry its drawings twice: once
// as HTML and once more as data for React.
import type { Appearance, ProductSpecs } from '@shop/contracts';
import { useId } from 'react';
import { matOf } from './mat';
import { KeycapSetDrawing, KitDrawing, shownLayout } from './product-drawing';
import { SwitchArt } from './switch-art';

/** Draws a product from its own data: specs give the shape, the variant the colours. */
export function ProductArt({
  specs,
  appearance,
  whole,
}: {
  specs: ProductSpecs;
  appearance: Appearance;
  /** All of it, even if it gets small. */
  whole?: boolean;
}) {
  const id = useId();
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <div className="grid size-full place-items-center p-[5%]">
          <KitDrawing layout={specs.layout} colours={appearance} />
        </div>
      );
    case 'switch':
      return (
        <div className="grid size-full place-items-center">
          <SwitchArt colours={appearance} className="h-[80%]" />
        </div>
      );
    case 'keycap-set': {
      const art = (
        <KeycapSetDrawing
          id={id}
          layout={shownLayout(specs.layouts)}
          colours={appearance}
          whole={whole}
        />
      );
      return whole ? (
        <div className="grid size-full place-items-center p-[2%]">{art}</div>
      ) : (
        art
      );
    }
  }
}

/** A product on its mat, wherever something small has to show which one it is. */
export function ProductTile({
  specs,
  appearance,
  className,
}: {
  specs: ProductSpecs;
  appearance: Appearance;
  className?: string;
}) {
  return (
    <div
      className={`aspect-[4/3] overflow-hidden ${className ?? ''}`}
      style={{ background: matOf(appearance) }}
    >
      <ProductArt specs={specs} appearance={appearance} />
    </div>
  );
}
