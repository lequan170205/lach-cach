import type { Metadata } from 'next';
import Link from 'next/link';
import { Policy, PolicySection } from '@/features/support/components/policy';
import { WARRANTY_MONTHS } from '@/shared/shop-terms';

const { kit, switch: switches, keycap } = WARRANTY_MONTHS;
const terms = [
  ['Kit bàn phím', kit],
  ['Switch', switches],
  ['Keycap', keycap],
] as const;

export const metadata: Metadata = {
  title: 'Bảo hành',
  description: `Bảo hành kit ${kit} tháng, switch ${switches} tháng và keycap ${keycap} tháng cho lỗi do nhà sản xuất.`,
  alternates: { canonical: '/bao-hanh' },
};

export default function WarrantyPage() {
  return (
    <Policy
      title="Bảo hành"
      summary="Lỗi do nhà sản xuất thì shop sửa hoặc đổi món mới, bạn không trả thêm khoản nào."
    >
      <dl className="mt-8 border-t-2 border-ink">
        {terms.map(([name, months]) => (
          <div
            key={name}
            className="flex justify-between gap-6 border-b border-line py-3 text-lg"
          >
            <dt>{name}</dt>
            <dd className="font-semibold tabular-nums">{months} tháng</dd>
          </div>
        ))}
      </dl>
      <PolicySection title="Shop nhận bảo hành">
        <ul>
          <li>Kit có phím không nhận, mất kết nối hoặc không sạc được pin.</li>
          <li>Switch bị kẹt, hoặc nhấn một lần ra nhiều chữ.</li>
          <li>Keycap nứt chân hoặc bong chữ khi dùng bình thường.</li>
        </ul>
      </PolicySection>
      <PolicySection title="Shop không nhận bảo hành">
        <ul>
          <li>Hàng bị rơi vỡ, vào nước hoặc cháy do dùng sai nguồn điện.</li>
          <li>Mạch đã bị hàn hoặc sửa ở nơi khác.</li>
          <li>Trầy xước và bóng mặt phím theo thời gian.</li>
        </ul>
      </PolicySection>
      <PolicySection title="Cách gửi yêu cầu">
        <p>
          Thời hạn tính từ ngày nhận hàng, và mã đơn là phiếu bảo hành của bạn.
          Viết cho shop ở trang <Link href="/lien-he">Liên hệ</Link>, kèm mã đơn
          và mô tả lỗi.
        </p>
      </PolicySection>
    </Policy>
  );
}
