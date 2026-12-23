import type { Appearance, Layout } from '@shop/contracts';
import type { Box } from './isometric';
import { keyboardLayouts } from './layouts';
import { caseBox, cornersOf, frame, Kit, Keycaps, Shadow } from './solids';

export function KitDrawing({
  layout,
  colours,
}: {
  layout: Layout;
  colours: Appearance;
}) {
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

export function KeycapSetDrawing({
  id,
  layout: layoutName,
  colours,
  whole,
  blank,
}: {
  id: string;
  layout: Layout;
  colours: Appearance;
  /** Or else only around Enter, where all three colours of a set meet. */
  whole?: boolean;
  /** Leaves out the legends. */
  blank?: boolean;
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
      <Keycaps id={id} keys={keys} colours={colours} blank={blank} />
    </svg>
  );
}

/** The layout that shows most of a set without getting too small. */
export const shownLayout = (layouts: Layout[]): Layout =>
  layouts.includes('65') ? '65' : '60';
