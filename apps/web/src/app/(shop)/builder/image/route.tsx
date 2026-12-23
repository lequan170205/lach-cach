import type { NextRequest } from 'next/server';
import { readPicks, settle, toOptions } from '@/features/builder/build';
import { titleOf } from '@/features/builder/describe';
import { listParts } from '@/features/catalog/api';
import { BuildArt } from '@/features/catalog/art/build-art';
import { matOf } from '@/features/catalog/art/mat';
import { showcase } from '@/features/catalog/art/showcase';
import { shareImage } from '@/features/catalog/share-image';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const build = settle(
    toOptions(await listParts()),
    readPicks((name) => searchParams.get(name)),
  );
  const { kit, switches, keycaps } = build;

  return shareImage({
    drawing: (
      <BuildArt
        layout={kit?.specs.layout ?? showcase.layout}
        kit={kit?.appearance ?? showcase.body}
        switches={switches}
        keycaps={kit ? keycaps : { id: '', appearance: showcase.keycaps }}
        blank
      />
    ),
    mat: matOf(kit?.appearance ?? showcase.body),
    title: titleOf(build) ?? 'Build your own keyboard',
  });
}
