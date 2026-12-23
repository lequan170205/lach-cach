import { auditQuerySchema } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { listAudit } from '@/features/audit/api';
import { AuditTrail } from '@/features/audit/components/audit-trail';
import { getStaff } from '@/features/staff/session';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';

export const metadata: Metadata = { title: 'Activity' };

type Props = PageProps<'/admin/activity'>;

export default function AuditPage(props: Props) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AuditLog {...props} />
    </Suspense>
  );
}

async function AuditLog({ searchParams }: Props) {
  if ((await getStaff()).role !== 'admin') notFound();
  const query = parseParams(auditQuerySchema, await searchParams);
  const { items, next } = await listAudit(query);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Activity</h1>
      <p className="mt-2 text-muted">
        Every change made by the staff. Nobody can edit or delete it.
      </p>
      <div className="mt-6">
        {items.length > 0 ? (
          <AuditTrail entries={items} />
        ) : (
          <p className="rounded-xl bg-tile p-8 text-muted">
            No changes yet. Try shipping an order or editing a product.
          </p>
        )}
      </div>
      {next && (
        <Link
          href={`/admin/activity${toQuery({ ...query, before: next })}`}
          className="keycap mt-6 inline-block px-4 py-2.5 text-sm font-medium"
        >
          Older
        </Link>
      )}
    </div>
  );
}
