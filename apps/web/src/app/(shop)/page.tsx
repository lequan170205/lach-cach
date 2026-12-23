import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { listProducts } from '@/features/catalog/api';
import {
  ProductCard,
  productGrid,
  ProductGridSkeleton,
} from '@/features/catalog/components/product-card';
import { TypingKeyboard } from '@/features/catalog/components/typing-keyboard';

export default function HomePage() {
  return (
    <>
      <section className="pt-8 sm:pt-14">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h1 className="max-w-3xl text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
            Bàn phím của bạn, ráp từ từng linh kiện
          </h1>
          <div className="max-w-xs md:pb-2">
            <p className="text-muted">
              Chọn kit, switch và keycap, xem bàn phím của bạn thành hình.{' '}
              <span className="pointer-coarse:hidden">
                Gõ thử đi, bàn phím bên dưới gõ theo bạn.
              </span>
            </p>
            <Link
              href="/rap-phim"
              className="keycap keycap-primary mt-5 inline-block px-6 py-3 font-semibold"
            >
              Bắt đầu ráp
            </Link>
          </div>
        </div>
        <TypingKeyboard className="mt-10 w-full touch-manipulation select-none sm:mt-14" />
      </section>

      <section className="mt-24">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Mới lên kệ</h2>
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

async function NewestProducts() {
  // Keeps the build independent of a running API.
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
