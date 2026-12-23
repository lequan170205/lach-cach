import {
  listAdminProductsQuerySchema,
  PRODUCT_STATUSES,
  type AdminProduct,
  type Stock,
} from '@shop/contracts';
import type { Metadata } from 'next';
import Form from 'next/form';
import Link from 'next/link';
import { Suspense } from 'react';
import { getStock } from '@/features/catalog/api';
import { matOf } from '@/features/catalog/art/mat';
import { ProductArt } from '@/features/catalog/art/product-art';
import { kindLabels } from '@/features/catalog/labels';
import { listProducts } from '@/features/product-desk/api';
import { productStatusLabels } from '@/features/product-desk/labels';
import { getStaff } from '@/features/staff/session';
import { formatVnd } from '@/shared/format';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';

export const metadata: Metadata = { title: 'Sản phẩm' };

const PATH = '/quan-tri/san-pham';

type Props = PageProps<'/quan-tri/san-pham'>;

export default function ProductDeskPage(props: Props) {
  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Sản phẩm</h1>
        <Suspense>
          <NewProductLink />
        </Suspense>
      </div>
      <Suspense fallback={<LoadingBlock />}>
        <Products {...props} />
      </Suspense>
    </>
  );
}

async function NewProductLink() {
  if ((await getStaff()).role !== 'admin') return null;
  return (
    <Link
      href={`${PATH}/moi`}
      className="keycap keycap-primary px-5 py-2.5 font-medium"
    >
      Thêm sản phẩm
    </Link>
  );
}

async function Products({ searchParams }: Props) {
  const query = parseParams(listAdminProductsQuerySchema, await searchParams);
  const { items, total, page, pageSize } = await listProducts(query);
  const skus = items.flatMap(({ variants }) => variants.map(({ sku }) => sku));
  const stock = skus.length > 0 ? await getStock(skus) : {};
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-5">
        <nav aria-label="Lọc sản phẩm" className="flex flex-wrap gap-2.5">
          {[undefined, ...PRODUCT_STATUSES].map((status) => (
            <Link
              key={status ?? 'all'}
              href={PATH + toQuery({ status })}
              aria-current={query.status === status ? 'true' : undefined}
              className="keycap px-3.5 py-2 text-sm font-medium"
            >
              {status ? productStatusLabels[status] : 'Tất cả'}
            </Link>
          ))}
        </nav>
        <Form
          action={PATH}
          role="search"
          className="flex w-full gap-2 sm:w-auto"
        >
          <label htmlFor="q" className="sr-only">
            Tìm sản phẩm
          </label>
          <input
            key={query.q}
            id="q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={query.q}
            placeholder="Tên, thương hiệu, SKU"
            className="h-10 min-w-0 flex-1 rounded-[7px] bg-white px-3 ring-1 ring-line placeholder:text-muted sm:w-64"
          />
          <button className="keycap h-10 cursor-pointer px-4 text-sm font-medium">
            Tìm
          </button>
        </Form>
      </div>

      {items.length > 0 ? (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl bg-tile">
          {items.map((product) => (
            <ProductRow key={product.id} product={product} stock={stock} />
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-xl bg-tile p-8 text-muted">
          {query.q
            ? `Không có sản phẩm nào khớp với “${query.q}”.`
            : 'Không có sản phẩm nào ở mục này.'}
        </p>
      )}

      {lastPage > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex flex-wrap gap-2.5">
          {Array.from({ length: lastPage }, (_, index) => index + 1).map(
            (number) => (
              <Link
                key={number}
                href={PATH + toQuery({ ...query, page: number })}
                aria-label={`Trang ${number}`}
                aria-current={number === page ? 'true' : undefined}
                className="keycap grid size-10 place-items-center text-sm font-medium"
              >
                {number}
              </Link>
            ),
          )}
        </nav>
      )}
    </>
  );
}

function ProductRow({
  product,
  stock,
}: {
  product: AdminProduct;
  stock: Stock;
}) {
  const [first] = product.variants;
  const prices = product.variants.map(({ priceVnd }) => priceVnd);
  const soldOut = product.variants.filter(({ sku }) => !stock[sku]).length;
  const units = product.variants.reduce(
    (sum, { sku }) => sum + (stock[sku] ?? 0),
    0,
  );

  return (
    <li>
      <Link
        href={`${PATH}/${product.id}`}
        className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 px-4 py-3 -outline-offset-2 hover:bg-white sm:px-5 md:grid-cols-[4.5rem_1fr_11rem_9rem_7rem]"
      >
        <span
          className="row-span-3 aspect-[4/3] overflow-hidden rounded-lg bg-desk md:row-span-1"
          style={{ background: first && matOf(first.appearance) }}
        >
          {first && (
            <ProductArt specs={product.specs} appearance={first.appearance} />
          )}
        </span>
        <span>
          <span className="font-medium">{product.name}</span>
          <span className="block text-sm text-muted">
            {product.brand}, {kindLabels[product.specs.kind]}
            {product.status !== 'published' && (
              <span className="md:hidden">
                , {productStatusLabels[product.status].toLowerCase()}
              </span>
            )}
          </span>
        </span>
        <span className="tabular-nums">
          {prices.length > 0 && formatVnd(Math.min(...prices))}
          {new Set(prices).size > 1 && (
            <span className="block text-sm text-muted">
              đến {formatVnd(Math.max(...prices))}
            </span>
          )}
        </span>
        <span className="tabular-nums">
          Còn {units}
          {soldOut > 0 && (
            <span className="block text-sm font-medium text-esc">
              {soldOut} phiên bản hết
            </span>
          )}
        </span>
        <span
          className={`hidden md:block ${product.status === 'published' ? '' : 'text-muted'}`}
        >
          {productStatusLabels[product.status]}
        </span>
      </Link>
    </li>
  );
}
