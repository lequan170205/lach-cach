import type { Appearance } from '@shop/contracts';
import { flatAt, project } from './isometric';
import { frame, Solid } from './solids';
import { legendOn } from '@/shared/colour';

/** A word spelled in keycaps, standing in a row. */
export function KeycapWord({
  word,
  colours,
  className,
}: {
  word: string;
  /** The last letter gets the accent. */
  colours: Appearance;
  className?: string;
}) {
  const letters = [...word];
  return (
    <svg
      viewBox={frame([
        [0, 0, 0],
        [0, 1, 0],
        [letters.length, 0, 0.55],
        [letters.length, 1, 0],
      ])}
      className={className}
      role="img"
      aria-label={word}
    >
      {letters
        .map((letter, index) => ({ letter, index }))
        .filter(({ letter }) => letter !== ' ')
        .reverse()
        .map(({ letter, index }) => {
          const colour =
            index === letters.length - 1
              ? colours.accent
              : index === 0
                ? colours.detail
                : colours.base;
          const [x, y] = project(index, 0, 0);
          return (
            <g key={index}>
              <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <Solid
                  box={{
                    ...{ x: 0.05, y: 0.05, z: 0 },
                    ...{ width: 0.9, depth: 0.9, height: 0.5, taper: 0.13 },
                  }}
                  colour={colour}
                />
              </g>
              <text
                transform={flatAt(index + 0.5, 0.68, 0.5)}
                fontSize={24}
                fontWeight={750}
                textAnchor="middle"
                fill={legendOn(colour)}
              >
                {letter}
              </text>
            </g>
          );
        })}
    </svg>
  );
}
