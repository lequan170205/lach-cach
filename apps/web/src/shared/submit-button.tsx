'use client';

import type { ComponentProps } from 'react';
import { useFormStatus } from 'react-dom';

/** Ignores clicks while its form is being submitted. */
export function SubmitButton({ disabled, ...props }: ComponentProps<'button'>) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={disabled || pending} />;
}
