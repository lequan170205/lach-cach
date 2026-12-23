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
  base: 'Màu chính',
  detail: 'Màu phụ',
  accent: 'Màu nhấn',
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

  return (
    <form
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
                <ProductArt specs={draft.specs} appearance={shown.appearance} />
              )}
            </div>
            <p className="mt-2 text-sm text-muted">
              {shown
                ? `Hình khách sẽ thấy cho phiên bản “${shown.name || 'chưa đặt tên'}”.`
                : 'Thêm phiên bản để xem hình.'}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {!product && (
            <SelectField
              id="kind"
              label="Loại"
              value={draft.specs.kind}
              options={PRODUCT_KINDS.map(
                (kind) => [kind, kindLabels[kind]] as const,
              )}
              onChange={(kind) => change({ specs: emptyDraft(kind).specs })}
            />
          )}
          <TextField
            id="name"
            label="Tên"
            value={draft.name}
            error={errors.name}
            onChange={(name) =>
              change(slugFollowsName ? { name, slug: slugify(name) } : { name })
            }
          />
          <TextField
            id="slug"
            label="Đường dẫn"
            hint={`/san-pham/${draft.slug}`}
            value={draft.slug}
            error={errors.slug}
            onChange={(slug) => {
              setSlugFollowsName(false);
              change({ slug });
            }}
          />
          <TextField
            id="brand"
            label="Thương hiệu"
            value={draft.brand}
            error={errors.brand}
            onChange={(brand) => change({ brand })}
          />
          <TextField
            id="description"
            label="Mô tả"
            multiline
            value={draft.description}
            error={errors.description}
            onChange={(description) => change({ description })}
          />
          <SelectField
            id="status"
            label="Trạng thái"
            value={draft.status}
            options={PRODUCT_STATUSES.filter(
              (status) =>
                status !== 'draft' || !product || product.status === 'draft',
            ).map((status) => [status, productStatusLabels[status]] as const)}
            onChange={(status) => change({ status })}
          />

          <fieldset className="border-t border-line pt-5">
            <legend className="sr-only">Thông số</legend>
            <h3 aria-hidden="true" className="font-semibold">
              Thông số
            </h3>
            <SpecsFields
              specs={draft.specs}
              onChange={(specs) => change({ specs })}
            />
            <FieldError id="specs">{errors.specs}</FieldError>
          </fieldset>

          <fieldset className="border-t border-line pt-5">
            <legend className="sr-only">Phiên bản</legend>
            <h3 aria-hidden="true" className="font-semibold">
              Phiên bản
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
                      label="Tên phiên bản"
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
                      label="Giá (₫)"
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
                        label="Số chiếc mỗi hộp"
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
                      Bỏ phiên bản này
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
                Thêm phiên bản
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
                  Đã lưu. Khách thấy thay đổi ngay từ lần mở trang tiếp theo.
                </p>
              )}
            </div>
            {state.isOutdated ? (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="keycap min-h-12 cursor-pointer px-6 font-semibold"
              >
                Tải lại bản mới nhất
              </button>
            ) : (
              <button
                disabled={pending}
                className="keycap keycap-primary min-h-12 cursor-pointer px-6 font-semibold disabled:cursor-wait"
              >
                {pending
                  ? 'Đang lưu…'
                  : product
                    ? 'Lưu thay đổi'
                    : 'Tạo sản phẩm'}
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
