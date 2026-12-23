'use client';

import { useActionState } from 'react';
import { Field } from '@/shared/field';
import { sendMessage, type MessageField, type MessageState } from '../actions';

const initialState: MessageState = { values: {}, fieldErrors: {} };

export function MessageForm() {
  const [state, action, pending] = useActionState(sendMessage, initialState);

  if (state.sentFrom) {
    return (
      <div role="status" className="mt-8 border-t-2 border-ink pt-5">
        <p className="text-2xl font-bold">Shop đã nhận tin nhắn</p>
        <p className="mt-2 text-lg">
          Shop sẽ gọi lại bạn ở số {state.sentFrom}.
        </p>
      </div>
    );
  }

  const field = (name: MessageField) => ({
    name,
    defaultValue: state.values[name],
    error: state.fieldErrors[name],
  });

  return (
    <form action={action} noValidate className="mt-8 space-y-6">
      <p role="alert" className="font-medium text-esc empty:hidden">
        {state.error}
      </p>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field
          {...field('name')}
          label="Tên của bạn"
          autoComplete="name"
          maxLength={100}
        />
        <Field
          {...field('phone')}
          label="Số điện thoại"
          type="tel"
          autoComplete="tel"
          maxLength={20}
        />
      </div>
      <Field
        {...field('text')}
        label="Bạn cần shop giúp gì"
        rows={6}
        maxLength={2000}
      />
      <button
        disabled={pending}
        className="keycap keycap-primary min-h-13 cursor-pointer px-8 text-lg font-semibold disabled:cursor-wait"
      >
        {pending ? 'Đang gửi…' : 'Gửi cho shop'}
      </button>
    </form>
  );
}
