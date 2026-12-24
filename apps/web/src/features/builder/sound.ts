import { setupOf, type Setup } from '@/features/sound/setup';
import {
  add,
  characterOf,
  describe,
  gramsOf,
  heardToneOfKeycaps,
  lubedTone,
  minus,
  mountIn,
  plateIn,
  tonesOfKit,
  toneOfBoard,
  toneOfSwitch,
  type Character,
  type Tone,
} from '@/features/sound/tone';
import { stock, type Tuning } from '@/features/sound/tuning';
import { voiceOf } from '@/features/sound/voices';
import {
  caseMaterialLabels,
  inText,
  keycapMaterialLabels,
  layoutLabels,
  mountLabels,
  mountsOf,
  plateLabels,
  profileLabels,
  switchPlasticLabels,
} from '@/features/catalog/labels';
import { PLATES, type Mount } from '@shop/contracts';
import {
  hasFixedPlate,
  type AnyOption,
  type Build,
  type SpecsOf,
} from './build';

/** The service that also greases every switch. */
export const LUBED_BY_US = 'ASSEMBLY-LUBED';

/** Until something is chosen, the other parts are heard with these. */
const usual = {
  kit: {
    slug: 'qwertykeys-neo65',
    specs: {
      ...{ kind: 'keyboard-kit', layout: '65', mount: 'gasket' },
      ...{ caseMaterial: 'aluminium', plate: 'aluminium' },
      ...{ switchPins: 5, wireless: true },
    } as SpecsOf<'keyboard-kit'>,
  },
  switches: {
    slug: 'gateron-pro-black',
    specs: {
      ...{ kind: 'switch', feel: 'linear', pins: 3, silent: false },
      ...{ actuationGrams: 60, travelMm: 4 },
    } as SpecsOf<'switch'>,
  },
};

export const isLubed = ({ tuning, assembly }: Build) =>
  tuning.lubed || assembly?.sku === LUBED_BY_US;

/** @returns null as long as there is nothing to hear. */
export function soundOf(build: Build): Setup | null {
  const { kit, switches, keycaps, tuning } = build;
  if (!kit || !switches) return null;
  return setupOf({
    ...{ kit, switches, keycaps: keycaps?.specs },
    tuning: { ...tuning, lubed: isLubed(build) },
  });
}

/** The same keyboard, with this part instead of the one that is in it. */
export function soundWith(build: Build, part: AnyOption): Setup {
  const { kind } = part.specs;
  const put = <Kind>(own: Kind, wanted: AnyOption['specs']['kind']) =>
    kind === wanted ? part : own;
  const keycaps = put(build.keycaps, 'keycap-set') as Build['keycaps'];
  return setupOf({
    kit: (put(build.kit, 'keyboard-kit') as Build['kit']) ?? usual.kit,
    switches:
      (put(build.switches, 'switch') as Build['switches']) ?? usual.switches,
    keycaps: keycaps?.specs,
    tuning: { ...build.tuning, lubed: isLubed(build) },
  });
}

const ownToneOf = ({ slug, specs }: NonNullable<Build['switches']>) =>
  add(toneOfSwitch(specs), voiceOf(slug));

/** Where this build is between deep and bright, and between short and long. */
export function characterOfBuild(build: Build): Character | null {
  const { kit, switches, keycaps, tuning } = build;
  if (!kit) return null;
  return characterOf(
    add(
      toneOfBoard({ slug: kit.slug, specs: kit.specs, tuning }),
      ...(keycaps ? [heardToneOfKeycaps(keycaps.specs)] : []),
      ...(switches ? [ownToneOf(switches)] : []),
      ...(isLubed(build) ? [lubedTone] : []),
    ),
  );
}

export interface Choice {
  label: string;
  tuning: Tuning;
  isChosen: boolean;
  /** Compared with how the kit comes. Null for that itself. */
  effect: string | null;
}

export interface Detail {
  id: string;
  title: string;
  about: string;
  choices: Choice[];
  /** To draw it. */
  mount?: Mount;
}

