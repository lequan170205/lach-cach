import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { DELIVERY_DAYS, SHIPPING_TERMS } from '@/shared/shop-terms';

export const metadata: Metadata = {
  title: 'Giao hàng',
  description: `${SHIPPING_TERMS} Hàng tới trong ${DELIVERY_DAYS}.`,
  alternates: { canonical: '/giao-hang' },
};

export default function ShippingPage() {
  return (
    <Policy
      title="Giao hàng"
      summary={`${SHIPPING_TERMS} Hàng tới trong ${DELIVERY_DAYS} sau khi shop gửi.`}
    >
      <PolicySection title="Khi nào shop gửi hàng">
        <p>
          Đơn trả tiền mặt được chuẩn bị ngay sau khi bạn đặt. Đơn chuyển khoản
          được chuẩn bị khi tiền tới, và shop giữ hàng cho bạn 15 phút trong lúc
          chờ.
        </p>
      </PolicySection>
      <PolicySection title="Theo dõi đơn">
        <p>
          Trang đơn hàng luôn cho biết đơn đang ở bước nào. Nếu lạc mất trang
          đó, bạn mở lại bằng mã đơn và số điện thoại ở phần{' '}
          <Link href="/tra-cuu-don">Tra cứu đơn</Link>.
        </p>
      </PolicySection>
      <PolicySection title="Hủy đơn">
        <p>
          Bạn tự hủy được trên trang đơn hàng cho tới lúc shop gửi hàng đi. Nếu
          đã chuyển khoản, shop gọi hỏi tài khoản nhận rồi hoàn lại đủ số tiền.
        </p>
      </PolicySection>
      <PolicySection title="Khi người giao không gặp được bạn">
        <p>
          Hàng quay lại shop và đơn kết thúc ở đó. Shop hoàn lại đủ số tiền bạn
          đã chuyển, kể cả phí giao hàng. Bạn vẫn muốn mua thì đặt lại đơn mới.
        </p>
      </PolicySection>
    </Policy>
  );
}
