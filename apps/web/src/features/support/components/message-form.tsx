'use client';

import { useActionState } from 'react';
import { Field } from '@/shared/field';
import { useShowProblem } from '@/shared/use-show-problem';
import { sendMessage, type MessageField, type MessageState } from '../actions';

const initialState: MessageState = { values: {}, fieldErrors: {} };

export function MessageForm() {
  const [state, action, pending] = useActionState(sendMessage, initialState);
  const form = useShowProblem(state);

  if (state.sentFrom) {
    return (
      <div role="status" className="mt-8 border-t-2 border-ink pt-5">
        <p className="text-2xl font-bold">We got your message</p>
        <p className="mt-2 text-lg">
          We will call you back on {state.sentFrom}.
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
    <form ref={form} action={action} noValidate className="mt-8 space-y-6">
      <p role="alert" className="font-medium text-esc empty:hidden">
        {state.error}
      </p>
      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        <Field
          {...field('name')}
          label="Your name"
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
        {...field('text')}
        label="How can we help?"
        rows={6}
        maxLength={2000}
      />
      <button
        disabled={pending}
        className="keycap keycap-primary min-h-13 cursor-pointer px-8 text-lg font-semibold disabled:cursor-wait"
      >
        {pending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
