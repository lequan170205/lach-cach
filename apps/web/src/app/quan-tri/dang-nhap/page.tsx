import type { Metadata } from 'next';
import Link from 'next/link';
import { LogInForm } from '@/features/staff/components/log-in-form';

export const metadata: Metadata = {
  title: 'Đăng nhập quản trị',
  robots: { index: false },
};

export default function LogInPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-14 sm:py-24">
      <Link href="/" className="font-extrabold [font-stretch:125%]">
        Lách Cách
      </Link>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight">
        Đăng nhập quản trị
      </h1>
      <div className="mt-6">
        <LogInForm />
      </div>
    </main>
  );
}
