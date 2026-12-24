import {
  PART_KINDS,
  PRODUCT_SORTS,
  type ListProductsQuery,
  type ProductList,
  type ProductSort,
} from '@shop/contracts';
import Form from 'next/form';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { kindLabels, mountLabels } from '../labels';
import { listHref } from '../search-params';

const sortLabels: Record<ProductSort, string> = {
  newest: 'Newest',
  'price-asc': 'Price, low to high',
  'price-desc': 'Price, high to low',
};

const priceRanges = [
  { label: 'Under ₫1 million', minPrice: undefined, maxPrice: 999_999 },
  { label: '₫1 to 3 million', minPrice: 1_000_000, maxPrice: 3_000_000 },
  { label: 'Over ₫3 million', minPrice: 3_000_001, maxPrice: undefined },
];

/*
 * Every filter is a link, so a filtered list can be shared and needs no client
 * code.
 */

interface Props {
  query: ListProductsQuery;
  brands: ProductList['brands'];
  mounts: ProductList['mounts'];
}

/** The first choice anybody makes, so it is the one that looks like buttons. */
export function KindTabs({ query }: Pick<Props, 'query'>) {
  return (
    <nav aria-label="Product type">
      <ul className="grid grid-cols-2 gap-1.5 whitespace-nowrap min-[400px]:flex sm:gap-2">
        {[undefined, ...PART_KINDS].map((kind) => (
          <li key={kind ?? 'all'}>
            <Link
              href={listHref(query, {
                kind,
                brand: undefined,
                mount: undefined,
              })}
              scroll={false}
              aria-current={query.kind === kind ? 'true' : undefined}
              className="keycap flex min-h-12 items-center justify-center px-2 text-sm font-semibold sm:px-4 sm:text-base"
            >
              {kind ? kindLabels[kind] : 'All'}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ProductFilters({ query, brands, mounts }: Props) {
  return (
    <>
      {/* From `sm` on, the search is in the header. */}
      <Form action="/products" className="flex gap-2 sm:hidden" role="search">
        <label htmlFor="q" className="sr-only">
          Search products
        </label>
        {query.kind && <input type="hidden" name="kind" value={query.kind} />}
        <input
          key={query.q}
          id="q"
          name="q"
          type="search"
          maxLength={100}
          defaultValue={query.q}
          placeholder="Cherry red, gasket"
          className="h-12 min-w-0 flex-1 rounded-[9px] bg-white px-3 ring-1 ring-line placeholder:text-muted"
        />
        <button className="keycap h-12 cursor-pointer px-4 text-sm font-semibold">
          Search
        </button>
      </Form>

      {/* Folded on small screens, where it would push the products away. */}
      <details className="group mt-3 sm:mt-0 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Filter and sort</span>
          <span className="hidden group-open:inline">Hide filters</span>
        </summary>
        <div className="mt-2 grid gap-x-10 gap-y-6 sm:grid-cols-3">
          <FilterGroups {...{ query, brands, mounts }} />
          <FilterGroup title="Sort">
            <SortLinks query={query} />
          </FilterGroup>
        </div>
      </details>
      <div className="hidden space-y-9 lg:block">
        <FilterGroups {...{ query, brands, mounts }} />
      </div>
    </>
  );
}

export function SortLinks({ query }: Pick<Props, 'query'>) {
  return PRODUCT_SORTS.map((sort) => (
    <FilterLink
      key={sort}
      href={listHref(query, { sort })}
      active={query.sort === sort}
    >
      {/* What a search asks for comes first, and only then the newest. */}
      {query.q && sort === 'newest' ? 'Best match' : sortLabels[sort]}
    </FilterLink>
  ));
}

function FilterGroups({ query, brands, mounts }: Props) {
  return (
    <>
      {brands.length > 0 && (
        <FilterGroup title="Brand">
          {brands.map((brand) => {
            const active = query.brand === brand.name;
            return (
              <FilterLink
                key={brand.name}
                href={listHref(query, {
                  brand: active ? undefined : brand.name,
                })}
                active={active}
              >
                {brand.name}{' '}
                <span className="font-normal text-muted tabular-nums">
                  {brand.count}
                </span>
              </FilterLink>
            );
          })}
        </FilterGroup>
      )}

      {/* Everything has a brand, but only kits have a mount. */}
      {query.kind === 'keyboard-kit' && mounts.length > 0 && (
        <FilterGroup title="Mount">
          {mounts.map(({ mount, count }) => {
            const active = query.mount === mount;
            return (
              <FilterLink
                key={mount}
                href={listHref(query, { mount: active ? undefined : mount })}
                active={active}
              >
                {mountLabels[mount]}{' '}
                <span className="font-normal text-muted tabular-nums">
                  {count}
                </span>
              </FilterLink>
            );
          })}
          <li>
            <Link
              href="/mounts"
              className="inline-block py-1.5 text-sm text-muted underline underline-offset-4 max-lg:py-2"
            >
              What is a mount?
            </Link>
          </li>
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        {priceRanges.map(({ label, minPrice, maxPrice }) => {
          const active =
            query.minPrice === minPrice && query.maxPrice === maxPrice;
          return (
            <FilterLink
              key={label}
              href={listHref(
                query,
                active
                  ? { minPrice: undefined, maxPrice: undefined }
                  : { minPrice, maxPrice },
              )}
              active={active}
            >
              {label}
            </FilterLink>
          );
        })}
      </FilterGroup>
    </>
  );
}

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="border-t-2 border-ink pt-3 font-semibold">{title}</h2>
      <ul className="mt-1.5">{children}</ul>
    </section>
  );
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? 'true' : undefined}
        className="inline-block py-1.5 decoration-2 underline-offset-4 hover:underline aria-[current=true]:font-semibold aria-[current=true]:underline max-lg:py-2"
      >
        {children}
      </Link>
    </li>
  );
}
