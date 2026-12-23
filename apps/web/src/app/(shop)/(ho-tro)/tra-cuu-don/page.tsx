import type { Metadata } from 'next';
import { LookupForm } from '@/features/ordering/components/lookup-form';

export const metadata: Metadata = {
  title: 'Tra cứu đơn',
  description: 'Xem đơn hàng đang ở đâu bằng mã đơn và số điện thoại.',
  alternates: { canonical: '/tra-cuu-don' },
};

export default function LookupPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Tra cứu đơn
      </h1>
      <p className="mt-5 text-lg">
        Nhập mã đơn, dạng LC-XXXXXXXX, và số điện thoại bạn đã ghi khi đặt. Bạn
        cũng thanh toán hoặc hủy đơn được từ đó.
      </p>
      <LookupForm />
    </>
  );
}
