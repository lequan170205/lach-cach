'use client';

// Drawn in the browser too, or every page would carry its drawings twice: once
// as HTML and once more as data for React.
import type { Appearance, Layout, ProductSpecs } from '@shop/contracts';
import { keyboardLayouts } from './layouts';
import type { Box } from './isometric';
import { matOf } from './mat';
import { caseBox, cornersOf, frame, Kit, Keycaps, Shadow } from './solids';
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
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <div className="grid size-full place-items-center p-[5%]">
          <KitArt layout={specs.layout} colours={appearance} />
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
        <KeycapSetArt
          layout={specs.layouts.includes('65') ? '65' : '60'}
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

function KitArt({ layout, colours }: { layout: Layout; colours: Appearance }) {
  const box = caseBox(layout);
  return (
    <svg viewBox={frameWithShadow(box)} className="w-full" aria-hidden="true">
      <Shadow boxes={[box]} radius={0.45} />
      <Kit layout={layout} colours={colours} />
    </svg>
  );
}

const frameWithShadow = (box: Box) =>
  frame(
    cornersOf({
      ...{ ...box, x: box.x - box.height * 0.55 },
      ...{ width: box.width + box.height * 0.55, depth: box.depth + 0.4 },
    }),
  );

function KeycapSetArt({
  layout: layoutName,
  colours,
  whole,
}: {
  layout: Layout;
  colours: Appearance;
  /** Or else only around Enter, where all three colours of a set meet. */
  whole?: boolean;
}) {
  const { width, height, keys: all } = keyboardLayouts[layoutName];
  const left = width - 9.2;
  const keys = whole ? all : all.filter((key) => key.x + key.width > left - 1);
  return (
    <svg
      viewBox={
        whole
          ? frameWithShadow({
              ...{ x: 0, y: 0, z: 0 },
              ...{ width, depth: height, height: 0.5 },
            })
          : frame(
              [
                [left, 2.4, 0],
                [width + 0.2, 2.4, 0],
                [width - 3, 0.2, 0.5],
                [width - 3, height - 0.2, 0],
              ],
              0,
            )
      }
      preserveAspectRatio={whole ? undefined : 'xMaxYMid slice'}
      className={whole ? 'w-full' : 'size-full'}
      aria-hidden="true"
    >
      <Shadow
        boxes={keys.map((key) => ({
          ...{ x: key.x, y: key.y, z: 0 },
          ...{ width: key.width, depth: 1, height: 0.4 },
        }))}
        radius={0.1}
      />
      <Keycaps keys={keys} colours={colours} />
    </svg>
  );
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
