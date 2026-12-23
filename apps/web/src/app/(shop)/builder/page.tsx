import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import {
  picksOf,
  queryOf,
  readPicks,
  settle,
  toOptions,
} from '@/features/builder/build';
import { Builder } from '@/features/builder/components/builder';
import { LoadingStudio } from '@/features/builder/components/loading-studio';
import { titleOf } from '@/features/builder/describe';
import { getStock, listParts } from '@/features/catalog/api';

type Props = PageProps<'/builder'>;

/** Makes a shared link show the keyboard it leads to. */
export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const params = await searchParams;
  const build = settle(
    toOptions(await listParts()),
    readPicks((name) => [params[name]].flat()[0] ?? null),
  );
  const title = titleOf(build) ?? 'Keyboard Builder';
  const description =
    'Choose a kit, switches and keycaps, and see the keyboard and its total price right away.';
  return {
    title,
    description,
    // Every combination is the same page to a search engine.
    alternates: { canonical: '/builder' },
    openGraph: {
      title,
      description,
      images: {
        url: `/builder/image${queryOf(picksOf(build))}`,
        width: 1200,
        height: 630,
        alt: title,
      },
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default function BuilderPage() {
  return (
    <Suspense fallback={<LoadingStudio title="Keyboard Builder" />}>
      <Workbench />
    </Suspense>
  );
}

async function Workbench() {
  // Keeps the build independent of a running API.
  await connection();
  const parts = await listParts();
  const stock = await getStock(
    parts.flatMap(({ variants }) => variants.map(({ sku }) => sku)),
  );
  return <Builder parts={parts} stock={stock} />;
}
