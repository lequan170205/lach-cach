import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import type { ReactElement } from 'react';
import { readPicks, settle, toOptions } from '@/features/builder/build';
import { titleOf } from '@/features/builder/describe';
import { listParts } from '@/features/catalog/api';
import { BuildArt } from '@/features/catalog/art/build-art';
import { caseSize } from '@/features/catalog/art/keyboard-art';
import { matOf } from '@/features/catalog/art/mat';
import { showcase } from '@/features/catalog/art/showcase';

const size = { width: 1200, height: 630 };

/** The renderer does not know components inside an SVG, only finished markup. */
async function toDataUrl(svg: ReactElement) {
  // Next.js refuses a static import, which would be a mistake in a page.
  const { renderToStaticMarkup } = await import('react-dom/server');
  const markup = renderToStaticMarkup(svg).replace(
    '<svg',
    '<svg xmlns="http://www.w3.org/2000/svg"',
  );
  return `data:image/svg+xml;base64,${Buffer.from(markup).toString('base64')}`;
}

/** The fonts of the site are in a format that the renderer cannot read. */
const font = async (name: string, subset: string) => ({
  name,
  weight: 800 as const,
  data: await readFile(
    join(process.cwd(), `assets/archivo-${subset}-800-normal.woff`),
  ),
});

/** The picture that chat apps and social networks show for a shared build. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const build = settle(
    toOptions(await listParts()),
    readPicks((name) => searchParams.get(name)),
  );
  const { kit, switches, keycaps } = build;
  const layout = kit?.specs.layout ?? showcase.layout;
  const board = caseSize(layout);
  const scale = Math.min(1040 / board.width, 370 / board.height);

  const picture = await toDataUrl(
    <BuildArt
      layout={layout}
      kit={kit?.appearance ?? showcase.body}
      switches={switches}
      keycaps={kit ? keycaps : { id: '', appearance: showcase.keycaps }}
      // The renderer cannot draw text inside a picture.
      blank
    />,
  );

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '44px 80px 52px',
        background: matOf(kit?.appearance ?? showcase.body),
        color: '#17233a',
        fontFamily: 'Archivo, Archivo Vietnamese',
      }}
    >
      <div style={{ fontSize: 30, fontWeight: 800 }}>Lách Cách</div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- not a web page */}
        <img
          src={picture}
          width={board.width * scale}
          height={board.height * scale}
        />
      </div>
      <div style={{ fontSize: 44, fontWeight: 800 }}>
        {titleOf(build) ?? 'Tự ráp bàn phím của bạn'}
      </div>
    </div>,
    {
      ...size,
      fonts: await Promise.all([
        font('Archivo', 'latin'),
        font('Archivo Vietnamese', 'vietnamese'),
      ]),
      // The same link always gives the same picture, unless a part is renamed
      // or taken off sale.
      headers: { 'Cache-Control': 'public, max-age=86400' },
    },
  );
}
