import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { logInToDemo } from '@/features/staff/actions';
import { LogInForm } from '@/features/staff/components/log-in-form';
import { SubmitButton } from '@/shared/submit-button';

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
      <Suspense>
        <DemoAccounts />
      </Suspense>
    </main>
  );
}

async function DemoAccounts() {
  // Read when the page is requested, not when it was built.
  await connection();
  if (!process.env.DEMO_PASSWORD) return null;

  return (
    <section className="mt-10 border-t border-line pt-6">
      <h2 className="font-semibold">Xem thử không cần tài khoản</h2>
      <p className="mt-1 text-sm text-muted">
        Quản trị viên xem được doanh thu, sửa sản phẩm và hoàn tiền. Nhân viên
        chỉ xử lý đơn và kho.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <form action={logInToDemo.bind(null, 'admin')}>
          <SubmitButton className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium">
            Vào vai quản trị viên
          </SubmitButton>
        </form>
        <form action={logInToDemo.bind(null, 'staff')}>
          <SubmitButton className="keycap min-h-11 cursor-pointer px-4 text-sm font-medium">
            Vào vai nhân viên
          </SubmitButton>
        </form>
      </div>
    </section>
  );
}
