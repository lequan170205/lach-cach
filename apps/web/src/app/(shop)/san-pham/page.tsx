import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { listProducts } from '@/features/catalog/api';
import {
  ProductCard,
  productGrid,
  ProductGridSkeleton,
} from '@/features/catalog/components/product-card';
import {
  KindTabs,
  ProductFilters,
  SortLinks,
} from '@/features/catalog/components/product-filters';
import { listHref, parseSearchParams } from '@/features/catalog/search-params';
import type { RawSearchParams } from '@/shared/search-params';

export const metadata: Metadata = {
  title: 'Sản phẩm',
  description: 'Lọc kit, switch và keycap theo loại, thương hiệu và giá.',
  // Every filter combination is the same list to a search engine.
  alternates: { canonical: '/san-pham' },
};

export default function ProductsPage({ searchParams }: PageProps<'/san-pham'>) {
  return (
    <>
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Sản phẩm
      </h1>
      <Suspense
        fallback={
          <div className="mt-24 lg:pl-[16rem]">
            <ProductGridSkeleton count={6} />
          </div>
        }
      >
        <ProductResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductResults({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const query = parseSearchParams(await searchParams);
  const { items, total, brands } = await listProducts(query);
  const lastPage = Math.max(1, Math.ceil(total / query.pageSize));

  return (
    <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[13rem_1fr] lg:gap-y-10">
      <div className="lg:col-span-2">
        <KindTabs query={query} />
      </div>
      <aside aria-label="Bộ lọc">
        <ProductFilters query={query} brands={brands} />
      </aside>
      <div>
        <div className="mb-6 flex items-baseline justify-between gap-6 lg:border-t-2 lg:border-ink lg:pt-1.5">
          <p className="py-1.5" role="status">
            {total} sản phẩm
            {query.q && ` khớp với “${query.q}”`}
          </p>
          <ul aria-label="Sắp xếp" className="hidden gap-x-6 text-sm lg:flex">
            <SortLinks query={query} />
          </ul>
        </div>
        {items.length === 0 ? (
          <div className="rounded-xl bg-tile p-8">
            <p className="text-lg font-semibold">Không có sản phẩm nào khớp</p>
            <p className="mt-1 text-muted">
              Bỏ bớt một bộ lọc hoặc thử từ khóa ngắn hơn.
            </p>
            <Link
              href="/san-pham"
              className="mt-4 inline-block font-medium underline underline-offset-4"
            >
              Xóa mọi bộ lọc
            </Link>
          </div>
        ) : (
          <div className={productGrid}>
            {items.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
        {lastPage > 1 && (
          <nav aria-label="Phân trang" className="mt-14 flex flex-wrap gap-3">
            {Array.from({ length: lastPage }, (_, index) => index + 1).map(
              (page) => (
                <Link
                  key={page}
                  href={listHref(query, { page })}
                  aria-label={`Trang ${page}`}
                  aria-current={page === query.page ? 'true' : undefined}
                  className="keycap grid size-11 place-items-center font-medium"
                >
                  {page}
                </Link>
              ),
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
