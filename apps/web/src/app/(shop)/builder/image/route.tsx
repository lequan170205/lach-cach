import type { NextRequest } from 'next/server';
import {
  picksOf,
  readPicks,
  settle,
  toOptions,
} from '@/features/builder/build';
import { titleOf } from '@/features/builder/describe';
import { listParts } from '@/features/catalog/api';
import { BuildArt } from '@/features/catalog/art/build-art';
import { matOf } from '@/features/catalog/art/mat';
import { pictureOfBuild } from '@/features/catalog/art/pictures';
import { showcase, showcasePicture } from '@/features/catalog/art/showcase';
import { layoutOf } from '@/features/model/layouts';
import { shareImage } from '@/features/catalog/share-image';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const build = settle(
    toOptions(await listParts()),
    readPicks((name) => searchParams.get(name)),
  );
  const { kit, switches, keycaps } = build;
  const { slug, specs, appearance } = kit ?? showcase.kit;

  const picture = kit
    ? pictureOfBuild(Object.values(picksOf(build)))
    : showcasePicture;

  return shareImage({
    ...(picture
      ? { picture, isBuild: true }
      : {
          drawing: (
            <BuildArt
              layout={layoutOf(slug, specs.layout)}
              kit={appearance}
              {...{ switches, keycaps }}
              blank
            />
          ),
        }),
    mat: matOf(appearance),
    title: titleOf(build) ?? 'Build your own keyboard',
  });
}
