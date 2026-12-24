import { formatCount } from '@/shared/format';
import { switchesNeeded, type Build } from './build';
import { longKeysOf } from './checks';
import { factsOf } from './kit-facts';
import { inText, mountLabels } from '@/features/catalog/labels';
import { aboutMounts } from '@/features/mounts/mounts';

export interface Step {
  title: string;
  /** What to do, one action each. */
  actions: string[];
  /** What goes wrong most often. */
  mind?: string;
  /** How much of the keyboard is there after this step. */
  shows: 'kit' | 'switches' | 'keycaps';
  hasKeyTest?: boolean;
  minutes: number;
}

/** Seconds for one part, for somebody who does it for the first time. */
const PER_SWITCH = 9;
const PER_KEYCAP = 5;

/** How to put exactly this keyboard together. */
export function stepsFor(build: Build): Step[] {
  const { kit, switches, keycaps } = build;
  if (!kit) return [];
  const needed = switchesNeeded(kit);
  const { others } = longKeysOf(kit);
  const { stabilisers } = factsOf(kit.slug);
  const switchName = switches?.productName ?? 'your switches';
  const pins = switches?.specs.pins;
  const { mount } = build.tuning;

  return [
    {
      title: 'Check the kit before you build',
      shows: 'kit',
      minutes: 5,
      actions: [
        `Lay out the ${kit.productName}, ${needed} switches and the keycaps.`,
        'Connect the kit to a computer with its cable.',
        `Start the key test in step ${mount ? 5 : 4} and touch the two contacts of a few sockets with metal tweezers. Each one should count as a key.`,
      ],
      mind: 'If a socket does not react, stop here and write to us. It is easier to replace a kit that has nothing in it.',
    },
    ...(mount
      ? [
          {
            title: `Change to the ${inText(mountLabels[mount])}`,
            shows: 'kit' as const,
            minutes: 20,
            actions: [
              'Unplug the cable and open the case as the manual shows. Lift the plate out together with the circuit board.',
              `Take off what holds it now, which is the ${inText(mountLabels[kit.specs.mount])}, and find the parts for the other mount in the box.`,
              `This is how it should look: ${lowerFirst(aboutMounts[mount].how)}`,
              'Before you close the case, press on the plate in all four corners. It should sit level and touch the case only where it is held.',
            ],
            mind: 'Do not pull on the thin cable between the board and the USB socket.',
          },
        ]
      : []),
    {
      title: 'Look at the stabilisers',
      shows: 'kit',
      minutes: 5,
      actions: [
        `Find them under the space bar and the ${formatCount(others, 'other long key')}.`,
        ...(stabilisers === 'included'
          ? []
          : [
              'If they are not in the board yet, put them in now. They cannot go in after the switches.',
            ]),
        'Press each one down on both sides. It should move freely and not rattle. A little grease on the wire stops a rattle.',
      ],
      mind: 'This is the one part that is hard to reach later.',
    },
    {
      title: `Put in ${formatCount(needed, 'switch', 'switches')}`,
      shows: 'switches',
      minutes: Math.round((needed * PER_SWITCH) / 60),
      actions: [
        `Look at the pins of each ${switches ? switchName : 'switch'}. ${
          pins
            ? `It has two thin metal pins${pins === 5 ? ' and three plastic ones' : ' and one plastic one'}.`
            : 'The metal pins have to be straight.'
        } Bend a crooked pin back with tweezers.`,
        'Start with the four corners, so that the plate sits level.',
        'Hold the switch straight over its hole and push until it clicks into the plate. Support the board from below if you can.',
      ],
      mind: 'Never force it. If it does not go in, a pin is bent.',
    },
    {
      title: 'Test every key',
      hasKeyTest: true,
      shows: 'switches',
      minutes: 3,
      actions: [
        'Connect the cable again and start the key test below.',
        `Press all ${needed} switches once.`,
        'If one does not react, pull it out, straighten its pins and put it back.',
      ],
    },
    {
      title: 'Put the keycaps on',
      shows: 'keycaps',
      minutes: Math.round((needed * PER_KEYCAP) / 60) + 2,
      actions: [
        keycaps && keycaps.specs.profile === 'xda'
          ? 'Lay the keys out as on the picture. All rows of this set have the same shape, so only the print tells them apart.'
          : 'Lay the keys out as on the picture. Each row has its own slope, so a key from another row looks crooked.',
        'Start with the long keys and press on both ends until the stabilisers hold them.',
        'Then do the rest, row by row, and push straight down.',
      ],
      mind: 'Pull a keycap off with a wire puller, straight up. Never lever it out.',
    },
    {
      title: kit.specs.wireless ? 'Charge it and connect' : 'Connect it',
      shows: 'keycaps',
      minutes: 2,
      actions: kit.specs.wireless
        ? [
            'Leave it on the cable until it is full once.',
            'Set the switch on the case to Bluetooth or 2.4 GHz, and pair it as the manual says.',
          ]
        : ['Plug the cable in. It works without a driver.'],
    },
  ];
}

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

/** Things to have on the table. */
export const toolsFor = (build: Build): string[] => [
  'A keycap puller and a switch puller',
  'Tweezers with metal tips',
  'A soft cloth, so that the case does not get scratched',
  ...(factsOf(build.kit?.slug ?? '').stabilisers === 'included'
    ? []
    : ['A small screwdriver, for stabilisers that are screwed in']),
  ...(build.tuning.mount ? ['The screwdriver that came with the kit'] : []),
];

export const minutesFor = (steps: Step[]): number =>
  steps.reduce((sum, { minutes }) => sum + minutes, 0);
