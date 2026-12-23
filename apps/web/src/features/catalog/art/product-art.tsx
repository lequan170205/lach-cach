'use client';

// Drawn in the browser too, or every page would carry its drawings twice: once
// as HTML and once more as data for React.
import type { Appearance, ProductSpecs } from '@shop/contracts';
import { useId } from 'react';
import {
  keyboardLayouts,
  layoutOf,
  shownLayout,
} from '@/features/model/layouts';
import { matOf } from './mat';
import { PictureOf } from './picture-of';
import { pictureOf } from './pictures';
import { KeycapSetDrawing, KitDrawing } from './product-drawing';
import { ServiceArt } from './service-art';
import { SwitchArt } from './switch-art';

interface Props {
  slug: string;
  specs: ProductSpecs;
  appearance: Appearance;
}

/** Shows a product: its picture or, if there is none yet, a drawing. */
export function ProductArt({
  whole,
  sizes,
  alt,
  ...product
}: Props & {
  /** All of it, even if it gets small. */
  whole?: boolean;
  /** How wide it is on the page, as for an `<img>`. */
  sizes: string;
  /** Leave it out where the name of the product stands next to it. */
  alt?: string;
}) {
  const { slug, specs, appearance } = product;
  const picture = pictureOf(slug, specs, appearance);
  if (!picture) return <Drawing {...product} whole={whole} />;
  return (
    <PictureOf
      picture={picture}
      detail={specs.kind === 'keycap-set' && !whole ? 'close' : undefined}
      {...{ sizes, alt }}
      isMain={whole}
      className="size-full object-cover"
    />
  );
}

/** From the data alone: specs give the shape, the variant the colours. */
function Drawing({
  slug,
  specs,
  appearance,
  whole,
}: Props & { whole?: boolean }) {
  const id = useId();
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <div className="grid size-full place-items-center p-[5%]">
          <KitDrawing
            layout={layoutOf(slug, specs.layout)}
            colours={appearance}
          />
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
          layout={keyboardLayouts[shownLayout(specs.layouts)]}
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
    case 'service':
      return <ServiceArt colours={appearance} className="size-full" />;
  }
}

/** A product on its mat, wherever something small has to show which one it is. */
export function ProductTile({
  className,
  sizes = '12rem',
  ...product
}: Props & { className?: string; sizes?: string }) {
  return (
    <div
      className={`aspect-[4/3] overflow-hidden ${className ?? ''}`}
      style={{ background: matOf(product.appearance) }}
    >
      <ProductArt {...product} sizes={sizes} />
    </div>
  );
}
