'use client';

import {
  MAX_VARIANTS,
  PRODUCT_KINDS,
  PRODUCT_STATUSES,
  type AdminProduct,
  type Appearance,
} from '@shop/contracts';
import { startTransition, useActionState, useState } from 'react';
import { matOf } from '@/features/catalog/art/mat';
import { ProductArt } from '@/features/catalog/art/product-art';
import { kindLabels } from '@/features/catalog/labels';
import { control } from '@/shared/form-styles';
import { useHydrated } from '@/shared/use-hydrated';
import { useShowProblem } from '@/shared/use-show-problem';
import { saveProduct, type SaveState } from '../actions';
import {
  emptyDraft,
  newVariant,
  slugify,
  toDraft,
  toInput,
  type ProductDraft,
  type VariantDraft,
} from '../draft';
import { productStatusLabels } from '../labels';
import { SelectField } from './select-field';
import { SpecsFields } from './specs-fields';

const colourLabels: Record<keyof Appearance, string> = {
  base: 'Main colour',
  detail: 'Second colour',
  accent: 'Accent colour',
};

export function ProductForm({ product }: { product?: AdminProduct }) {
  const [draft, setDraft] = useState<ProductDraft>(() =>
    product ? toDraft(product) : emptyDraft('switch'),
  );
  const [lastSaved, setLastSaved] = useState(product ? draft : null);
  const [slugFollowsName, setSlugFollowsName] = useState(!product);
  const [shownKey, setShownKey] = useState(draft.variants[0]?.key);
  const [state, save, pending] = useActionState(
    async (previous: SaveState, submitted: ProductDraft) => {
      const next = await saveProduct(
        product?.id ?? null,
        previous,
        toInput(submitted),
      );
      if (next.saved) setLastSaved(submitted);
      return next;
    },
    { version: product?.version ?? 1 },
  );

  const hydrated = useHydrated();

  const change = (part: Partial<ProductDraft>) =>
    setDraft((current) => ({ ...current, ...part }));
  const changeVariant = (key: string, part: Partial<VariantDraft>) =>
    setDraft((current) => ({
      ...current,
      variants: current.variants.map((variant) =>
        variant.key === key ? { ...variant, ...part } : variant,
      ),
    }));

  const shown =
    draft.variants.find(({ key }) => key === shownKey) ?? draft.variants[0];
  const errors = state.fieldErrors ?? {};
  const form = useShowProblem(state);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => save(draft));
      }}
    >
      {/* Text typed too early would end up in front of the old text, and
          saving too early would throw it away. */}
      <fieldset
        disabled={!hydrated}
        className="grid min-w-0 gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14"
      >
        <div className="lg:order-last">
          <div className="lg:sticky lg:top-6">
            <div
              className="aspect-[4/3] overflow-hidden rounded-2xl bg-tile"
              style={{ background: shown && matOf(shown.appearance) }}
            >
              {shown && (
                <ProductArt
                  slug={draft.slug}
                  specs={draft.specs}
                  appearance={shown.appearance}
                  sizes="24rem"
                />
              )}
            </div>
            <p className="mt-2 text-sm text-muted">
              {shown
                ? `What customers see for ${shown.name ? `“${shown.name}”` : 'this variant'}.`
                : 'Add a variant to see a picture.'}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {!product && (
            <SelectField
              id="kind"
              label="Type"
              value={draft.specs.kind}
              options={PRODUCT_KINDS.map(
                (kind) => [kind, kindLabels[kind]] as const,
              )}
              onChange={(kind) => change({ specs: emptyDraft(kind).specs })}
            />
          )}
          <TextField
            id="name"
            label="Name"
            value={draft.name}
            error={errors.name}
            onChange={(name) =>
              change(slugFollowsName ? { name, slug: slugify(name) } : { name })
            }
          />
          <TextField
            id="slug"
            label="Address"
            hint={`/products/${draft.slug}`}
            value={draft.slug}
            error={errors.slug}
            onChange={(slug) => {
              setSlugFollowsName(false);
              change({ slug });
            }}
          />
          <TextField
            id="brand"
            label="Brand"
            value={draft.brand}
            error={errors.brand}
            onChange={(brand) => change({ brand })}
          />
          <TextField
            id="description"
            label="Description"
            multiline
            value={draft.description}
            error={errors.description}
            onChange={(description) => change({ description })}
          />
          <SelectField
            id="status"
            label="Status"
            value={draft.status}
            options={PRODUCT_STATUSES.filter(
              (status) =>
                status !== 'draft' || !product || product.status === 'draft',
            ).map((status) => [status, productStatusLabels[status]] as const)}
            onChange={(status) => change({ status })}
          />

          <fieldset className="border-t border-line pt-5">
            <legend className="sr-only">Specs</legend>
            <h3 aria-hidden="true" className="font-semibold">
              Specs
            </h3>
            <SpecsFields
              specs={draft.specs}
              onChange={(specs) => change({ specs })}
            />
            <FieldError id="specs">{errors.specs}</FieldError>
          </fieldset>

          <fieldset className="border-t border-line pt-5">
            <legend className="sr-only">Variant</legend>
            <h3 aria-hidden="true" className="font-semibold">
              Variant
            </h3>
            <ul className="mt-3 space-y-4">
              {draft.variants.map((variant, index) => (
                <li
                  key={variant.key}
                  onFocus={() => setShownKey(variant.key)}
                  className={`rounded-xl bg-tile p-4 ${variant.key === shown?.key ? 'ring-2 ring-ink' : 'ring-1 ring-line'}`}
                >
                  <div className="grid gap-4 sm:grid-cols-3">
                    <TextField
                      id={`variants.${index}.name`}
                      label="Variant name"
                      value={variant.name}
                      error={errors[`variants.${index}.name`]}
                      onChange={(name) => changeVariant(variant.key, { name })}
                    />
                    <TextField
                      id={`variants.${index}.sku`}
                      label="SKU"
                      value={variant.sku}
                      // Its stock is counted under this SKU.
                      readOnly={lastSaved?.variants.some(
                        ({ key }) => key === variant.key,
                      )}
                      error={errors[`variants.${index}.sku`]}
                      onChange={(sku) =>
                        changeVariant(variant.key, { sku: sku.toUpperCase() })
                      }
                    />
                    <TextField
                      id={`variants.${index}.priceVnd`}
                      label="Price (₫)"
                      numeric
                      value={variant.price}
                      error={errors[`variants.${index}.priceVnd`]}
                      onChange={(price) =>
                        changeVariant(variant.key, { price })
                      }
                    />
                    {draft.specs.kind === 'switch' && (
                      <TextField
                        id={`variants.${index}.packSize`}
                        label="Pieces per box"
                        numeric
                        value={variant.packSize}
                        error={errors[`variants.${index}.packSize`]}
                        onChange={(packSize) =>
                          changeVariant(variant.key, { packSize })
                        }
                      />
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {(['base', 'detail', 'accent'] as const).map((part) => (
                      <label
                        key={part}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="color"
                          value={variant.appearance[part]}
                          onChange={(event) =>
                            changeVariant(variant.key, {
                              appearance: {
                                ...variant.appearance,
                                [part]: event.target.value,
                              },
                            })
                          }
                          className="h-9 w-11 cursor-pointer"
                        />
                        {colourLabels[part]}
                      </label>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        change({
                          variants: draft.variants.filter(
                            ({ key }) => key !== variant.key,
                          ),
                        })
                      }
                      className="ml-auto cursor-pointer text-sm underline underline-offset-4"
                    >
                      Remove this variant
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {draft.variants.length < MAX_VARIANTS && (
              <button
                type="button"
                onClick={() => {
                  const added = newVariant(draft.variants.at(-1));
                  change({ variants: [...draft.variants, added] });
                  setShownKey(added.key);
                }}
                className="keycap mt-4 min-h-11 cursor-pointer px-4 text-sm font-medium"
              >
                Add variant
              </button>
            )}
          </fieldset>

          <div className="border-t border-line pt-5">
            <div role="status">
              {state.message && (
                <p className="mb-4 rounded-xl bg-white p-4 font-medium ring-2 ring-esc">
                  {state.message}
                </p>
              )}
              {state.saved && draft === lastSaved && (
                <p className="mb-4 font-medium">
                  Saved. Customers see the change the next time they open the
                  page.
                </p>
              )}
            </div>
            {state.isOutdated ? (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="keycap min-h-12 cursor-pointer px-6 font-semibold"
              >
                Reload the latest version
              </button>
            ) : (
              <button
                disabled={pending}
                className="keycap keycap-primary min-h-12 cursor-pointer px-6 font-semibold disabled:cursor-wait"
              >
                {pending
                  ? 'Saving…'
                  : product
                    ? 'Save changes'
                    : 'Create product'}
              </button>
            )}
          </div>
        </div>
      </fieldset>
    </form>
  );
}

function TextField({
  id,
  label,
  hint,
  value,
  error,
  multiline = false,
  numeric = false,
  readOnly,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  multiline?: boolean;
  numeric?: boolean;
  readOnly?: boolean;
  onChange: (value: string) => void;
}) {
  const props = {
    id,
    value,
    readOnly,
    autoComplete: 'off',
    onChange: (event: { target: { value: string } }) =>
      onChange(event.target.value),
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
    className: `${control} read-only:bg-transparent read-only:text-muted`,
  };
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {multiline ? (
        <textarea {...props} rows={4} />
      ) : (
        <input {...props} inputMode={numeric ? 'numeric' : undefined} />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 truncate text-sm text-muted">
          {hint}
        </p>
      )}
      <FieldError id={id}>{error}</FieldError>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children?: string }) {
  return (
    children && (
      <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-esc">
        {children}
      </p>
    )
  );
}
