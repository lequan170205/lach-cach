import type { Order } from '@shop/contracts';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { Countdown } from '@/features/payment/components/countdown';
import { PaymentPanel } from '@/features/payment/components/payment-panel';
import { RefreshWhileWaiting } from '@/features/payment/components/refresh-while-waiting';
import { getPaymentInstructions } from '@/features/payment/api';
import { cancelOrder } from '@/features/ordering/actions';
import { getOrder } from '@/features/ordering/api';
import { OrderLines } from '@/features/ordering/components/order-lines';
import { formatDateTime, formatTime, formatVnd } from '@/shared/format';
import { SubmitButton } from '@/shared/submit-button';

type Props = PageProps<'/don-hang/[id]'>;

export const metadata: Metadata = {
  title: 'Đơn hàng',
  // The address of this page is all it takes to see the order.
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function OrderPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mt-12 h-96 rounded-xl bg-tile" />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Props['params'] }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const isAwaitingPayment = order.status === 'awaiting-payment';
  const payment = isAwaitingPayment
    ? await getPaymentInstructions(order.id)
    : null;
  const canBeCancelled = isAwaitingPayment || order.status === 'placed';

  return (
    <article className="bleed">
      <div
        className="bleed py-10 lg:py-14"
        style={{ background: statusColours[order.status] }}
      >
        {/* A late transfer can still bring an expired order back. */}
        {(isAwaitingPayment || order.status === 'expired') && (
          <RefreshWhileWaiting />
        )}
        <div role="status">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {headline(order)}
          </h1>
          <p className="mt-3 max-w-prose">{explanation(order)}</p>
          {order.refundDueVnd > 0 && (
            <p className="mt-3 max-w-prose font-medium">
              Shop đã nhận {formatVnd(order.receivedVnd)} và cần hoàn lại bạn{' '}
              {formatVnd(order.refundDueVnd)}. Shop sẽ gọi số{' '}
              {order.contact.phone} để hỏi tài khoản nhận.
            </p>
          )}
          {order.refundedVnd > 0 && (
            <p className="mt-3 max-w-prose font-medium">
              Shop đã chuyển lại bạn {formatVnd(order.refundedVnd)}.
            </p>
          )}
        </div>
        {payment && (
          <p className="mt-3 font-medium">
            Shop giữ hàng cho bạn đến {formatTime(payment.expiresAt)}
            <Countdown until={payment.expiresAt} />.
          </p>
        )}
        <p className="mt-5 text-sm">
          Đặt {/* The Vietnamese format starts with "lúc". */}
          <time dateTime={order.placedAt}>
            {formatDateTime(order.placedAt)}
          </time>
        </p>
      </div>
      {payment && <PaymentPanel orderId={order.id} payment={payment} />}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <OrderLines order={order} />
        <section>
          <h2 className="font-semibold">Giao tới</h2>
          <address className="mt-3 leading-relaxed not-italic">
            {order.contact.recipient}
            <br />
            {order.contact.phone}
            <br />
            {order.contact.address}
          </address>
          {order.contact.note && (
            <p className="mt-3 whitespace-pre-line text-muted">
              {order.contact.note}
            </p>
          )}
          {canBeCancelled && (
            <details className="mt-8">
              <summary className="cursor-pointer underline underline-offset-4">
                Hủy đơn này
              </summary>
              <form action={cancelOrder.bind(null, order.id)} className="mt-3">
                <p className="text-sm text-muted">
                  Đơn đã hủy thì không khôi phục được.
                </p>
                <SubmitButton className="keycap mt-3 cursor-pointer px-5 py-3 font-medium">
                  Xác nhận hủy đơn
                </SubmitButton>
              </form>
            </details>
          )}
        </section>
      </div>
    </article>
  );
}

/** The same light colours as the mats, so dark text stays readable on all. */
const statusColours: Record<Order['status'], string> = {
  'awaiting-payment': '#f7c15e',
  placed: '#8fd0b0',
  shipping: '#a9cbfb',
  delivered: '#8fd0b0',
  returned: '#d3dbe6',
  expired: '#d3dbe6',
  cancelled: '#d3dbe6',
};

function headline(order: Order): ReactNode {
  // Browsers may otherwise break the line after the dash in the code.
  const code = <span className="whitespace-nowrap">{order.code}</span>;
  switch (order.status) {
    case 'awaiting-payment':
      return <>Chờ thanh toán đơn {code}</>;
    case 'placed':
      return order.paymentMethod === 'cod' ? (
        <>Đã nhận đơn {code}</>
      ) : (
        <>Đã thanh toán đơn {code}</>
      );
    case 'shipping':
      return <>Đang giao đơn {code}</>;
    case 'delivered':
      return <>Đã giao đơn {code}</>;
    case 'returned':
      return <>Không giao được đơn {code}</>;
    case 'expired':
      return <>Đơn {code} đã hết hạn</>;
    case 'cancelled':
      return <>Đã hủy đơn {code}</>;
  }
}

const COME_BACK =
  'Muốn xem lại hoặc hủy đơn, vào mục Tra cứu đơn ở cuối trang rồi nhập mã đơn và số điện thoại.';

function explanation(order: Order): string {
  switch (order.status) {
    case 'awaiting-payment':
      return order.receivedVnd > 0
        ? `Shop đã nhận ${formatVnd(order.receivedVnd)}. Quét mã mới bên dưới để chuyển phần còn thiếu.`
        : 'Quét mã bằng ứng dụng ngân hàng. Trang này tự cập nhật khi tiền tới.';
    case 'placed':
      return order.paymentMethod === 'cod'
        ? `Chuẩn bị ${formatVnd(order.totalVnd)} tiền mặt khi nhận hàng. ${COME_BACK}`
        : `Shop đang chuẩn bị hàng. ${COME_BACK}`;
    case 'shipping':
      return order.paymentMethod === 'cod'
        ? `Chuẩn bị ${formatVnd(order.totalVnd)} tiền mặt để trả khi nhận hàng.`
        : 'Hàng đang trên đường tới bạn.';
    case 'delivered':
      return 'Cảm ơn bạn đã mua hàng ở Lách Cách.';
    case 'returned':
      return 'Người giao không gặp được bạn nên hàng đã quay lại shop.';
    case 'expired':
      if (order.receivedVnd >= order.totalVnd) {
        return 'Tiền tới sau khi hết thời gian giữ hàng, và lúc đó hàng đã có người khác mua.';
      }
      return order.receivedVnd > 0
        ? 'Shop chưa nhận đủ tiền trong thời gian giữ hàng nên đã bán lại số hàng này.'
        : 'Shop chưa nhận được tiền trong thời gian giữ hàng nên đã bán lại số hàng này. Nếu bạn vừa chuyển tiền, đừng chuyển lại: ngân hàng có thể báo chậm và trang này sẽ tự cập nhật.';
    case 'cancelled':
      return order.receivedVnd > 0
        ? 'Hàng đã được trả lại kho.'
        : 'Hàng đã được trả lại kho và bạn không phải trả khoản nào.';
  }
}
