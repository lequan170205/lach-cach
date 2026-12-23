'use client';

import type { StaffRole } from '@shop/contracts';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const pages: { href: string; label: string; role?: StaffRole }[] = [
  { href: '/quan-tri', label: 'Tổng quan' },
  { href: '/quan-tri/don-hang', label: 'Đơn hàng' },
  { href: '/quan-tri/san-pham', label: 'Sản phẩm' },
  { href: '/quan-tri/tin-nhan', label: 'Tin nhắn' },
  { href: '/quan-tri/nhat-ky', label: 'Nhật ký', role: 'admin' },
];

export function AdminNav({ role }: { role: StaffRole }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Quản trị" className="-mx-2.5 flex flex-wrap sm:gap-1">
      {pages
        .filter((page) => !page.role || page.role === role)
        .map(({ href, label }) => {
          const current =
            href === '/quan-tri'
              ? pathname === href
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className="rounded-[7px] px-2.5 py-2 text-sm font-medium text-white/75 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-white sm:px-3"
            >
              {label}
            </Link>
          );
        })}
    </nav>
  );
}
