import {
  PRODUCT_KINDS,
  PRODUCT_SORTS,
  type ListProductsQuery,
  type ProductList,
  type ProductSort,
} from '@shop/contracts';
import Form from 'next/form';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { kindLabels } from '../labels';
import { listHref } from '../search-params';

const sortLabels: Record<ProductSort, string> = {
  newest: 'Mới nhất',
  'price-asc': 'Giá thấp đến cao',
  'price-desc': 'Giá cao đến thấp',
};

const priceRanges = [
  { label: 'Dưới 500.000 ₫', minPrice: undefined, maxPrice: 499_999 },
  { label: '500.000 ₫ đến 1,5 triệu', minPrice: 500_000, maxPrice: 1_500_000 },
  { label: 'Trên 1,5 triệu', minPrice: 1_500_001, maxPrice: undefined },
];

/** Every filter is a link, so a filtered list can be shared and needs no client code. */
export function ProductFilters({
  query,
  brands,
}: {
  query: ListProductsQuery;
  brands: ProductList['brands'];
}) {
  return (
    <div className="space-y-8">
      <Form action="/san-pham" className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Tìm sản phẩm
        </label>
        {query.kind && <input type="hidden" name="kind" value={query.kind} />}
        <input
          key={query.q}
          id="q"
          name="q"
          type="search"
          maxLength={100}
          defaultValue={query.q}
          placeholder="Tên hoặc thương hiệu"
          className="h-11 min-w-0 flex-1 rounded-[7px] bg-white px-3 ring-1 ring-line placeholder:text-muted"
        />
        <button className="keycap h-11 cursor-pointer px-4 text-sm font-medium">
          Tìm
        </button>
      </Form>

      {/* Folded on small screens, where it would push the products away. */}
      <details className="group lg:hidden">
        <summary className="keycap flex h-11 cursor-pointer list-none items-center justify-center text-sm font-medium [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Lọc và sắp xếp</span>
          <span className="hidden group-open:inline">Thu gọn bộ lọc</span>
        </summary>
        <div className="mt-6 space-y-8">
          <FilterGroups query={query} brands={brands} />
        </div>
      </details>
      <div className="hidden space-y-8 lg:block">
        <FilterGroups query={query} brands={brands} />
      </div>
    </div>
  );
}

function FilterGroups({
  query,
  brands,
}: {
  query: ListProductsQuery;
  brands: ProductList['brands'];
}) {
  return (
    <>
      <FilterGroup title="Loại">
        <FilterLink
          href={listHref(query, { kind: undefined, brand: undefined })}
          active={!query.kind}
        >
          Tất cả
        </FilterLink>
        {PRODUCT_KINDS.map((kind) => (
          <FilterLink
            key={kind}
            href={listHref(query, { kind, brand: undefined })}
            active={query.kind === kind}
          >
            {kindLabels[kind]}
          </FilterLink>
        ))}
      </FilterGroup>

      {brands.length > 0 && (
        <FilterGroup title="Thương hiệu">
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
                {brand.name} <span className="opacity-70">{brand.count}</span>
              </FilterLink>
            );
          })}
        </FilterGroup>
      )}

      <FilterGroup title="Giá">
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

      <FilterGroup title="Sắp xếp">
        {PRODUCT_SORTS.map((sort) => (
          <FilterLink
            key={sort}
            href={listHref(query, { sort })}
            active={query.sort === sort}
          >
            {sortLabels[sort]}
          </FilterLink>
        ))}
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
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-3">{children}</ul>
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
        className="keycap block px-3 py-2 text-sm"
      >
        {children}
      </Link>
    </li>
  );
}
