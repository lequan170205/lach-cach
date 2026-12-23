import type { Appearance } from '@shop/contracts';
import { darken, lighten } from '@/shared/colour';
import { roundedBox, type Box } from './isometric';
import { cornersOf, frame, Shadow, Solid } from './solids';

/** How deep the stem goes down, in keyboard units. */
const TRAVEL = 0.17;

/** A box around the middle, `size` wide and deep. */
const centred = (
  [width, depth]: [number, number],
  z: number,
  height: number,
  taper = 0,
): Box => ({ x: -width / 2, y: -depth / 2, z, width, depth, height, taper });

const body = centred([1.12, 1.12], 0, 1.1);
const hole = { ...centred([0.62, 0.5], 0.93, 0), radius: 0.08 };

/** One switch, close up. The stem follows the class `key`, like a key does. */
export function SwitchArt({
  colours: { base, detail, accent },
  pressed,
  className,
}: {
  colours: Appearance;
  pressed?: boolean;
  className?: string;
}) {
  // The stem never shows below the edge of the hole it sinks into.
  const above = roundedBox({ ...hole, height: 1 }).body;
  const clipId = `stem-${[base, detail, accent].join('').replaceAll('#', '')}`;

  return (
    <svg
      viewBox={frame(
        [...cornersOf({ ...body, z: -0.3 }), [0, 0, 1.62], [-0.8, 0.75, -0.3]],
        4,
      )}
      className={className}
      aria-hidden="true"
    >
      <Shadow boxes={[shadow]} radius={0.12} />
      <Solid box={{ ...pin, x: -0.34, y: 0.12 }} colour="#c89a4a" />
      <Solid box={{ ...pin, x: 0.2, y: 0.3 }} colour="#c89a4a" />
      <Solid box={centred([0.3, 0.3], -0.24, 0.3)} colour={darken(base, 18)} />

      <Solid box={centred([0.92, 0.92], 0, 0.4, -0.05)} colour={base} />
      <Solid box={centred([1.12, 1.12], 0.4, 0.07)} colour={lighten(base, 6)} />
      <Solid box={centred([1.02, 1.02], 0.47, 0.46, 0.13)} colour={detail} />
      {/* The clips that hold the two halves together. */}
      <Solid box={{ ...clip, x: -0.36 }} colour={darken(detail, 14)} />
      <Solid box={{ ...clip, x: 0.2 }} colour={darken(detail, 14)} />

      <path d={roundedBox(hole).top} fill={darken(detail, 42)} />
      <clipPath id={clipId}>
        <path d={above} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <g
          className="key"
          data-pressed={pressed}
          style={{ ['--travel' as string]: `${TRAVEL * 40}px` }}
        >
          <Solid box={centred([0.5, 0.38], 0.72, 0.36)} colour={accent} />
          {/* The cross that a keycap sits on, painted from back to front. */}
          <Solid
            box={{ ...centred([0.1, 0.13], 1.08, 0.24), y: -0.17 }}
            colour={accent}
          />
          <Solid box={centred([0.36, 0.1], 1.08, 0.24)} colour={accent} />
          <Solid
            box={{ ...centred([0.1, 0.12], 1.08, 0.24), y: 0.05 }}
            colour={accent}
          />
        </g>
      </g>
    </svg>
  );
}

/** Shorter than the switch, or it would reach out of the picture. */
const shadow = { ...centred([1, 1], -0.3, 0.45), height: 0.45 };
const pin = { z: -0.3, width: 0.08, depth: 0.05, height: 0.36 };
const clip = { y: 0.47, z: 0.46, width: 0.1, depth: 0.045, height: 0.13 };
