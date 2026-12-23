'use client';

import type { SalesReport } from '@shop/contracts';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatCount, formatVnd } from '@/shared/format';
import { axisTicks, shortVnd } from '../scale';

type Day = SalesReport['days'][number];

const dayFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-GB', {
    ...{ day: 'numeric', timeZone: 'UTC' },
    ...options,
  });
  return (date: string) => format.format(new Date(date));
};
const longDay = dayFormat({ weekday: 'long', month: 'long' });
const shortDay = dayFormat({ month: 'short' });

const describeDay = (day: Day) =>
  `${longDay(day.date)}: ${formatVnd(day.revenueVnd)}, ${formatCount(day.orders, 'order')}`;

/** One column per day. Point at a day or use the arrow keys to read its value. */
export function SalesChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const last = days.length - 1;
  const ticks = axisTicks(Math.max(...days.map((day) => day.revenueVnd)));
  const top = ticks.at(-1)!;
  const labelEvery = Math.ceil(days.length / 6);
  const selected = active === null ? null : days[active];
  const centre = (index: number) => ((index + 0.5) / days.length) * 100;

  function point(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * days.length);
    setActive(Math.min(last, Math.max(0, index)));
  }

  function step(event: KeyboardEvent) {
    const current = active ?? last;
    const target = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, target)));
  }

  return (
    <div>
      {/* Leaves room above for the tooltip. */}
      <div className="relative mt-16 h-56 pl-14">
        {ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 flex items-center"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="absolute w-12 text-right text-xs text-muted tabular-nums">
              {shortVnd(tick)}
            </span>
            <span className="ml-14 h-px flex-1 bg-line" />
          </div>
        ))}

        <div
          role="slider"
          tabIndex={0}
          aria-label="Revenue by day"
          aria-valuemin={1}
          aria-valuemax={days.length}
          aria-valuenow={(active ?? last) + 1}
          aria-valuetext={describeDay(days[active ?? last]!)}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onKeyDown={step}
          className="relative flex h-full touch-pan-y items-end gap-px sm:gap-0.5"
        >
          {days.map((day, index) => (
            <div
              key={day.date}
              className="flex h-full flex-1 items-end justify-center"
            >
              <div
                className={`w-full max-w-6 rounded-t-[4px] bg-chart ${active !== null && active !== index ? 'opacity-45' : ''}`}
                style={{ height: `${(day.revenueVnd / top) * 100}%` }}
              />
            </div>
          ))}
          {selected && active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-lg bg-ink px-3 py-2 text-sm whitespace-nowrap text-white"
              style={{
                left: `${centre(active)}%`,
                // Slides along with the day, so it never leaves the chart.
                transform: `translateX(-${centre(active)}%)`,
              }}
            >
              <strong className="font-semibold">
                {formatVnd(selected.revenueVnd)}
              </strong>
              <span className="block text-white/75">
                {longDay(selected.date)},{' '}
                {formatCount(selected.orders, 'order')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        className="relative mt-2 ml-14 h-5 text-xs text-muted"
        aria-hidden="true"
      >
        {days.map(
          (day, index) =>
            (last - index) % labelEvery === 0 && (
              <span
                key={day.date}
                className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums"
                style={{ left: `${centre(index)}%` }}
              >
                {shortDay(day.date)}
              </span>
            ),
        )}
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer underline underline-offset-4">
          Show as a table
        </summary>
        <div className="mt-3 max-h-72 overflow-y-auto">
          <table className="w-full tabular-nums">
            <thead className="sticky top-0 bg-tile text-left">
              <tr>
                <th scope="col" className="py-1.5 font-medium">
                  Day
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Orders
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Revenue
                </th>
              </tr>
            </thead>
            <tbody>
              {days.toReversed().map((day) => (
                <tr key={day.date} className="border-t border-line">
                  <td className="py-1.5">{longDay(day.date)}</td>
                  <td className="py-1.5 text-right">{day.orders}</td>
                  <td className="py-1.5 text-right">
                    {formatVnd(day.revenueVnd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
