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
import { inText, mountLabels } from '@/features/catalog/labels';
import { listHref, parseSearchParams } from '@/features/catalog/search-params';
import { formatCount } from '@/shared/format';
import type { RawSearchParams } from '@/shared/search-params';

export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse kits, switches and keycaps by type, brand and price.',
  // Every filter combination is the same list to a search engine.
  alternates: { canonical: '/products' },
};

export default function ProductsPage({ searchParams }: PageProps<'/products'>) {
  return (
    <>
      <h1 className="pt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:pt-12">
        Products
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
  const { items, total, brands, mounts } = await listProducts(query);
  const lastPage = Math.max(1, Math.ceil(total / query.pageSize));

  return (
    <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[13rem_1fr] lg:gap-y-10">
      <div className="lg:col-span-2">
        <KindTabs query={query} />
      </div>
      <aside aria-label="Filters">
        <ProductFilters {...{ query, brands, mounts }} />
      </aside>
      <div>
        <div className="mb-6 flex items-baseline justify-between gap-6 lg:border-t-2 lg:border-ink lg:pt-1.5">
          <p className="py-1.5" role="status">
            {formatCount(total, 'product')}
            {/* Links from other pages choose one, and it can be folded away. */}
            {query.mount && `, ${inText(mountLabels[query.mount])}`}
            {query.q && ` matching “${query.q}”`}
          </p>
          <ul aria-label="Sort" className="hidden gap-x-6 text-sm lg:flex">
            <SortLinks query={query} />
          </ul>
        </div>
        {items.length === 0 ? (
          <div className="rounded-xl bg-tile p-8">
            <p className="text-lg font-semibold">No products match</p>
            <p className="mt-1 text-muted">
              Remove a filter, or search for a name, a brand or a word such as
              linear, gasket or 65%.
            </p>
            <Link
              href="/products"
              className="mt-4 inline-block font-medium underline underline-offset-4"
            >
              Clear all filters
            </Link>
          </div>
        ) : (
          <div className={productGrid}>
            <h2 className="sr-only">Results</h2>
            {items.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
        {lastPage > 1 && (
          <nav aria-label="Pages" className="mt-14 flex flex-wrap gap-3">
            {Array.from({ length: lastPage }, (_, index) => index + 1).map(
              (page) => (
                <Link
                  key={page}
                  href={listHref(query, { page })}
                  aria-label={`Page ${page}`}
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
