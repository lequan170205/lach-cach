'use client';

// For the same reason as `product-art.tsx`.
import type { Appearance, Layout } from '@shop/contracts';
import { useId, type ReactNode } from 'react';
import { project } from './isometric';
import { keyboardLayouts } from './layouts';
import {
  CASE_HEIGHT,
  caseBox,
  cornersOf,
  frame,
  Kit,
  Keycaps,
  Shadow,
  SmallSwitch,
} from './solids';

/** How far apart the parts float, in keyboard units. */
const LIFT = 4.3;

/** A keyboard taken apart: keycaps above switches above the kit. */
export function ExplodedArt({
  layout,
  kit,
  switches,
  keycaps,
  className,
}: {
  layout: Layout;
  kit: Appearance;
  switches: Appearance;
  keycaps: Appearance;
  className?: string;
}) {
  const { width, height, keys } = keyboardLayouts[layout];
  const box = caseBox(layout);
  const farFirst = [...keys].sort((a, b) => a.y - b.y || b.x - a.x);

  return (
    <svg
      viewBox={frame([
        ...cornersOf({
          ...{ ...box, x: box.x - 0.5 },
          ...{ width: box.width + 0.6, depth: box.depth + 0.4 },
        }),
        [width, 0, CASE_HEIGHT + LIFT * 2 + 0.6],
        [0, height, CASE_HEIGHT + LIFT * 2],
      ])}
      className={className}
      aria-hidden="true"
    >
      <Shadow boxes={[box]} radius={0.45} />
      <Kit layout={layout} colours={kit} />
      <Floating storey={1} height={0.1}>
        <defs>
          <g id="small-switch">
            <SmallSwitch colours={switches} />
          </g>
        </defs>
        {farFirst.map((key) => {
          const [x, y] = project(key.x + key.width / 2, key.y + 0.5, 0);
          return (
            <use
              key={key.code}
              href="#small-switch"
              x={x.toFixed(1)}
              y={y.toFixed(1)}
            />
          );
        })}
      </Floating>
      <Floating storey={2} height={0.55}>
        <Keycaps id={useId()} keys={keys} colours={keycaps} />
      </Floating>
    </svg>
  );
}

function Floating({
  storey,
  height,
  children,
}: {
  storey: number;
  /** Above the plate once the keyboard is put together. */
  height: number;
  children: ReactNode;
}) {
  const [, up] = project(0, 0, CASE_HEIGHT + LIFT * storey);
  const [, down] = project(0, 0, LIFT * storey - height);
  return (
    <g transform={`translate(0 ${up.toFixed(1)})`}>
      <g
        className="explode"
        style={{ ['--together' as string]: `${Math.round(-down)}px` }}
      >
        {children}
      </g>
    </g>
  );
}
