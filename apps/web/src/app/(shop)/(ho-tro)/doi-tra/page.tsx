import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { RETURN_DAYS } from '@/shared/shop-terms';

const summary = `Đổi hoặc trả hàng trong ${RETURN_DAYS} ngày kể từ khi nhận.`;

export const metadata: Metadata = {
  title: 'Đổi trả',
  description: `${summary} Hàng lỗi hoặc giao nhầm thì shop chịu phí gửi.`,
  alternates: { canonical: '/doi-tra' },
};

export default function ReturnsPage() {
  return (
    <Policy title="Đổi trả" summary={summary}>
      <PolicySection title="Hàng lỗi hoặc giao nhầm">
        <p>
          Shop đổi món mới hoặc hoàn tiền, tùy bạn chọn, và trả phí gửi cả hai
          chiều. Hàng đã ráp vẫn đổi được nếu lỗi có sẵn từ đầu.
        </p>
      </PolicySection>
      <PolicySection title="Bạn đổi ý">
        <p>
          Shop nhận lại hàng chưa ráp, còn đủ hộp và phụ kiện. Bạn trả phí gửi
          về shop.
        </p>
        <p>
          Switch đã cắm và keycap đã gắn thì shop không nhận lại, vì chân switch
          và chân keycap lỏng dần sau mỗi lần tháo.
        </p>
      </PolicySection>
      <PolicySection title="Cách gửi yêu cầu">
        <p>
          Viết cho shop ở trang <Link href="/lien-he">Liên hệ</Link>, kèm mã đơn
          và món bạn muốn đổi. Shop gọi lại để hướng dẫn gửi hàng.
        </p>
      </PolicySection>
      <PolicySection title="Hoàn tiền">
        <p>
          Shop chuyển khoản lại cho bạn sau khi nhận và kiểm tra hàng. Shop chỉ
          hỏi số tài khoản và tên ngân hàng, không bao giờ hỏi mật khẩu hay mã
          OTP.
        </p>
      </PolicySection>
    </Policy>
  );
}
