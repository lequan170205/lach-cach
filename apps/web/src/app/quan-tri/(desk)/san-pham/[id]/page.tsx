import type { AdminProduct } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { listAudit } from '@/features/audit/api';
import { AuditTrail } from '@/features/audit/components/audit-trail';
import { getStock } from '@/features/catalog/api';
import { getProduct } from '@/features/product-desk/api';
import { ProductForm } from '@/features/product-desk/components/product-form';
import { StockForm } from '@/features/product-desk/components/stock-form';
import { productStatusLabels } from '@/features/product-desk/labels';
import { getStaff } from '@/features/staff/session';
import { formatVnd } from '@/shared/format';
import { LoadingBlock } from '@/shared/loading-block';

export const metadata: Metadata = { title: 'Chi tiết sản phẩm' };

type Props = PageProps<'/quan-tri/san-pham/[id]'>;

export default function ProductDeskDetailPage(props: Props) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <ProductDetails {...props} />
    </Suspense>
  );
}

async function ProductDetails({ params }: Props) {
  const staff = await getStaff();
  const product = await getProduct((await params).id);
  if (!product) notFound();

  return (
    <>
      <Link
        href="/quan-tri/san-pham"
        className="text-sm underline underline-offset-4"
      >
        Tất cả sản phẩm
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">
        {product.name}
      </h1>
      <p className="mt-1 flex flex-wrap gap-x-5 text-muted">
        {productStatusLabels[product.status]}
        {product.status === 'published' && (
          <Link
            href={`/san-pham/${product.slug}`}
            className="underline underline-offset-4"
          >
            Xem trên shop
          </Link>
        )}
      </p>

      <StockSection product={product} />

      {staff.role === 'admin' && (
        <>
          <section className="mt-12">
            <h2 className="mb-5 text-xl font-bold">Thông tin bán hàng</h2>
            <ProductForm product={product} />
          </section>
          <ProductHistory slug={product.slug} />
        </>
      )}
    </>
  );
}

async function StockSection({
  product: { variants },
}: {
  product: AdminProduct;
}) {
  if (variants.length === 0) return null;
  const stock = await getStock(variants.map(({ sku }) => sku));

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">Tồn kho</h2>
      <ul className="mt-4 divide-y divide-line rounded-xl bg-tile">
        {variants.map(({ sku, name, priceVnd }) => (
          <li
            key={sku}
            className="grid gap-x-6 gap-y-3 px-4 py-4 sm:px-5 md:grid-cols-[1fr_7rem_auto] md:items-start"
          >
            <span>
              <span className="font-medium">{name}</span>
              <span className="block text-sm text-muted">
                {sku}, {formatVnd(priceVnd)}
              </span>
            </span>
            <span
              className={`tabular-nums md:pt-2 ${stock[sku] ? '' : 'font-medium text-esc'}`}
            >
              {stock[sku] ? `Còn ${stock[sku]}` : 'Hết hàng'}
            </span>
            <StockForm sku={sku} name={name} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function ProductHistory({ slug }: { slug: string }) {
  const { items } = await listAudit({ subject: slug });
  if (items.length === 0) return null;
  return (
    <section className="mt-12 max-w-3xl">
      <h2 className="text-xl font-bold">Lịch sử sửa</h2>
      <div className="mt-3">
        <AuditTrail entries={items} hideSubject />
      </div>
    </section>
  );
}
