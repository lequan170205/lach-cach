import Link from 'next/link';
import type { ReactNode } from 'react';
import { CartLink } from '@/features/cart/components/cart-link';

/** What customers see around every page. The admin pages have their own. */
export function ShopShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 whitespace-nowrap sm:px-8">
        <Link
          href="/"
          className="text-lg font-extrabold [font-stretch:125%] sm:text-xl"
        >
          Lách Cách
        </Link>
        <nav
          aria-label="Chính"
          className="flex w-full gap-2 text-center text-sm font-medium *:flex-1 sm:w-auto sm:gap-3 sm:*:flex-none"
        >
          <Link href="/san-pham" className="keycap block px-3 py-2.5 sm:px-4">
            Sản phẩm
          </Link>
          <Link href="/rap-phim" className="keycap block px-3 py-2.5 sm:px-4">
            Tự ráp
          </Link>
          <CartLink />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 sm:px-8">
        {children}
      </main>
      <footer className="mx-auto mt-24 flex w-full max-w-7xl flex-wrap justify-between gap-x-8 gap-y-2 px-5 py-8 text-sm text-muted sm:px-8">
        <p>
          Lách Cách là dự án cá nhân. Thương hiệu và sản phẩm ở đây đều là hư
          cấu.
        </p>
        <Link href="/quan-tri" className="underline underline-offset-4">
          Trang quản trị
        </Link>
      </footer>
    </>
  );
}
