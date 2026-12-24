import type { PartKind, ProductDetail, ProductSpecs } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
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
import { MountsOfKit } from '@/features/mounts/components/mounts-of-kit';
import { TypingTest } from '@/features/sound/components/typing-test';
import { pairsWith } from '@/features/sound/pairs';
import { shopTerms } from '@/shared/shop-terms';
import { SITE_URL } from '@/shared/site-url';

const buildWithLabels = {
  'keyboard-kit': 'Build with this kit',
  switch: 'Build with these switches',
  'keycap-set': 'Build with these keycaps',
};

type Props = PageProps<'/products/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Product not found' };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      siteName: 'Lach Cach',
      locale: 'en_US',
      images: {
        url: `/products/${product.slug}/image`,
        width: 1200,
        height: 630,
        alt: product.name,
      },
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="bleed h-dvh min-h-[40rem] bg-tile" />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const { kind } = product.specs;
  // Work has no picture and no colours to choose, but a page that explains it.
  if (kind === 'service') redirect('/assembly');
  // Not awaited: the cached page shows at once and the stock streams in.
  const stock = getStock(product.variants.map((variant) => variant.sku));

  return (
    <article className="bleed">
      <VariantPicker
        product={product}
        breadcrumb={
          <nav aria-label="Breadcrumb" className="text-sm">
            <Link
              href="/products"
              className="underline-offset-4 hover:underline"
            >
              Products
            </Link>
            {' / '}
            <Link
              href={`/products?kind=${kind}`}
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
            <p className="mt-2 font-medium">by {product.brand}</p>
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
        <div>
          <p className="max-w-[34ch] text-2xl leading-snug font-medium text-pretty sm:text-3xl sm:leading-snug">
            {product.description}
          </p>
          <p className="mt-6 max-w-[60ch] text-sm text-muted">
            The pictures are 3D renderings, not photos. They follow the layout,
            the sizes and the colours of the product, but details of the real
            one can look different.
          </p>
        </div>
        <section>
          <h2 className="text-xl font-bold">Specs</h2>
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
      {product.specs.kind === 'keyboard-kit' && (
        <MountsOfKit specs={product.specs} />
      )}
      <Listen slug={product.slug} kind={kind} />
      <GoesWith specs={product.specs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData(product) }}
      />
    </article>
  );
}

const choices = {
  'keyboard-kit': { part: 'switches', label: 'Switches' },
  switch: { part: 'kit', label: 'In this kit' },
  'keycap-set': { part: 'kit', label: 'On this kit' },
} as const;

async function Listen({ slug, kind }: { slug: string; kind: PartKind }) {
  const [first, ...others] = pairsWith(slug, await listParts());
  if (!first) return null;
  return <TypingTest pairs={[first, ...others]} choice={choices[kind]} />;
}

const goesWithLabels = {
  'keyboard-kit': 'Fits this kit',
  switch: 'Kits that take these switches',
  'keycap-set': 'Kits these keycaps fit',
};

async function GoesWith({ specs }: { specs: ProductSpecs }) {
  const parts = goesWith(specs, await listParts(), 4);
  if (parts.length === 0 || specs.kind === 'service') return null;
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

/**
 * Tells search engines what the page is about. Without the price: nobody should
 * find a real product here and think that this shop will send it.
 */
function structuredData(product: ProductDetail): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: `${SITE_URL}/products/${product.slug}/image`,
    brand: { '@type': 'Brand', name: product.brand },
    url: `${SITE_URL}/products/${product.slug}`,
  }).replaceAll('<', '\\u003c');
}
