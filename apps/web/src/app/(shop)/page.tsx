import type { Metadata } from 'next';
import type { Part, ProductKind } from '@shop/contracts';
import Link from 'next/link';
import { connection } from 'next/server';
import { Fragment, Suspense, type ReactNode } from 'react';
import { ExplodedPictures } from '@/features/catalog/art/exploded-pictures';
import { matOf } from '@/features/catalog/art/mat';
import { shapeOf } from '@/features/model/kits';
import { showcase, showcasePicture } from '@/features/catalog/art/showcase';
import {
  featuredBuilds,
  featuredSkus,
  purposes,
} from '@/features/builder/featured';
import { BuildPicture } from '@/features/builder/components/build-picture';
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
      <Suspense fallback={<div className="h-[36rem]" />}>
        <Purposes />
      </Suspense>
      <Suspense fallback={<div className="h-[60rem]" />}>
        <Parts />
      </Suspense>
      <WhoBuilds />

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
      <h1 className="text-[clamp(1.8rem,9.5vw,2.4rem)] leading-[1.04] font-extrabold tracking-[-0.03em] sm:text-[clamp(2.4rem,6.1vw,5rem)]">
        Your keyboard, <br />
        built part by part
      </h1>
      <p className="max-w-[24rem] lg:max-w-[17rem] lg:pb-2">
        {/* Two lines on a phone in any font, or the keyboard below moves. */}
        <span className="max-lg:hidden">Real kits, switches and keycaps. </span>
        See yours in 3D, hear it and type on it before you buy anything.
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
    <HeroMat colour={matOf(showcase.kit.appearance)}>
      <Opening />
      <div className="mt-6 grid gap-y-6 lg:mt-8">
        <TypingKeyboard {...showcase} picture={showcasePicture} />
        <Link
          href="/builder"
          className="keycap keycap-primary flex min-h-13 items-center justify-self-start px-6 text-lg font-semibold"
        >
          Build a keyboard
        </Link>
      </div>
    </HeroMat>
  );
}

/** Three answers to the question that everybody comes with. */
async function Purposes() {
  await connection();
  const parts = await listParts();
  const stock = await getStock(featuredSkus(parts));
  const cards = purposes.flatMap(({ name, picks, maxVnd = Infinity }) =>
    featuredBuilds(parts, stock, [picks])
      // Prices change, but what the name says has to stay true.
      .filter(({ totalVnd }) => totalVnd <= maxVnd)
      .map((build) => ({ ...build, name })),
  );

  return (
    <section className="pt-20 lg:pt-28">
      <div className="mb-8 flex flex-col justify-between gap-x-10 gap-y-3 md:flex-row md:items-end">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          What should yours be like?
        </h2>
        <Link
          href="/find"
          className="keycap flex min-h-12 items-center self-start px-5 font-semibold md:self-auto"
        >
          Answer five questions
        </Link>
      </div>
      <ul className="grid gap-x-6 gap-y-8 md:grid-cols-3">
        {cards.map(({ name, href, mat, keyboard, parts, totalVnd }) => (
          <li key={name} className="group relative">
            <span className="block overflow-hidden rounded-xl">
              <BuildPicture
                picture={keyboard.picture}
                mat={mat}
                sizes="(min-width: 48rem) 24rem, 100vw"
              />
            </span>
            <h3 className="mt-3.5 text-xl leading-snug font-bold">
              <Link href={href} className="after:absolute after:inset-0">
                {name}
              </Link>
            </h3>
            <p className="mt-1 text-muted">
              {parts.map((part) => part.name).join(', ')}
            </p>
            <p className="mt-1.5 font-medium tabular-nums">
              {formatVnd(totalVnd)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WhoBuilds() {
  return (
    <section className="mt-24 grid gap-x-16 gap-y-10 md:grid-cols-2 lg:mt-32">
      <div className="border-t-2 border-ink pt-4">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Build it yourself in an evening
        </h2>
        <p className="mt-2 max-w-[48ch] text-muted">
          Nothing has to be soldered. Every build comes with a guide for exactly
          these parts, with the keyboard in 3D next to each step.
        </p>
        <Link
          href="/builder"
          className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          Start a build
        </Link>
      </div>
      <div className="border-t-2 border-ink pt-4">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Or let us build it
        </h2>
        <p className="mt-2 max-w-[48ch] text-muted">
          We put it together, press every key and send it ready to type on. If
          you like, we also lube the switches by hand.
        </p>
        <Link
          href="/assembly"
          className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          What we do and what it costs
        </Link>
      </div>
    </section>
  );
}

/**
 * As different as possible, and all of them were recorded. Twelve fill every
 * row, however many fit next to each other.
 */
const switchesToHear = [
  ...['gateron-ink-black-v2', 'drop-holy-panda-x', 'kailh-box-navy'],
  ...['leobog-reaper', 'novelkeys-cream', 'cherry-mx-brown'],
  ...['cherry-mx-red', 'cherry-mx-blue', 'kailh-box-silent-pink'],
  ...['gateron-pro-black', 'everglide-crystal-purple', 'nuphy-raspberry'],
];
/** All switches sound as in this one, so that only they differ. */
const KIT_TO_HEAR = 'qwertykeys-neo65';

async function Parts() {
  await connection();
  const parts = await listParts();
  const kit = parts.find(({ slug }) => slug === KIT_TO_HEAR);
  const switches = switchesToHear.flatMap((slug) => {
    const part = parts.find((each) => each.slug === slug);
    if (kit?.specs.kind !== 'keyboard-kit' || part?.specs.kind !== 'switch') {
      return [];
    }
    const { name, specs, variants } = part;
    const setup = setupOf({
      kit: { slug: kit.slug, specs: kit.specs },
      switches: { slug, specs },
    });
    return { slug, setup, name, specs, appearance: variants[0]!.appearance };
  });

  return (
    <>
      <section className="grid items-center gap-x-16 gap-y-10 pt-20 lg:grid-cols-[1.35fr_1fr] lg:pt-28">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:hidden">
          Three parts make a keyboard
        </h2>
        <ExplodedPictures
          size={shapeOf(showcase.kit.slug, showcase.kit.specs)}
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
      <Listen switches={switches} />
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
