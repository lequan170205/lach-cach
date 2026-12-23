import type { Appearance } from '@shop/contracts';
import { darken, lighten } from './colour';

/** One switch seen from the front: stem, top housing, bottom housing, pins. */
export function SwitchArt({
  colours,
  className,
}: {
  colours: Appearance;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <g fill="#c89a4a">
        <rect x={76} y={186} width={8} height={34} rx={2} />
        <rect x={148} y={186} width={8} height={26} rx={2} />
      </g>
      <rect
        x={104}
        y={184}
        width={32}
        height={26}
        rx={6}
        fill={darken(colours.base, 22)}
      />

      <path
        d="M44 132h152l-10 56a6 6 0 0 1-6 5H60a6 6 0 0 1-6-5z"
        fill={colours.base}
      />
      <path d="M44 132h152l-3 16H47z" fill={darken(colours.base, 18)} />
      <rect
        x={34}
        y={122}
        width={172}
        height={14}
        rx={4}
        fill={lighten(colours.base, 12)}
      />

      <path
        d="M62 64h116a8 8 0 0 1 8 6l14 52H40l14-52a8 8 0 0 1 8-6z"
        fill={colours.detail}
      />
      <path
        d="M62 64h34L82 122H40l14-52a8 8 0 0 1 8-6z"
        fill={lighten(colours.detail, 30)}
      />
      <path d="M90 78h60l6 32H84z" fill={darken(colours.detail, 16)} />

      <rect x={92} y={44} width={56} height={36} rx={4} fill={colours.accent} />
      <rect
        x={92}
        y={66}
        width={56}
        height={14}
        fill={darken(colours.accent, 16)}
      />
      <rect
        x={111}
        y={18}
        width={18}
        height={30}
        rx={3}
        fill={darken(colours.accent, 10)}
      />
      <rect
        x={100}
        y={26}
        width={40}
        height={22}
        rx={3}
        fill={lighten(colours.accent, 8)}
      />
    </svg>
  );
}
