import { add, around, lubedTone, silence, type Tone } from './tone';

/** What people call the sound of a switch, compared with the usual one. */
const words = {
  deep: add(around(300, 2.5), around(4200, -2.5)),
  full: around(450, 3),
  high: add(around(4200, 3), around(260, -1.5)),
  clacky: around(2300, 3.5),
  soft: add(around(5500, -3.5), around(900, 1.5)),
  dry: add(around(800, 2.5), around(260, -2)),
  thin: add(around(350, -3.5), around(1700, -1.5)),
  quiet: around(1800, -4, 1.6),
  /** At the factory, unlike the recorded switch that takes its place. */
  lubed: lubedTone,
} satisfies Record<string, Tone>;

/**
 * Plastics and springs do not say everything: two switches with the same
 * numbers can sound different. For switches that nobody recorded, this is what
 * shops and reviewers write about them. The sources are in ADR 0016.
 */
const voices: Record<string, (keyof typeof words)[]> = {
  'akko-v3-cream-yellow-pro': ['clacky'],
  'cherry-mx2a-silent-red': ['lubed'],
  'epomaker-creamy-jade': ['soft', 'full'],
  'epomaker-sea-salt-silent-v3': ['quiet'],
  'epomaker-wisteria': ['dry'],
  'gateron-baby-kangaroo-2': ['clacky', 'full'],
  'gateron-jupiter-banana': ['high', 'soft'],
  'gateron-melodic': ['high'],
  'gateron-milky-yellow-pro': ['deep', 'lubed'],
  'gateron-oil-king': ['deep', 'lubed'],
  'gateron-smoothie': ['soft'],
  'gazzew-boba-u4t': ['deep'],
  'haimu-sea-salt': ['deep'],
  'hmx-saru-v2': ['clacky', 'full'],
  'kailh-box-jade': ['high'],
  'kailh-box-white-v2': ['thin'],
  'kailh-midnight-pro-silent': ['deep'],
  'sillyworks-waverider-v2': ['high', 'clacky'],
};

export const voiceOf = (slug: string): Tone =>
  Object.hasOwn(voices, slug)
    ? add(...voices[slug]!.map((word) => words[word]))
    : silence;

/** For the tests: a name that is misspelt would never be heard. */
export const switchesWithVoices = Object.keys(voices);
