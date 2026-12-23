'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { PaymentMethod } from '@shop/contracts';
import { control } from '@/shared/form-styles';
import { checkout, type CheckoutState, type ContactField } from '../actions';

const initialState: CheckoutState = {
  values: {},
  paymentMethod: 'bank-transfer',
  fieldErrors: {},
};

const paymentOptions: { value: PaymentMethod; label: string; hint: string }[] =
  [
    {
      value: 'bank-transfer',
      label: 'Chuyển khoản qua mã QR',
      hint: 'Shop giữ hàng cho bạn 15 phút để chuyển tiền.',
    },
    {
      value: 'cod',
      label: 'Trả tiền mặt khi nhận hàng',
      hint: 'Chuẩn bị đủ tiền khi người giao tới.',
    },
  ];

export function CheckoutForm({
  totalVnd,
  orderable,
}: {
  totalVnd: number;
  orderable: boolean;
}) {
  const [state, action, pending] = useActionState(checkout, initialState);

  const field = (name: ContactField) => {
    const error = state.fieldErrors[name];
    return {
      id: name,
      name,
      defaultValue: state.values[name],
      className: control,
      'aria-invalid': error ? (true as const) : undefined,
      'aria-describedby': error ? `${name}-error` : undefined,
    };
  };
  const errorOf = (name: ContactField) =>
    state.fieldErrors[name] && (
      <p id={`${name}-error`} className="mt-1.5 text-sm font-medium text-esc">
        {state.fieldErrors[name]}
      </p>
    );

  return (
    <form action={action} noValidate>
      <input type="hidden" name="expectedTotalVnd" value={totalVnd} />

      <div role="alert" className="not-empty:mb-6">
        {state.message && (
          <div className="rounded-xl bg-tile p-4 ring-2 ring-esc">
            <p className="font-medium">{state.message}</p>
            {state.existingOrderId && (
              <Link
                href={`/don-hang/${state.existingOrderId}`}
                className="mt-1 inline-block underline underline-offset-4"
              >
                Xem đơn đã đặt
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          <div>
            <label htmlFor="recipient" className="font-medium">
              Người nhận
            </label>
            <input
              {...field('recipient')}
              autoComplete="name"
              maxLength={100}
            />
            {errorOf('recipient')}
          </div>
          <div>
            <label htmlFor="phone" className="font-medium">
              Số điện thoại
            </label>
            <input
              {...field('phone')}
              type="tel"
              autoComplete="tel"
              maxLength={20}
            />
            {errorOf('phone')}
          </div>
        </div>
        <div>
          <label htmlFor="address" className="font-medium">
            Địa chỉ nhận hàng
          </label>
          <textarea
            {...field('address')}
            rows={2}
            autoComplete="street-address"
            maxLength={300}
          />
          {errorOf('address')}
        </div>
        <div>
          <label htmlFor="note" className="font-medium">
            Ghi chú{' '}
            <span className="font-normal text-muted">(không bắt buộc)</span>
          </label>
          <textarea {...field('note')} rows={2} maxLength={500} />
          {errorOf('note')}
        </div>

        <fieldset>
          <legend className="font-medium">Thanh toán</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {paymentOptions.map(({ value, label, hint }) => (
              <label
                key={value}
                className="flex cursor-pointer gap-3 rounded-[9px] bg-white p-4 ring-1 ring-line has-checked:ring-2 has-checked:ring-ink"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={value}
                  defaultChecked={state.paymentMethod === value}
                  aria-describedby={`${value}-hint`}
                  className="mt-1 size-4 shrink-0 accent-ink"
                />
                <span>
                  <span className="font-medium">{label}</span>
                  <span
                    id={`${value}-hint`}
                    aria-hidden="true"
                    className="block text-sm text-muted"
                  >
                    {hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {orderable ? (
          <button
            disabled={pending}
            className="keycap keycap-primary min-h-13 w-full text-lg cursor-pointer px-6 font-semibold disabled:cursor-wait"
          >
            {pending ? 'Đang đặt hàng…' : 'Đặt hàng'}
          </button>
        ) : (
          <Link
            href="/gio-hang"
            className="keycap flex min-h-12 items-center justify-center px-6 font-semibold"
          >
            Sửa giỏ hàng
          </Link>
        )}
      </div>
    </form>
  );
}
