import { cameraFor, explodedView } from '@/features/model/camera';
import { BUILT_HEIGHT } from '@/features/model/kits';
import { PictureOf } from './picture-of';
import { layers } from './pictures';

/** How far apart the parts float, in millimetres. */
export const LIFT = 80;
export const EXPLODED_ASPECT = 1.2;
/** Leaves room for the parts above the keyboard. */
export const EXPLODED_HEIGHT = BUILT_HEIGHT + LIFT * 2;

/** The height of a storey, as a share of the picture. */
const storeyIn = (width: number, depth: number) => {
  const { position, target, angle } = cameraFor(
    explodedView,
    { width, depth, height: EXPLODED_HEIGHT },
    EXPLODED_ASPECT,
  );
  const distance = Math.hypot(...position.map((each, i) => each - target[i]!));
  const seen = 2 * distance * Math.tan((angle * Math.PI) / 360);
  return (LIFT * Math.cos((explodedView.height * Math.PI) / 180)) / seen;
};

/** A keyboard taken apart: keycaps above switches above the kit. */
export function ExplodedPictures({
  size: { width, depth },
  className,
}: {
  size: { width: number; depth: number };
  className?: string;
}) {
  const storey = storeyIn(width, depth);
  return (
    <div className={`relative ${className ?? ''}`}>
      {['kit', 'switches', 'keycaps'].map((part, i) => {
        const picture = layers[part];
        return (
          picture && (
            <div
              key={part}
              className={i > 0 ? 'explode absolute inset-0' : ''}
              style={{
                ['--together' as string]: `${(storey * i * 100).toFixed(1)}%`,
              }}
            >
              <PictureOf
                picture={picture}
                sizes="(min-width: 64rem) 42rem, 100vw"
                className="w-full"
              />
            </div>
          )
        );
      })}
    </div>
  );
}
