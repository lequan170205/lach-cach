'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supportPages } from '@/shared/shop-terms';

/** The address is only known at request time, so this needs a `Suspense`. */
export function SupportNav() {
  return <SupportLinks pathname={usePathname()} />;
}

export function SupportLinks({ pathname }: { pathname?: string }) {
  return (
    <nav aria-label="All help pages">
      <ul className="border-t-2 border-ink pt-2">
        {supportPages.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className="inline-block py-2 decoration-2 underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
