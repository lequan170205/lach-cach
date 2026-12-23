import type { Appearance } from '@shop/contracts';
import { fromOklch, toOklch, type Oklch } from '@/shared/colour';

/** Below this a colour reads as grey, and its hue means nothing. */
const GREY = 0.03;

/**
 * The desk mat a product lies on. Its hue is the product's own second colour,
 * so every colourway brings its own surroundings and none needs choosing by
 * hand. Always light enough for dark text.
 */
export function matOf({ base, detail, accent }: Appearance): string {
  const body = toOklch(base);
  const [voice] = [detail, accent, base]
    .map(toOklch)
    .filter(({ chroma }) => chroma > GREY)
    .sort((a, b) => fit(b, body) - fit(a, body));
  // A product without any colour gets the cool grey of the shop.
  if (!voice) return fromOklch({ lightness: 0.8, chroma: 0.03, hue: 255 });
  return fromOklch({
    // A pale product needs a deeper mat to stand out from.
    lightness: body.lightness > 0.78 ? 0.78 : 0.84,
    chroma: Math.min(Math.max(voice.chroma, 0.075), strongest(voice.hue)),
    hue: voice.hue,
  });
}

/**
 * Yellow is a calm colour even at full strength. A red mat as strong would look
 * like candy and hide the red button that lies on it.
 */
const strongest = (hue: number) => (hue > 60 && hue < 110 ? 0.13 : 0.095);

/** Colourful, and not the colour the product itself is covered in. */
function fit(colour: Oklch, body: Oklch): number {
  if (body.chroma < GREY) return colour.chroma;
  const turn = Math.abs(colour.hue - body.hue) % 360;
  return colour.chroma * (Math.min(turn, 360 - turn) > 30 ? 1 : 0.4);
}
