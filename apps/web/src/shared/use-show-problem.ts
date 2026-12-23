import { useEffect, useRef } from 'react';

/**
 * Takes people to the first thing that is wrong with a form they have sent. On
 * a phone it is often far above the button.
 */
export function useShowProblem(answer: unknown) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const problem = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-problem]',
    );
    problem?.focus({ preventScroll: true });
    problem?.scrollIntoView({ block: 'center' });
  }, [answer]);
  return form;
}