/** Everything about this kit that somebody could do differently. */
export function detailsOf(build: Build): Detail[] {
  const { kit, tuning } = build;
  if (!kit) return [];
  const { specs } = kit;
  const choice = (
    label: string,
    change: Partial<Tuning>,
    words?: string,
  ): Choice => {
    const [as, instead] = [stock, { ...stock, ...change }].map((each) =>
      toneOfBoard({ slug: kit.slug, specs, tuning: each }),
    );
    const keys = Object.keys(change) as (keyof Tuning)[];
    const isUsual = keys.every((key) => stock[key] === change[key]);
    return {
      label,
      tuning: { ...tuning, ...change },
      isChosen: keys.every((key) => tuning[key] === change[key]),
      effect: isUsual ? null : (words ?? describe(minus(instead!, as!))),
    };
  };
  const own = plateIn({ slug: kit.slug, specs, tuning: stock });
  const mounts = mountsOf(specs);

  return [
    {
      id: 'mount',
      title: 'Mount',
      about: `How the plate is held in the case. ${
        mounts.length > 1
          ? `The box has all parts for ${mounts.length === 2 ? 'both' : 'these'}.`
          : 'This kit is made for one way only.'
      }`,
      mount: mountIn({ slug: kit.slug, specs, tuning }),
      choices: mounts.map((mount) =>
        choice(mountLabels[mount], {
          mount: mount === specs.mount ? undefined : mount,
        }),
      ),
    },
    {
      id: 'plate',
      title: 'Plate',
      about: `Holds the switches. ${
        hasFixedPlate(specs)
          ? 'Here it is one piece with the case, so nobody can swap it.'
          : specs.plate
            ? `This kit comes with ${inText(plateLabels[own])}.`
            : `The maker does not name it, so we take ${inText(plateLabels[own])}.`
      }`,
      choices: [
        own,
        ...PLATES.filter((plate) => plate !== own && !hasFixedPlate(specs)),
      ].map((plate) =>
        choice(plateLabels[plate], {
          plate: plate === own ? undefined : plate,
        }),
      ),
    },
    {
      id: 'foam',
      title: 'Foam',
      about: 'Fills the empty space around the circuit board.',
      choices: [
        choice('All layers', { foam: 'all' }),
        choice('Only in the case', { foam: 'case' }),
        choice('None', { foam: 'none' }),
      ],
    },
    {
      id: 'tape',
      title: 'Tape on the back',
      about: 'Two or three strips of masking tape behind the circuit board.',
      choices: [
        choice('None', { tape: false }),
        choice('Taped', { tape: true }),
      ],
    },
    {
      id: 'lube',
      title: 'Switches',
      about: 'Grease between the stem and the housing, put on by hand.',
      choices:
        build.assembly?.sku === LUBED_BY_US
          ? [
              {
                ...choice('Lubed by us', {}),
                effect: describe(lubedTone),
              },
            ]
          : [
              choice('As they come', { lubed: false }),
              choice('Lubed by hand', { lubed: true }, describe(lubedTone)),
            ],
    },
    {
      id: 'stabilisers',
      title: 'Stabilisers',
      about: 'Under the space bar and the other long keys.',
      choices: [
        choice('Lubed', { stabilisers: 'lubed' }),
        choice('Dry', { stabilisers: 'dry' }, 'long keys rattle'),
      ],
    },
    {
      id: 'desk',
      title: 'Below it',
      about: 'A desk answers every key that hits the bottom.',
      choices: [
        choice('Desk mat', { desk: 'mat' }),
        choice('Bare desk', { desk: 'bare' }),
      ],
    },
  ];
}

const comparedWithUsual = (tone: Tone) =>
  tone.every((db) => Math.abs(db) < 0.05) ? 'as usual' : describe(tone);

/** What the chosen parts bring along, and what each of them does. */
export function tracesOf({ kit, switches, keycaps, tuning }: Build) {
  const traces: { title: string; what: string; effect: string }[] = [];
  if (kit) {
    const { specs } = kit;
    const mount = mountIn({ slug: kit.slug, specs, tuning });
    const tones = tonesOfKit({
      slug: kit.slug,
      specs: { ...specs, mount },
    });
    traces.push(
      {
        title: 'Case',
        what: caseMaterialLabels[specs.caseMaterial],
        effect: comparedWithUsual(tones.case),
      },
      {
        title: 'Mount',
        what: mountLabels[mount],
        effect: comparedWithUsual(tones.mount),
      },
      {
        title: 'Size',
        what: layoutLabels[specs.layout],
        effect: comparedWithUsual(tones.size),
      },
    );
  }
  if (switches) {
    const { top, bottom, stem, travelMm } = switches.specs;
    const plastics = [...new Set([top, bottom, stem])]
      .filter((plastic) => plastic !== undefined)
      .map((plastic) => switchPlasticLabels[plastic]);
    traces.push({
      title: 'Switches',
      what: [...plastics, `${travelMm} mm of travel`].join(', '),
      effect: comparedWithUsual(ownToneOf(switches)),
    });
  }
  if (keycaps) {
    const { specs } = keycaps;
    traces.push({
      title: 'Keycaps',
      what: `${profileLabels[specs.profile]}, ${keycapMaterialLabels[specs.material]}, about ${gramsOf(specs).toFixed(1)} g a key`,
      effect: comparedWithUsual(heardToneOfKeycaps(specs)),
    });
  }
  return traces;
}
