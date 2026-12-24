'use client';

import { useRef, useState } from 'react';
import { codeOf, lines, newAttempt, resultOf, type } from '../typing';

const TAP_MS = 90;

/** One line to type, so that a keyboard can be tried out for real. */
export function TypeLine({
  setKey,
  autoFocus,
}: {
  /** Moves the keys of the keyboard on the page. */
  setKey: (code: string, isDown: boolean) => void;
  autoFocus?: boolean;
}) {
  const [at, setAt] = useState(0);
  const [attempt, setAttempt] = useState(newAttempt);
  const input = useRef<HTMLInputElement>(null);
  /** A real keyboard has already moved the key. */
  const hasCode = useRef(false);

  const line = lines[at]!;
  const { typed } = attempt;
  const result = resultOf(attempt);

  const again = (next: number) => {
    setAt(next % lines.length);
    setAttempt(newAttempt);
    input.current?.focus();
  };

  return (
    <div>
      {/* Room for two lines on a phone, so that no font or line moves the page. */}
      <label className="relative grid cursor-text content-center max-sm:min-h-[2.75em] rounded-lg text-center text-base leading-snug font-semibold focus-within:outline-2 focus-within:outline-offset-8 focus-within:outline-ink sm:text-2xl">
        <span className="sr-only">Type this line: {line}</span>
        <span aria-hidden="true">
          {[...line].map((character, i) => (
            <span
              key={i}
              className={
                i < typed.length
                  ? typed[i] === character
                    ? 'text-ink'
                    : 'rounded-sm bg-esc text-white'
                  : i === typed.length
                    ? 'border-b-3 border-ink text-ink/65'
                    : 'text-ink/65'
              }
            >
              {character}
            </span>
          ))}
        </span>
        <input
          ref={input}
          value={typed}
          autoFocus={autoFocus}
          readOnly={result !== null}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="absolute inset-0 size-full cursor-text text-base opacity-0"
          onKeyDown={(event) => {
            hasCode.current = event.code !== '';
            if (event.code) setKey(event.code, true);
            if (result && event.key === 'Enter') again(at + 1);
          }}
          onKeyUp={(event) => event.code && setKey(event.code, false)}
          onChange={({ target: { value } }) => {
            const code =
              value.length > typed.length ? codeOf(value.at(-1)!) : 'Backspace';
            if (code && !hasCode.current) {
              setKey(code, true);
              setTimeout(() => setKey(code, false), TAP_MS);
            }
            setAttempt((before) => type(before, line, value, Date.now()));
          }}
        />
      </label>
      <p
        className="mt-1.5 min-h-6 text-center text-sm"
        role="status"
        data-testid="typing-result"
      >
        {!typed && (
          <span className="text-ink/80">
            <span className="pointer-coarse:hidden">Click here and type.</span>
            <span className="pointer-fine:hidden">Tap here and type.</span>
            <span className="max-sm:hidden"> The keys go down with yours.</span>
          </span>
        )}
        {result && (
          <>
            <strong className="tabular-nums">
              {result.wordsPerMinute} words a minute
            </strong>
            , {result.accuracy}% right.{' '}
            <button
              type="button"
              onClick={() => again(at + 1)}
              className="cursor-pointer font-medium underline underline-offset-4"
            >
              Another line
            </button>
          </>
        )}
      </p>
    </div>
  );
}
