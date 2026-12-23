import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Finder } from '@/features/builder/components/finder';
import { LoadingStudio } from '@/features/builder/components/loading-studio';
import { getStock, listParts } from '@/features/catalog/api';

export const metadata: Metadata = {
  title: 'Find your keyboard',
  description:
    'Say how it should feel, sound and look, and see the keyboard that fits you and your budget.',
  // The answers are part of the address, but not another page.
  alternates: { canonical: '/find' },
};

export default function FindPage() {
  return (
    <Suspense fallback={<LoadingStudio title="Find your keyboard" />}>
      <Questions />
    </Suspense>
  );
}

async function Questions() {
  await connection();
  const parts = await listParts();
  const stock = await getStock(
    parts.flatMap(({ variants }) => variants.map(({ sku }) => sku)),
  );
  return <Finder parts={parts} stock={stock} />;
}
