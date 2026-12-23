import { PictureOf } from '@/features/catalog/art/picture-of';
import { BUILD_WIDTHS, type Picture } from '@/features/catalog/art/pictures';

/** A whole keyboard on its mat. */
export function BuildPicture({
  picture,
  mat,
  sizes = '16rem',
}: {
  picture: Picture | null;
  mat: string;
  sizes?: string;
}) {
  return (
    <span className="block p-3" style={{ background: mat }}>
      <span className="block aspect-[5/2]">
        {picture && (
          <PictureOf
            {...{ picture, sizes }}
            widths={BUILD_WIDTHS}
            className="size-full object-contain transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
          />
        )}
      </span>
    </span>
  );
}
