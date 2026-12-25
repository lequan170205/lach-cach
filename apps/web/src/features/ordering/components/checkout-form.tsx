'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { PaymentMethod } from '@shop/contracts';
import { Field } from '@/shared/field';
import { useShowProblem } from '@/shared/use-show-problem';
import { checkout, type CheckoutState, type ContactField } from '../actions';

const initialState: CheckoutState = {
  values: {},
  paymentMethod: 'bank-transfer',
  fieldErrors: {},
};

const paymentOptions: Record<PaymentMethod, { label: string; hint: string }> = {
  'bank-transfer': {
    label: 'Bank transfer with a QR code',
    hint: 'We hold your items for 15 minutes while you pay.',
  },
  vnpay: {
    label: 'VNPay',
    hint: 'Pay by card, bank account or wallet on their page.',
  },
  cod: {
    label: 'Cash on delivery',
    hint: 'Have the exact amount ready for the courier.',
  },
};

export function CheckoutForm({
  totalVnd,
  orderable,
  paymentMethods,
}: {
  totalVnd: number;
  orderable: boolean;
  /** The ones the shop takes now. */
  paymentMethods: PaymentMethod[];
}) {
  const [state, action, pending] = useActionState(checkout, initialState);
  const form = useShowProblem(state);

  const field = (name: ContactField) => ({
    name,
    defaultValue: state.values[name],
    error: state.fieldErrors[name],
  });

  return (
    <form ref={form} action={action} noValidate>
      <input type="hidden" name="expectedTotalVnd" value={totalVnd} />

      <div role="alert" className="not-empty:mb-6">
        {state.message && (
          <div
            data-problem
            tabIndex={-1}
            className="rounded-xl bg-tile p-4 ring-2 ring-esc"
          >
            <p className="font-medium">{state.message}</p>
            {state.existingOrderId && (
              <Link
                href={`/orders/${state.existingOrderId}`}
                className="mt-1 inline-block underline underline-offset-4"
              >
                See that order
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          <Field
            {...field('recipient')}
            label="Recipient"
            autoComplete="name"
            maxLength={100}
          />
          <Field
            {...field('phone')}
            label="Phone number"
            type="tel"
            autoComplete="tel"
            maxLength={20}
          />
        </div>
        <Field
          {...field('address')}
          label="Delivery address"
          rows={2}
          autoComplete="street-address"
          maxLength={300}
        />
        <Field
          {...field('note')}
          label="Note"
          optional
          rows={2}
          maxLength={500}
        />

        <fieldset>
          <legend className="font-medium">Payment</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {paymentMethods.map((value) => (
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
                  <span className="font-medium">
                    {paymentOptions[value].label}
                  </span>
                  <span
                    id={`${value}-hint`}
                    aria-hidden="true"
                    className="block text-sm text-muted"
                  >
                    {paymentOptions[value].hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {orderable && (
          <p className="text-sm text-muted">
            Lach Cach is a personal project, so you can try all of this safely:
            you will not be charged and nothing is shipped.
          </p>
        )}
        {orderable ? (
          <button
            disabled={pending}
            className="keycap keycap-primary min-h-13 w-full text-lg cursor-pointer px-6 font-semibold disabled:cursor-wait"
          >
            {pending ? 'Placing your order…' : 'Place order'}
          </button>
        ) : (
          <Link
            href="/cart"
            className="keycap flex min-h-12 items-center justify-center px-6 font-semibold"
          >
            Edit cart
          </Link>
        )}
      </div>
    </form>
  );
}
