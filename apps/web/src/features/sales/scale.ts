/** Round values from 0 up to at least `max`, three to five steps apart. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step =
    [0.2, 0.25, 0.5, 1, 2]
      .map((factor) => factor * magnitude)
      .find((size) => max / size <= 5) ?? magnitude;
  const count = Math.ceil(max / step);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

/** Short enough for an axis: 2.500.000 becomes "2,5 tr". */
export function shortVnd(amount: number): string {
  if (amount >= 1e9) return `${number.format(amount / 1e9)} tỷ`;
  if (amount >= 1e6) return `${number.format(amount / 1e6)} tr`;
  return number.format(amount);
}

const percent = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 0,
});

/** @returns null when there is nothing to compare with. */
export function changeFrom(previous: number, current: number): string | null {
  return previous === 0
    ? null
    : percent.format((current - previous) / previous);
}
