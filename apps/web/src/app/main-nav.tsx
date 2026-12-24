'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const pages = [
  { href: '/products', label: 'Products' },
  { href: '/builder', label: 'Keyboard Builder' },
  // The smallest phones have no room for it. The footer has it too.
  { href: '/find', label: 'Find yours', className: 'max-[22rem]:hidden' },
];

/** The address is only known at request time, so this needs a `Suspense`. */
export function MainNav() {
  return <NavLinks pathname={usePathname()} />;
}

export function NavLinks({ pathname = '' }: { pathname?: string }) {
  return (
    <nav aria-label="Main" className="-mx-2.5 flex font-medium">
      {pages.map(({ href, label, className = '' }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname.startsWith(href) ? 'page' : undefined}
          className={`px-2.5 py-2 decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline ${className}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
