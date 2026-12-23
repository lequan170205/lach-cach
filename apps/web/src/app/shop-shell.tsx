import Form from 'next/form';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { CartLink } from '@/features/cart/components/cart-link';
import { KeycapWord } from '@/features/catalog/art/keycap-word';
import { showcase } from '@/features/catalog/art/showcase';
import { shopTerms, supportPages } from '@/shared/shop-terms';
import { MainNav, NavLinks } from './main-nav';

/** What customers see around every page. The admin pages have their own. */
export function ShopShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="page py-3 sm:py-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 whitespace-nowrap">
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight [font-stretch:125%]"
          >
            Lách Cách
          </Link>
          <div className="max-md:order-last max-md:w-full">
            <Suspense fallback={<NavLinks />}>
              <MainNav />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Form
              action="/san-pham"
              role="search"
              className="relative hidden sm:block"
            >
              <label htmlFor="search" className="sr-only">
                Tìm sản phẩm
              </label>
              <input
                id="search"
                name="q"
                type="search"
                maxLength={100}
                placeholder="Tìm sản phẩm"
                className="h-11 w-44 rounded-[9px] bg-tile pr-3 pl-10 text-sm ring-1 ring-line placeholder:text-muted focus:bg-white lg:w-56"
              />
              <svg
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-3 left-3 size-5 fill-none stroke-current stroke-2"
                aria-hidden="true"
              >
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m13 13 4.5 4.5" strokeLinecap="round" />
              </svg>
            </Form>
            <CartLink />
          </div>
        </div>
      </header>
      <main className="page flex-1">{children}</main>
      <Footer />
    </>
  );
}

const shopPages = [
  { href: '/san-pham?kind=keyboard-kit', label: 'Kit bàn phím' },
  { href: '/san-pham?kind=switch', label: 'Switch' },
  { href: '/san-pham?kind=keycap-set', label: 'Keycap' },
  { href: '/rap-phim', label: 'Tự ráp bàn phím' },
  { href: '/gio-hang', label: 'Giỏ hàng' },
];

function Footer() {
  return (
    <footer className="page mt-28 bg-ink pt-14 pb-10 text-tile [&_:focus-visible]:outline-tile">
      <KeycapWord
        word="LÁCH CÁCH"
        colours={{ ...showcase.keycaps, detail: showcase.body.accent }}
        className="w-full max-w-lg"
      />
      <div className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1fr_1fr_2fr]">
        <FooterLinks title="Mua hàng" pages={shopPages} />
        <FooterLinks title="Hỗ trợ" pages={supportPages} />
        <section className="col-span-2 lg:col-span-1">
          <h2 className="font-semibold">Giao hàng và thanh toán</h2>
          <ul className="mt-3.5 space-y-3 text-tile/80">
            {shopTerms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-14 border-t border-tile/20 pt-6 text-sm text-tile/70">
        Lách Cách là dự án cá nhân. Thương hiệu và sản phẩm ở đây đều là hư cấu.
      </p>
    </footer>
  );
}

function FooterLinks({
  title,
  pages,
}: {
  title: string;
  pages: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-2">
        {pages.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="inline-block py-1.5 text-tile/80 underline-offset-4 hover:text-white hover:underline"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
