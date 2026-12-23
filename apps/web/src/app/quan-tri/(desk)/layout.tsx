import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { logOut } from '@/features/staff/actions';
import { AdminNav } from '@/features/staff/components/admin-nav';
import { getStaff } from '@/features/staff/session';
import { SubmitButton } from '@/shared/submit-button';

export const metadata: Metadata = {
  title: { default: 'Quản trị', template: '%s | Quản trị Lách Cách' },
  robots: { index: false },
};

export default function DeskLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-ink text-white [&_:focus-visible]:outline-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3 sm:px-8">
          <Link href="/" className="font-extrabold [font-stretch:125%]">
            Lách Cách
          </Link>
          <Suspense fallback={<div className="h-9" />}>
            <StaffBar />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8">
        {children}
      </main>
    </>
  );
}

async function StaffBar() {
  const staff = await getStaff();
  return (
    <>
      <div className="order-last w-full md:order-none md:w-auto">
        <AdminNav role={staff.role} />
      </div>
      <form
        action={logOut}
        className="ml-auto flex items-baseline gap-4 text-sm"
      >
        <span className="text-white/75">{staff.name}</span>
        <SubmitButton className="cursor-pointer underline underline-offset-4">
          Đăng xuất
        </SubmitButton>
      </form>
    </>
  );
}
