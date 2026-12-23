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

export const metadata: Metadata = { title: 'Nhật ký' };

type Props = PageProps<'/quan-tri/nhat-ky'>;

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
      <h1 className="text-3xl font-extrabold tracking-tight">Nhật ký</h1>
      <p className="mt-2 text-muted">
        Mọi thay đổi do người của shop thực hiện. Không ai sửa hay xóa được.
      </p>
      <div className="mt-6">
        {items.length > 0 ? (
          <AuditTrail entries={items} />
        ) : (
          <p className="rounded-xl bg-tile p-8 text-muted">
            Chưa có thay đổi nào. Thử giao một đơn hoặc sửa một sản phẩm.
          </p>
        )}
      </div>
      {next && (
        <Link
          href={`/quan-tri/nhat-ky${toQuery({ ...query, before: next })}`}
          className="keycap mt-6 inline-block px-4 py-2.5 text-sm font-medium"
        >
          Cũ hơn
        </Link>
      )}
    </div>
  );
}
