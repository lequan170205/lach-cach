import type { Metadata } from 'next';
import { MessageForm } from '@/features/support/components/message-form';

export const metadata: Metadata = {
  title: 'Liên hệ',
  description: 'Hỏi shop về sản phẩm, đơn hàng, đổi trả hoặc bảo hành.',
  alternates: { canonical: '/lien-he' },
};

export default function ContactPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Liên hệ
      </h1>
      <p className="mt-5 text-lg">
        Viết cho shop rồi để lại số điện thoại, shop sẽ gọi lại. Nếu hỏi về một
        đơn đã đặt, bạn ghi kèm mã đơn để shop tìm nhanh hơn.
      </p>
      <MessageForm />
    </>
  );
}
