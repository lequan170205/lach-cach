import type { Metadata } from 'next';
import type { Part, ProductKind } from '@shop/contracts';
import Link from 'next/link';
import { connection } from 'next/server';
import { Fragment, Suspense, type ReactNode } from 'react';
import { ExplodedArt } from '@/features/catalog/art/exploded-art';
import { matOf } from '@/features/catalog/art/mat';
import { showcase } from '@/features/catalog/art/showcase';
import { featuredBuilds, featuredSkus } from '@/features/builder/featured';
import { HeroBuild, HeroMat } from '@/features/builder/components/hero-build';
import { getStock, listParts, listProducts } from '@/features/catalog/api';
import {
  ProductCard,
  productGrid,
  ProductGridSkeleton,
} from '@/features/catalog/components/product-card';
import { TypingKeyboard } from '@/features/catalog/components/typing-keyboard';
import {
  SwitchBar,
  type HeardSwitch,
} from '@/features/sound/components/switch-bar';
import { setupOf } from '@/features/sound/setup';
import { formatVnd } from '@/shared/format';

// Links to the shop carry tracking codes that do not make it another page.
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<StaticHero />}>
        <Hero />
      </Suspense>
      <Suspense fallback={<div className="h-[60rem]" />}>
        <Parts />
      </Suspense>

      <section className="mt-24 lg:mt-32">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            New in
          </h2>
          <Link
            href="/products"
            className="font-medium underline underline-offset-4"
          >
            See all
          </Link>
        </div>
        <Suspense fallback={<ProductGridSkeleton count={6} />}>
          <NewestProducts />
        </Suspense>
      </section>
    </>
  );
}

function Opening() {
  return (
    <div className="flex flex-col justify-between gap-x-10 gap-y-4 lg:flex-row lg:items-end">
      <h1 className="text-[clamp(2.4rem,6.1vw,5rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        Your keyboard, <br className="hidden sm:block" />
        built part by part
      </h1>
      <p className="max-w-[17rem] lg:pb-2">
        Choose a kit, switches and keycaps, and watch your keyboard take shape.{' '}
        <span className="pointer-coarse:hidden">
          Try typing: the keyboard below types along.
        </span>
      </p>
    </div>
  );
}

async function Hero() {
  // Keeps the build independent of a running API.
  await connection();
  const parts = await listParts();
  const builds = featuredBuilds(parts, await getStock(featuredSkus(parts)));
  if (builds.length === 0) return <StaticHero />;
  return (
    <HeroBuild builds={builds}>
      <Opening />
    </HeroBuild>
  );
}

/** Also what shows while prices and stock are on their way. */
function StaticHero() {
  return (
    <HeroMat colour={matOf(showcase.body)}>
      <Opening />
      <div className="mt-8 grid gap-x-8 gap-y-6 lg:mt-10 lg:grid-cols-[1fr_11rem]">
        <TypingKeyboard
          layout={showcase.layout}
          kit={showcase.body}
          keycaps={showcase.keycaps}
        />
        <Link
          href="/builder"
          className="keycap keycap-primary flex min-h-13 items-center self-end justify-self-start px-6 text-lg font-semibold"
        >
          Build a keyboard
        </Link>
      </div>
    </HeroMat>
  );
}

/** Fills every row, however many fit next to each other. */
const SWITCHES_TO_HEAR = 12;
/** All switches sound as in this one, so that only they differ. */
const KIT_TO_HEAR = 'qwertykeys-neo65';

async function Parts() {
  await connection();
  const parts = await listParts();
  const kit = parts.find(({ slug }) => slug === KIT_TO_HEAR);
  const switches = parts.flatMap(({ slug, name, specs, variants }) => {
    const setup =
      kit?.specs.kind === 'keyboard-kit' && specs.kind === 'switch'
        ? setupOf({ slug: kit.slug, specs: kit.specs }, slug)
        : null;
    const [first] = variants;
    return setup && first
      ? [{ setup, name, specs, appearance: first.appearance }]
      : [];
  });

  return (
    <>
      <section className="grid items-center gap-x-16 gap-y-10 pt-20 lg:grid-cols-[1.35fr_1fr] lg:pt-28">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:hidden">
          Three parts make a keyboard
        </h2>
        <ExplodedArt
          layout={showcase.layout}
          kit={showcase.body}
          switches={{ base: '#23262d', detail: '#dfe4ea', accent: '#e2382c' }}
          keycaps={showcase.keycaps}
          className="w-full"
        />
        <div>
          <h2 className="hidden text-4xl font-extrabold tracking-tight lg:block">
            Three parts make a keyboard
          </h2>
          <div className="grid gap-7 lg:mt-10 lg:gap-10">
            <PartIntro kind="keycap-set" name="Keycap" parts={parts}>
              The printed caps your fingers touch. Change them and the whole
              keyboard looks different.
            </PartIntro>
            <PartIntro kind="switch" name="Switch" parts={parts}>
              The part under each key that decides how it feels and sounds.
            </PartIntro>
            <PartIntro kind="keyboard-kit" name="Kit" parts={parts}>
              The body of the keyboard. The kit decides how many keys you get
              and which switches fit.
            </PartIntro>
          </div>
        </div>
      </section>
      <Listen switches={switches.slice(0, SWITCHES_TO_HEAR)} />
    </>
  );
}

function PartIntro({
  kind,
  name,
  parts,
  children,
}: {
  kind: ProductKind;
  name: string;
  parts: Part[];
  children: ReactNode;
}) {
  const prices = parts
    .filter(({ specs }) => specs.kind === kind)
    .flatMap(({ variants }) => variants.map(({ priceVnd }) => priceVnd));

  return (
    <div className="border-t-2 border-ink pt-3">
      <h3 className="text-xl font-bold">
        <Link
          href={`/products?kind=${kind}`}
          className="flex items-baseline justify-between gap-4 underline-offset-4 hover:underline"
        >
          {name}
          {prices.length > 0 && (
            <span className="text-base font-medium tabular-nums">
              from {formatVnd(Math.min(...prices))}
            </span>
          )}
        </Link>
      </h3>
      <p className="mt-1 max-w-[42ch] text-muted">{children}</p>
    </div>
  );
}

function Listen({ switches }: { switches: HeardSwitch[] }) {
  if (switches.length === 0) return null;
  return (
    <section className="bleed mt-24 lg:mt-32">
      <div className="mb-8 flex flex-col justify-between gap-x-10 gap-y-2 md:flex-row md:items-end">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Every switch has its own sound
        </h2>
        <p className="max-w-[46ch] text-muted">
          Press a switch to hear it in a complete aluminium keyboard. Everything
          comes from recordings of real ones.{' '}
          <Link
            href="/builder"
            className="font-medium underline underline-offset-4"
          >
            Hear it in your own build
          </Link>
        </p>
      </div>
      <div className="col-[full]!">
        <SwitchBar switches={switches} />
      </div>
    </section>
  );
}

async function NewestProducts() {
  await connection();
  const { items } = await listProducts({ pageSize: 6 });

  return (
    <div className={productGrid}>
      {items.map((product) => (
        <ProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}
