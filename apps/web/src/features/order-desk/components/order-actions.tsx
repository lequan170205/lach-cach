'use client';

import type { Order } from '@shop/contracts';
import { useActionState } from 'react';
import { control } from '@/shared/form-styles';
import { formatVnd } from '@/shared/format';
import { advanceOrder, refundOrder } from '../actions';

const button =
  'keycap min-h-11 cursor-pointer px-5 font-medium disabled:cursor-wait';

export function OrderActions({
  order,
  mayRefund,
}: {
  order: Order;
  mayRefund: boolean;
}) {
  const [state, action, pending] = useActionState(
    advanceOrder.bind(null, order.id),
    {},
  );
  const primary = `${button} keycap-primary`;

  return (
    <>
      <Message>{state.message}</Message>
      <div className="mb-10 space-y-5 empty:hidden">
        {order.status === 'placed' && (
          <form action={action}>
            <button
              name="step"
              value="ship"
              disabled={pending}
              className={primary}
            >
              Handed to the courier
            </button>
          </form>
        )}
        {order.status === 'shipping' && (
          <form action={action}>
            <button
              name="step"
              value="deliver"
              disabled={pending}
              className={primary}
            >
              {order.paymentMethod === 'cod'
                ? `Delivered, collected ${formatVnd(order.totalVnd)}`
                : 'Delivered to the customer'}
            </button>
          </form>
        )}

        {order.refundDueVnd > 0 &&
          (mayRefund ? (
            // A new amount means a new form, without the old reference.
            <RefundForm key={order.refundDueVnd} order={order} />
          ) : (
            <p className="font-medium">
              Waiting for an admin to refund {formatVnd(order.refundDueVnd)}.
            </p>
          ))}

        {(order.status === 'placed' || order.status === 'awaiting-payment') && (
          <Confirm
            summary="Cancel order"
            text="The items go back into stock and the customer sees a cancelled order. This cannot be undone."
          >
            <form action={action}>
              <button
                name="step"
                value="cancel"
                disabled={pending}
                className={button}
              >
                Yes, cancel the order
              </button>
            </form>
          </Confirm>
        )}
        {order.status === 'shipping' && (
          <Confirm
            summary="Not accepted by the customer"
            text="Only confirm once the items are back in the shop: they go on sale again at once."
          >
            <form action={action}>
              <button
                name="step"
                value="take-back"
                disabled={pending}
                className={button}
              >
                The items are back
              </button>
            </form>
          </Confirm>
        )}
      </div>
    </>
  );
}

function RefundForm({ order }: { order: Order }) {
  const [state, action, pending] = useActionState(
    refundOrder.bind(null, order.id),
    {},
  );
  return (
    <form action={action} className="rounded-xl bg-white p-4 ring-1 ring-line">
      <h3 className="font-semibold">
        Refund {formatVnd(order.refundDueVnd)} to the customer
      </h3>
      <p className="mt-1 text-sm text-muted">
        {order.paymentMethod === 'vnpay'
          ? `Search for ${order.code.replace('-', '')} in the merchant portal of VNPay, refund it there, then record it here.`
          : `Call ${order.contact.phone} for the account number, send the money in your banking app, then record it here.`}
      </p>
      <div className="mt-3">
        <Message>{state.message}</Message>
      </div>
      {/* The amount seen here. If it has changed by now, nothing is recorded. */}
      <input type="hidden" name="amountVnd" value={order.refundDueVnd} />
      <label htmlFor="reference" className="block text-sm font-medium">
        Transaction number
      </label>
      <input
        id="reference"
        name="reference"
        required
        minLength={3}
        maxLength={100}
        autoComplete="off"
        className={control}
      />
      <button disabled={pending} className={`${button} mt-4`}>
        Record the refund
      </button>
    </form>
  );
}

function Confirm({
  summary,
  text,
  children,
}: {
  summary: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <details>
      <summary className="cursor-pointer underline underline-offset-4">
        {summary}
      </summary>
      <p className="my-3 text-sm text-muted">{text}</p>
      {children}
    </details>
  );
}

function Message({ children }: { children?: string }) {
  return (
    <div role="alert">
      {children && (
        <p className="mb-5 rounded-xl bg-white p-4 font-medium ring-2 ring-esc">
          {children}
        </p>
      )}
    </div>
  );
}
