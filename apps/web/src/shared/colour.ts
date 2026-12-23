/*
 * The same results as CSS `color-mix(in oklab, …)`. Computed here because the
 * drawings also end up in link previews, whose renderer does not know it.
 */

type Rgb = [red: number, green: number, blue: number];

const parse = (hex: string): Rgb =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as Rgb;

const toLinear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const toHex = (linear: number) => {
  const c = Math.min(Math.max(linear, 0), 1);
  const encoded = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(encoded * 255)
    .toString(16)
    .padStart(2, '0');
};

/** Lightness from 0 to 1, chroma from 0 to about 0.3, hue in degrees. */
export interface Oklch {
  lightness: number;
  chroma: number;
  hue: number;
}

/** Cube roots of the cone responses, which OKLab is a rotation of. */
function toCones(hex: string): Rgb {
  const [r, g, b] = parse(hex).map(toLinear) as Rgb;
  return [
    0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
    0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
    0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
  ].map(Math.cbrt) as Rgb;
}

function fromCones(cones: Rgb): Rgb {
  const [l, m, s] = cones.map((cone) => cone ** 3) as Rgb;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const toColour = (linear: Rgb) => `#${linear.map(toHex).join('')}`;

export function toOklch(hex: string): Oklch {
  const [l, m, s] = toCones(hex);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    chroma: Math.hypot(a, b),
    hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
  };
}

/** Gives up chroma, never lightness or hue, for what a screen cannot show. */
export function fromOklch({ lightness, chroma, hue }: Oklch): string {
  const angle = (hue * Math.PI) / 180;
  for (let c = chroma; ; c -= 0.005) {
    const a = Math.max(c, 0) * Math.cos(angle);
    const b = Math.max(c, 0) * Math.sin(angle);
    const linear = fromCones([
      lightness + 0.3963377774 * a + 0.2158037573 * b,
      lightness - 0.1055613458 * a - 0.0638541728 * b,
      lightness - 0.0894841775 * a - 1.291485548 * b,
    ]);
    if (c <= 0 || linear.every((x) => x >= -0.001 && x <= 1.001)) {
      return toColour(linear);
    }
  }
}

/**
 * Mixes with black (0) or white (1). In OKLab both are plain greys, so mixing
 * scales the colour and moves its lightness.
 */
function mixWithGrey(hex: string, lightness: 0 | 1, percent: number): string {
  const keep = 1 - percent / 100;
  return toColour(
    fromCones(
      toCones(hex).map((cone) => cone * keep + lightness * (1 - keep)) as Rgb,
    ),
  );
}

export const darken = (hex: string, percent: number) =>
  mixWithGrey(hex, 0, percent);

export const lighten = (hex: string, percent: number) =>
  mixWithGrey(hex, 1, percent);

/** Dark or light legend, whichever reads better on the given #rrggbb. */
export function legendOn(hex: string): string {
  const [r, g, b] = parse(hex);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 140 ? '#17233a' : '#f3f6f9';
}
