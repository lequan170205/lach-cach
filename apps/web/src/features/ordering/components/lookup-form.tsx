'use client';

import { useActionState } from 'react';
import { Field } from '@/shared/field';
import { lookUpOrder } from '../actions';

export function LookupForm() {
  const [state, action, pending] = useActionState(lookUpOrder, {
    code: '',
    phone: '',
  });

  return (
    <form action={action} noValidate className="mt-8 space-y-6">
      <p role="alert" className="font-medium text-esc empty:hidden">
        {state.error}
      </p>
      <Field
        name="code"
        label="Order code"
        defaultValue={state.code}
        autoComplete="off"
        maxLength={40}
      />
      <Field
        name="phone"
        label="Phone number on the order"
        type="tel"
        defaultValue={state.phone}
        autoComplete="tel"
        maxLength={20}
      />
      <button
        disabled={pending}
        className="keycap keycap-primary min-h-13 cursor-pointer px-8 text-lg font-semibold disabled:cursor-wait"
      >
        {pending ? 'Searching…' : 'Find order'}
      </button>
    </form>
  );
}
