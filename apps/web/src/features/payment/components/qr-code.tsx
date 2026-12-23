import { encode } from 'uqr';

export function QrCode({
  payload,
  label,
  className,
}: {
  payload: string;
  label: string;
  className?: string;
}) {
  // Scanners need the light margin around the code.
  const { data, size } = encode(payload, { ecc: 'M', border: 4 });
  const modules = data
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')),
    )
    .join('');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className={className}
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={modules} fill="#17233a" />
    </svg>
  );
}
