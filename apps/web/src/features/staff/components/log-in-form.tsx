'use client';

import { useActionState } from 'react';
import { control } from '@/shared/form-styles';
import { logIn } from '../actions';

export function LogInForm() {
  const [state, action, pending] = useActionState(logIn, {});

  return (
    <form action={action} className="space-y-5">
      <div role="alert">
        {state.message && (
          <p className="rounded-xl bg-white p-4 font-medium ring-2 ring-esc">
            {state.message}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="email" className="font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className={control}
        />
      </div>
      <div>
        <label htmlFor="password" className="font-medium">
          Mật khẩu
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={control}
        />
      </div>
      <button
        disabled={pending}
        className="keycap keycap-primary min-h-12 w-full cursor-pointer px-6 font-semibold disabled:cursor-wait"
      >
        {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </button>
    </form>
  );
}
