import type { Metadata } from 'next';
import type { Part, ProductKind } from '@shop/contracts';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense, type ReactNode } from 'react';
import { ExplodedArt } from '@/features/catalog/art/exploded-art';
import { matOf } from '@/features/catalog/art/mat';
import { showcase } from '@/features/catalog/art/showcase';
import { featuredBuilds, featuredSkus } from '@/features/builder/featured';
import { HeroBuild, HeroMat } from '@/features/builder/components/hero-build';
import {
  SwitchBar,
  type HeardSwitch,
} from '@/features/builder/components/switch-bar';
import { getStock, listParts, listProducts } from '@/features/catalog/api';
import {
  ProductCard,
  productGrid,
  ProductGridSkeleton,
} from '@/features/catalog/components/product-card';
import { TypingKeyboard } from '@/features/catalog/components/typing-keyboard';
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
            Mới lên kệ
          </h2>
          <Link
            href="/san-pham"
            className="font-medium underline underline-offset-4"
          >
            Xem tất cả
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
        Bàn phím của bạn, <br className="hidden sm:block" />
        ráp từ từng linh kiện
      </h1>
      <p className="max-w-[17rem] lg:pb-2">
        Chọn kit, switch và keycap, xem bàn phím của bạn thành hình.{' '}
        <span className="pointer-coarse:hidden">
          Gõ thử đi, bàn phím bên dưới gõ theo bạn.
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
          href="/rap-phim"
          className="keycap keycap-primary flex min-h-13 items-center self-end justify-self-start px-6 text-lg font-semibold"
        >
          Tự ráp một bộ
        </Link>
      </div>
    </HeroMat>
  );
}

async function Parts() {
  await connection();
  const parts = await listParts();
  const switches = parts.flatMap(({ slug, name, specs, variants }) =>
    specs.kind === 'switch' && variants[0]
      ? [{ slug, name, specs, appearance: variants[0].appearance }]
      : [],
  );

  return (
    <>
      <section className="grid items-center gap-x-16 gap-y-10 pt-20 lg:grid-cols-[1.35fr_1fr] lg:pt-28">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:hidden">
          Ba món làm nên một bàn phím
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
            Ba món làm nên một bàn phím
          </h2>
          <div className="grid gap-7 lg:mt-10 lg:gap-10">
            <PartIntro kind="keycap-set" name="Keycap" parts={parts}>
              Phần nắp in chữ mà ngón tay chạm vào. Đổi keycap là đổi cả diện
              mạo bàn phím.
            </PartIntro>
            <PartIntro kind="switch" name="Switch" parts={parts}>
              Bộ phận bên dưới mỗi phím, tạo cảm giác và tiếng gõ.
            </PartIntro>
            <PartIntro kind="keyboard-kit" name="Kit" parts={parts}>
              Phần thân bàn phím. Kit quyết định số phím và loại switch cắm
              được.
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
          href={`/san-pham?kind=${kind}`}
          className="flex items-baseline justify-between gap-4 underline-offset-4 hover:underline"
        >
          {name}
          {prices.length > 0 && (
            <span className="text-base font-medium tabular-nums">
              từ {formatVnd(Math.min(...prices))}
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
          Mỗi switch một tiếng
        </h2>
        <p className="max-w-[46ch] text-muted">
          Nhấn vào từng switch để nghe. Tiếng được mô phỏng từ thông số, không
          phải bản thu thật.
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
