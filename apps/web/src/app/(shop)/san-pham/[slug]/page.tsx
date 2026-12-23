import type { ProductDetail } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment, Suspense } from 'react';
import { builderHref } from '@/features/builder/build';
import { AddToCart } from '@/features/cart/components/add-to-cart';
import { getProduct, getStock } from '@/features/catalog/api';
import { VariantPicker } from '@/features/catalog/components/variant-picker';
import { kindLabels, specRows } from '@/features/catalog/labels';

const buildWithLabels = {
  'keyboard-kit': 'Ráp bàn phím với kit này',
  switch: 'Ráp bàn phím với switch này',
  'keycap-set': 'Ráp bàn phím với bộ keycap này',
};

type Props = PageProps<'/san-pham/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Không tìm thấy sản phẩm' };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/san-pham/${product.slug}` },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div
          className="grid gap-8 pt-14 lg:grid-cols-[1.45fr_1fr] lg:gap-14"
          aria-hidden="true"
        >
          <div className="aspect-[4/3] rounded-2xl bg-tile" />
          <div className="h-10 w-2/3 rounded bg-tile" />
        </div>
      }
    >
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const { kind } = product.specs;
  // Not awaited: the cached page shows at once and the stock streams in.
  const stock = getStock(product.variants.map((variant) => variant.sku));

  return (
    <article className="pt-6">
      <nav aria-label="Vị trí" className="mb-5 text-sm text-muted">
        <Link href="/san-pham" className="underline-offset-4 hover:underline">
          Sản phẩm
        </Link>
        {' / '}
        <Link
          href={`/san-pham?kind=${kind}`}
          className="underline-offset-4 hover:underline"
        >
          {kindLabels[kind]}
        </Link>
      </nav>
      <VariantPicker
        product={product}
        purchase={Object.fromEntries(
          product.variants.map(({ sku }) => [
            sku,
            <Fragment key={sku}>
              <Suspense fallback={<div className="h-21" />}>
                <AddToCart sku={sku} stock={stock} />
              </Suspense>
              <Link
                href={builderHref({ [kind]: sku })}
                className="mt-3 inline-block font-medium underline underline-offset-4"
              >
                {buildWithLabels[kind]}
              </Link>
            </Fragment>,
          ]),
        )}
        heading={
          <>
            <p className="text-muted">{product.brand}</p>
            <h1 className="mt-1 text-4xl leading-tight font-extrabold tracking-tight">
              {product.name}
            </h1>
          </>
        }
      >
        <p className="mt-8 max-w-prose leading-relaxed">
          {product.description}
        </p>
        <h2 className="mt-10 font-semibold">Thông số</h2>
        <dl className="mt-3 border-t border-line">
          {specRows(product.specs).map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-6 border-b border-line py-3"
            >
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </VariantPicker>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData(product) }}
      />
    </article>
  );
}

/** Lets search engines show the price next to the result. */
function structuredData(product: ProductDetail): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    brand: { '@type': 'Brand', name: product.brand },
    offers: product.variants.map((variant) => ({
      '@type': 'Offer',
      sku: variant.sku,
      price: variant.priceVnd,
      priceCurrency: 'VND',
    })),
  }).replaceAll('<', '\\u003c');
}
