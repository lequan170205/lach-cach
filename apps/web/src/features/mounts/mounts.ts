import type { Mount } from '@shop/contracts';

interface About {
  how: string;
  feel: string;
  sound: string;
  /** What to know before buying one. */
  mind: string;
  /** Millimetres that the plate gives under a finger, to draw it. */
  give: number;
}

/**
 * What builders and makers agree on, see docs/adr/0017. Nobody has measured
 * it, and a good or a bad case can matter more than the way it is mounted.
 */
export const aboutMounts: Record<Mount, About> = {
  'integrated-plate': {
    how: 'There is nothing to mount. The plate is cut out of the same block as the top of the case.',
    feel: 'The firmest of all, and the same under every key.',
    sound: 'Loud, bright and clear. The metal can ring along.',
    mind: 'You can never swap the plate.',
    give: 0,
  },
  tray: {
    how: 'The circuit board is screwed onto a few posts in the bottom of the case. The plate only sits on the switches.',
    feel: 'Firm above the posts and softer between them, so not every key feels the same.',
    sound: 'Bright, and a little different from key to key.',
    mind: 'The simplest one to build and to open. Many 60% cases and boards fit each other this way.',
    give: 0.4,
  },
  top: {
    how: 'The plate has tabs around its edge. Screws pull them up against the top half of the case.',
    feel: 'Firm and direct, with the same feel from edge to edge.',
    sound: 'Crisp and open. More of each key goes into the case.',
    mind: 'Turn all screws equally tight, or some keys feel harder than others.',
    give: 0.6,
  },
  sandwich: {
    how: 'The edge of the plate lies between the two halves of the case. The screws of the case clamp it.',
    feel: 'Firm, and held all the way around instead of at single points.',
    sound: 'Full, with clear highs. The plate decides a lot here.',
    mind: 'The plate has to be made for exactly this case.',
    give: 0.7,
  },
  bottom: {
    how: 'A top mount upside down: the tabs of the plate are screwed onto the bottom half of the case.',
    feel: 'Firm, a touch rounder than a top mount.',
    sound:
      'Between a top mount and something softer. The bottom of a case is heavy and rings less.',
    mind: 'Rare. We found no kit with it that is on sale, so we have none either.',
    give: 0.9,
  },
  'isolated-top': {
    how: 'A top mount with a sleeve of silicone on every tab, so that no metal touches metal. With rubber rings on the screws, people call it a burger mount.',
    feel: 'Still firm, but it no longer ends hard.',
    sound: 'As open as a top mount, without most of the ringing.',
    mind: 'Do not turn the screws tight, or the silicone has nothing left to give.',
    give: 1.6,
  },
  gasket: {
    how: 'The tabs of the plate lie between strips of foam or silicone. No screw touches the plate.',
    feel: 'Cushioned and even. How soft it is depends on the strips.',
    sound: 'Calm and rather deep, without ringing.',
    mind: 'Squeezed too hard by the case, it feels like a top mount.',
    give: 2.6,
  },
  'pcb-gasket': {
    how: 'The soft pads hold the circuit board, not the plate. The plate only sits on the switches and touches nothing.',
    feel: 'Softer than a gasket mount, with some bounce.',
    sound: 'Deeper, with less of the plate in it.',
    mind: 'With a board to solder, it also works without any plate, which is the softest a keyboard gets.',
    give: 3.4,
  },
  'leaf-spring': {
    how: 'Thin strips of bent metal carry the plate. They give like the springs of a cart.',
    feel: 'Soft, but controlled, and the same under every key.',
    sound: 'Clean and warm, never harsh.',
    mind: 'Metal does not age as rubber does. Only few makers build it.',
    give: 3.4,
  },
  'o-ring': {
    how: 'One ring of silicone runs around the edge, between plate and circuit board. It is squeezed against the walls of the case, and nothing else holds it.',
    feel: 'Very soft and bouncy. A harder ring makes it firmer.',
    sound: 'Deep and damped.',
    mind: 'There is no screw inside: you pull the whole keyboard out by hand.',
    give: 4.2,
  },
  spring: {
    how: 'The plate stands on small coil springs, and on nothing else.',
    feel: 'It floats. Every key bounces, and other springs make it softer or firmer.',
    sound: 'Deep. Sometimes you hear the springs sing.',
    mind: 'It takes patience to put together, and it is not for people who want a firm keyboard.',
    give: 5,
  },
};

/** Metal holds the plate in these. In the others, something soft does. */
export const firmMounts: readonly Mount[] = [
  ...(['integrated-plate', 'tray', 'top', 'sandwich', 'bottom'] as const),
];

export const mountHref = (mount: Mount): string => `/mounts#${mount}`;
