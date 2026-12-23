import type { KeyboardLayout } from '@/features/model/layouts';
import { nameOfKey, untested, type useKeyTest } from '../key-test';

/** Few enough to look for them one by one. */
const FEW = 12;

export function KeyTest({
  layout,
  test: { isOn, tested, start, stop },
}: {
  layout: KeyboardLayout;
  test: ReturnType<typeof useKeyTest>;
}) {
  const all = untested(layout, new Set()).length;
  const left = untested(layout, tested);
  const isDone = left.length === 0;

  return (
    <div className="mt-4 border-t border-line pt-4">
      <button
        type="button"
        aria-pressed={isOn}
        onClick={(event) => {
          if (isOn) stop();
          else start();
          // Or the space bar would press this button again.
          event.currentTarget.blur();
        }}
        className="keycap min-h-12 cursor-pointer px-5 font-semibold"
      >
        {isOn ? 'Stop the key test' : 'Start the key test'}
      </button>
      {(isOn || tested.size > 0) && (
        <p className="mt-3 font-medium" role="status">
          {isDone ? (
            `All ${all} keys work.`
          ) : (
            <>
              <span className="tabular-nums">{all - left.length}</span> of {all}{' '}
              keys work.{' '}
              {left.length <= FEW && (
                <>Still to press: {left.map(nameOfKey).join(', ')}.</>
              )}
            </>
          )}
        </p>
      )}
      <p className="mt-2 text-sm text-muted">
        The keys go down on this page as you press them. Fn never shows up, and
        some computers keep the Win and PrtSc keys to themselves. Press Esc
        twice to stop.
      </p>
    </div>
  );
}
