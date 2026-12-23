import type { Appearance } from '@shop/contracts';

/** The three colours of a part, small enough to go inside a button. */
export function ColourStrip({ base, detail, accent }: Appearance) {
  return (
    <span
      className="flex shrink-0 overflow-hidden rounded-[4px]"
      aria-hidden="true"
    >
      {[base, detail, accent].map((colour, index) => (
        <span key={index} className="h-5 w-2" style={{ background: colour }} />
      ))}
    </span>
  );
}
