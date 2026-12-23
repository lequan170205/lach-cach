import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { readPicks, settle, toOptions } from '@/features/builder/build';
import { Guide } from '@/features/builder/components/guide';
import { LoadingStudio } from '@/features/builder/components/loading-studio';
import { listParts } from '@/features/catalog/api';

type Props = PageProps<'/builder/guide'>;

export const metadata: Metadata = {
  title: 'Building guide',
  description: 'How to put your keyboard together, step by step.',
  // There is one for every combination.
  robots: { index: false },
};

export default function GuidePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<LoadingStudio title="Building guide" />}>
      <GuideFor searchParams={searchParams} />
    </Suspense>
  );
}

async function GuideFor({ searchParams }: Pick<Props, 'searchParams'>) {
  const params = await searchParams;
  const build = settle(
    toOptions(await listParts()),
    readPicks((name) => [params[name]].flat()[0] ?? null),
  );
  // Without a kit there is nothing to put anything into.
  if (!build.kit) redirect('/builder');
  return <Guide build={build} />;
}
