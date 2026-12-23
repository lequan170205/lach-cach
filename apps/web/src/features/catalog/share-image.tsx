import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';
import sharp from 'sharp';
import {
  BUILD_ASPECT,
  BUILD_WIDTHS,
  PICTURE_ASPECT,
  PICTURE_WIDTHS,
  type Picture,
} from './art/pictures';

export const shareImageSize = { width: 1200, height: 630 };
const LARGEST = { width: 1040, height: 370 };

/** The picture that chat apps and social networks show for a link. */
export async function shareImage({
  mat,
  title,
  ...shown
}: {
  mat: string;
  title: string;
} & (
  | { picture: Picture; isBuild?: boolean }
  /** An SVG without text: the renderer cannot draw text inside a picture. */
  | { drawing: ReactElement }
)): Promise<ImageResponse> {
  const { src, width, height } =
    'picture' in shown
      ? await photograph(shown.picture, shown.isBuild)
      : await drawn(shown.drawing);

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '44px 80px 52px',
        background: mat,
        color: '#17233a',
        fontFamily: 'Archivo',
      }}
    >
      <div style={{ fontSize: 30, fontWeight: 800 }}>Lach Cach</div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- not a web page */}
        <img {...{ src, width, height }} />
      </div>
      <div style={{ fontSize: 44, fontWeight: 800 }}>{title}</div>
    </div>,
    {
      ...shareImageSize,
      fonts: [await loadFont()],
      // The same link always gives the same picture, unless a product is
      // renamed or taken off sale.
      headers: { 'Cache-Control': 'public, max-age=86400' },
    },
  );
}

/** The renderer cannot read WebP. */
async function photograph({ file }: Picture, isBuild = false) {
  const [, middle] = isBuild ? BUILD_WIDTHS : PICTURE_WIDTHS;
  const aspect = isBuild ? BUILD_ASPECT : PICTURE_ASPECT;
  // Has some room around it already.
  const height = LARGEST.height + 50;
  const png = await sharp(
    join(process.cwd(), 'public/pictures', `${file}-${middle}.webp`),
  )
    .png()
    .toBuffer();
  return {
    src: `data:image/png;base64,${png.toString('base64')}`,
    ...{ width: height * aspect, height },
  };
}

async function drawn(drawing: ReactElement) {
  // Next.js refuses a static import, which would be a mistake in a page.
  const { renderToStaticMarkup } = await import('react-dom/server');
  const markup = renderToStaticMarkup(drawing);
  const [, , width = 1, height = 1] =
    /viewBox="([^"]+)"/.exec(markup)?.[1]?.split(' ').map(Number) ?? [];
  const scale = Math.min(LARGEST.width / width, LARGEST.height / height);
  return {
    src: toDataUrl(markup),
    ...{ width: width * scale, height: height * scale },
  };
}

/** The renderer does not know components inside an SVG, only finished markup. */
function toDataUrl(markup: string): string {
  const file = markup.replace(
    '<svg',
    '<svg xmlns="http://www.w3.org/2000/svg"',
  );
  return `data:image/svg+xml;base64,${Buffer.from(file).toString('base64')}`;
}

/** The fonts of the site are in a format that the renderer cannot read. */
const loadFont = async () => ({
  name: 'Archivo',
  weight: 800 as const,
  data: await readFile(
    join(process.cwd(), 'assets/archivo-latin-800-normal.woff'),
  ),
});
