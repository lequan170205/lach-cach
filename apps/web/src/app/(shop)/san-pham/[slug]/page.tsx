import type { ProductDetail, ProductSpecs } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment, Suspense } from 'react';
import { builderHref } from '@/features/builder/build';
import { AddToCart } from '@/features/cart/components/add-to-cart';
import { goesWith } from '@/features/builder/goes-with';
import { getProduct, getStock, listParts } from '@/features/catalog/api';
import {
  ProductCard,
  summaryOf,
} from '@/features/catalog/components/product-card';
import { VariantPicker } from '@/features/catalog/components/variant-picker';
import { kindLabels, specRows } from '@/features/catalog/labels';
import { shopTerms } from '@/shared/shop-terms';
import { SITE_URL } from '@/shared/site-url';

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
    openGraph: {
      siteName: 'Lách Cách',
      locale: 'vi_VN',
      images: {
        url: `/san-pham/${product.slug}/anh`,
        width: 1200,
        height: 630,
        alt: product.name,
      },
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="bleed h-[40rem] bg-tile" />}>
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
    <article className="bleed">
      <VariantPicker
        product={product}
        breadcrumb={
          <nav aria-label="Vị trí" className="text-sm">
            <Link
              href="/san-pham"
              className="underline-offset-4 hover:underline"
            >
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
        }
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
            <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-2 font-medium">của {product.brand}</p>
          </>
        }
        terms={
          <ul className="mt-7 max-w-[48ch] space-y-1.5 border-t border-ink/25 pt-5 text-sm">
            {shopTerms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        }
      />
      <div className="mt-12 grid gap-x-14 gap-y-10 lg:mt-16 lg:grid-cols-[1.45fr_1fr]">
        <p className="max-w-[34ch] text-2xl leading-snug font-medium text-pretty sm:text-3xl sm:leading-snug">
          {product.description}
        </p>
        <section>
          <h2 className="text-xl font-bold">Thông số</h2>
          <dl className="mt-3 border-t-2 border-ink">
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
        </section>
      </div>
      <GoesWith specs={product.specs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData(product) }}
      />
    </article>
  );
}

const goesWithLabels = {
  'keyboard-kit': 'Lắp vừa kit này',
  switch: 'Kit lắp được switch này',
  'keycap-set': 'Kit vừa với bộ keycap này',
};

async function GoesWith({ specs }: { specs: ProductSpecs }) {
  const parts = goesWith(specs, await listParts(), 4);
  if (parts.length === 0) return null;
  return (
    <section className="mt-20 lg:mt-28">
      <h2 className="text-3xl font-extrabold tracking-tight">
        {goesWithLabels[specs.kind]}
      </h2>
      <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {parts.map((part) => (
          <ProductCard key={part.slug} product={summaryOf(part)} />
        ))}
      </div>
    </section>
  );
}

/** Lets search engines show the price next to the result. */
function structuredData(product: ProductDetail): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: `${SITE_URL}/san-pham/${product.slug}/anh`,
    brand: { '@type': 'Brand', name: product.brand },
    offers: product.variants.map((variant) => ({
      '@type': 'Offer',
      sku: variant.sku,
      name: variant.name,
      url: `${SITE_URL}/san-pham/${product.slug}`,
      itemCondition: 'https://schema.org/NewCondition',
      price: variant.priceVnd,
      priceCurrency: 'VND',
    })),
  }).replaceAll('<', '\\u003c');
}
