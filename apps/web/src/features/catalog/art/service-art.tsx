import type { Appearance } from '@shop/contracts';
import { darken } from '@/shared/colour';

/** Three keycaps in place, and the fourth on its way down. */
export function ServiceArt({
  colours: { accent },
  className,
}: {
  colours: Appearance;
  className?: string;
}) {
  const cap = (x: number, y: number, colour: string) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="52" height="54" rx="8" fill={darken(colour, 22)} />
      <rect x="6" y="3" width="40" height="38" rx="6" fill={colour} />
    </g>
  );
  return (
    <svg viewBox="0 0 200 150" className={className} aria-hidden="true">
      <rect x="38" y="20" width="124" height="122" rx="12" fill="#17233a" />
      {cap(46, 28, '#f3f6f9')}
      {cap(46, 82, '#f3f6f9')}
      {cap(102, 82, '#f3f6f9')}
      <rect x="110" y="34" width="36" height="38" rx="4" fill="#0b1424" />
      <path d="M124 45h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill="#8a94a6" />
      {cap(112, 2, accent)}
    </svg>
  );
}
