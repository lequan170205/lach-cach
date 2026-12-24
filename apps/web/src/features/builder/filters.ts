import type { PartKind } from '@shop/contracts';
import { mountsOf } from '@/features/catalog/labels';
import { layoutOf } from '@/features/model/layouts';
import { firmMounts } from '@/features/mounts/mounts';
import { toOklch } from '@/shared/colour';
import type { AnyOption } from './build';

export interface Filter {
  id: string;
  label: string;
  /** Of one group any may match, but of every group one has to. */
  group: string;
  matches: (option: AnyOption) => boolean;
}

const isKit =
  (test: (kit: AnyOption<'keyboard-kit'>) => boolean) => (option: AnyOption) =>
    option.specs.kind === 'keyboard-kit' &&
    test(option as AnyOption<'keyboard-kit'>);
const isSwitch =
  (test: (specs: AnyOption<'switch'>['specs']) => boolean) =>
  (option: AnyOption) =>
    option.specs.kind === 'switch' && test(option.specs);
const isSet =
  (test: (set: AnyOption<'keycap-set'>) => boolean) => (option: AnyOption) =>
    option.specs.kind === 'keycap-set' &&
    test(option as AnyOption<'keycap-set'>);

const lettersOf = ({ appearance }: AnyOption) =>
  toOklch(appearance.base).lightness;

export const filters: Record<PartKind, Filter[]> = {
  'keyboard-kit': [
    ...(
      [
        ['60', '60%'],
        ['65', '65%'],
        ['75', '75%'],
        ['tkl', 'TKL'],
        ['96', '96%'],
      ] as const
    ).map(([layout, label]) => ({
      id: layout,
      label,
      group: 'size',
      matches: isKit(({ specs }) => specs.layout === layout),
    })),
    {
      id: 'soft',
      label: 'Soft mount',
      group: 'mount',
      matches: isKit(({ specs }) =>
        mountsOf(specs).some((mount) => !firmMounts.includes(mount)),
      ),
    },
    {
      id: 'firm',
      label: 'Firm mount',
      group: 'mount',
      matches: isKit(({ specs }) =>
        mountsOf(specs).some((mount) => firmMounts.includes(mount)),
      ),
    },
    {
      id: 'aluminium',
      label: 'Aluminium',
      group: 'case',
      matches: isKit(({ specs }) => specs.caseMaterial === 'aluminium'),
    },
    {
      id: 'wireless',
      label: 'Wireless',
      group: 'connection',
      matches: isKit(({ specs }) => specs.wireless),
    },
    {
      id: 'knob',
      label: 'With a knob',
      group: 'knob',
      matches: isKit(({ slug, specs }) =>
        Boolean(layoutOf(slug, specs.layout).knob),
      ),
    },
  ],
  switch: [
    ...(
      [
        ['linear', 'Smooth'],
        ['tactile', 'With a bump'],
        ['clicky', 'Clicky'],
      ] as const
    ).map(([feel, label]) => ({
      id: feel,
      label,
      group: 'feel',
      matches: isSwitch((specs) => specs.feel === feel),
    })),
    {
      id: 'light',
      label: 'Light, under 50 g',
      group: 'force',
      matches: isSwitch(({ actuationGrams }) => actuationGrams < 50),
    },
    {
      id: 'silent',
      label: 'Silent',
      group: 'sound',
      matches: isSwitch(({ silent }) => silent),
    },
  ],
  'keycap-set': [
    {
      id: 'bright',
      label: 'Light letters',
      group: 'shade',
      matches: isSet((set) => lettersOf(set) >= 0.75),
    },
    {
      id: 'dark',
      label: 'Dark letters',
      group: 'shade',
      matches: isSet((set) => lettersOf(set) < 0.75),
    },
    ...(
      [
        ['low', 'Low', ['cherry', 'oem', 'osa']],
        ['flat', 'Flat', ['xda']],
        ['tall', 'Tall', ['sa', 'ksa', 'mtnu']],
      ] as const
    ).map(([id, label, profiles]) => ({
      id,
      label,
      group: 'shape',
      matches: isSet(({ specs }) =>
        (profiles as readonly string[]).includes(specs.profile),
      ),
    })),
  ],
};

export function narrow<Item extends AnyOption>(
  options: Item[],
  kind: PartKind,
  chosen: ReadonlySet<string>,
): Item[] {
  const groups = Map.groupBy(
    filters[kind].filter(({ id }) => chosen.has(id)),
    ({ group }) => group,
  );
  return options.filter((option) =>
    [...groups.values()].every((group) =>
      group.some(({ matches }) => matches(option)),
    ),
  );
}
