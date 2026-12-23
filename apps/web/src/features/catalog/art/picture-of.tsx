import { addressOf, PICTURE_WIDTHS, type Picture } from './pictures';

/** The pictures have no background, so that they lie on any mat. */
export function PictureOf({
  picture,
  widths = PICTURE_WIDTHS,
  sizes,
  detail,
  alt = '',
  isMain,
  className,
}: {
  picture: Picture;
  widths?: number[];
  /** How wide it is on the page, as for an `<img>`. */
  sizes: string;
  /** Another picture of the same thing. */
  detail?: string;
  alt?: string;
  /** What visitors look at first. */
  isMain?: boolean;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- all sizes exist already
    <img
      src={addressOf(picture, widths.at(-1)!, detail)}
      srcSet={widths
        .map((width) => `${addressOf(picture, width, detail)} ${width}w`)
        .join(', ')}
      sizes={sizes}
      alt={alt}
      loading={isMain ? 'eager' : 'lazy'}
      fetchPriority={isMain ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}
