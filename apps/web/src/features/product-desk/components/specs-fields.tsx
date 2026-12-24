import { LAYOUTS, type Layout, type ProductSpecs } from '@shop/contracts';
import {
  caseMaterialLabels,
  feelLabels,
  keycapMaterialLabels,
  layoutLabels,
  mountLabels,
  plateLabels,
  profileLabels,
  switchPlasticLabels,
} from '@/features/catalog/labels';
import { control } from '@/shared/form-styles';
import { SelectField } from './select-field';

type Change = (specs: ProductSpecs) => void;

const entries = <Key extends string>(labels: Record<Key, string>) =>
  Object.entries(labels) as [Key, string][];

/** For what a maker does not always say. */
const withUnknown = <Key extends string>(labels: Record<Key, string>) =>
  [['', 'Not known'], ...entries(labels)] as [Key | '', string][];

const pins = [
  [3, '3-pin'],
  [5, '5-pin'],
] as const;

export function SpecsFields({
  specs,
  onChange,
}: {
  specs: ProductSpecs;
  onChange: Change;
}) {
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <SelectField
            id="layout"
            label="Layout"
            value={specs.layout}
            options={LAYOUTS.map((layout) => [layout, layoutLabels[layout]])}
            onChange={(layout) => onChange({ ...specs, layout })}
          />
          <SelectField
            id="mount"
            label="Mount"
            value={specs.mount}
            options={entries(mountLabels)}
            onChange={(mount) => onChange({ ...specs, mount })}
          />
          <SelectField
            id="caseMaterial"
            label="Case"
            value={specs.caseMaterial}
            options={entries(caseMaterialLabels)}
            onChange={(caseMaterial) => onChange({ ...specs, caseMaterial })}
          />
          <SelectField
            id="plate"
            label="Plate"
            value={specs.plate ?? ''}
            options={withUnknown(plateLabels)}
            onChange={(plate) =>
              onChange({ ...specs, plate: plate || undefined })
            }
          />
          <SelectField
            id="switchPins"
            label="Switches"
            value={specs.switchPins}
            options={[
              [3, '3-pin only'],
              [5, '3-pin and 5-pin'],
            ]}
            onChange={(switchPins) => onChange({ ...specs, switchPins })}
          />
          <label className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={specs.wireless}
              onChange={(event) =>
                onChange({ ...specs, wireless: event.target.checked })
              }
              className="size-4 accent-ink"
            />
            Has wireless
          </label>
        </div>
      );
    case 'switch':
      return (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <SelectField
            id="feel"
            label="Feel"
            value={specs.feel}
            options={entries(feelLabels)}
            onChange={(feel) => onChange({ ...specs, feel })}
          />
          <SelectField
            id="pins"
            label="Pins"
            value={specs.pins}
            options={pins}
            onChange={(count) => onChange({ ...specs, pins: count })}
          />
          <NumberField
            id="actuationGrams"
            label="Actuation force (g)"
            value={specs.actuationGrams}
            onChange={(actuationGrams) =>
              onChange({ ...specs, actuationGrams })
            }
          />
          <NumberField
            id="travelMm"
            label="Travel (mm)"
            step={0.1}
            value={specs.travelMm}
            onChange={(travelMm) => onChange({ ...specs, travelMm })}
          />
          {(
            [
              ['top', 'Top housing'],
              ['bottom', 'Bottom housing'],
              ['stem', 'Stem'],
            ] as const
          ).map(([part, label]) => (
            <SelectField
              key={part}
              id={part}
              label={label}
              value={specs[part] ?? ''}
              options={withUnknown(switchPlasticLabels)}
              onChange={(plastic) =>
                onChange({ ...specs, [part]: plastic || undefined })
              }
            />
          ))}
          <label className="flex items-center gap-2.5 self-end pb-2.5">
            <input
              type="checkbox"
              checked={specs.silent}
              onChange={(event) =>
                onChange({ ...specs, silent: event.target.checked })
              }
              className="size-4 accent-ink"
            />
            Has silencing pads
          </label>
        </div>
      );
    case 'keycap-set': {
      const toggle = (layout: Layout, supported: boolean) =>
        onChange({
          ...specs,
          layouts: LAYOUTS.filter((each) =>
            each === layout ? supported : specs.layouts.includes(each),
          ),
        });
      return (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <SelectField
            id="profile"
            label="Profile"
            value={specs.profile}
            options={entries(profileLabels)}
            onChange={(profile) => onChange({ ...specs, profile })}
          />
          <SelectField
            id="material"
            label="Material"
            value={specs.material}
            options={entries(keycapMaterialLabels)}
            onChange={(material) => onChange({ ...specs, material })}
          />
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium">Layouts</legend>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
              {LAYOUTS.map((layout) => (
                <label key={layout} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={specs.layouts.includes(layout)}
                    onChange={(event) => toggle(layout, event.target.checked)}
                    className="size-4 accent-ink"
                  />
                  {layoutLabels[layout]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      );
    }
    case 'service':
      return (
        <p className="mt-3 text-sm text-muted">
          The builder offers this together with a kit.
        </p>
      );
  }
}

function NumberField({
  id,
  label,
  value,
  step = 1,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={step}
        step={step}
        // An emptied field is NaN, which the server action turns down.
        value={Number.isNaN(value) ? '' : value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className={control}
      />
    </div>
  );
}
