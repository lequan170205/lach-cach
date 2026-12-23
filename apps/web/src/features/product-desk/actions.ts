'use server';

import {
  adjustStockSchema,
  createProductSchema,
  updateProductSchema,
} from '@shop/contracts';
import { refresh, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ApiError } from '@/shared/api';
import * as productDesk from './api';

export interface SaveState {
  /** Of the product as this form last saw it. */
  version: number;
  saved?: boolean;
  /** Someone else saved the product first. */
  isOutdated?: boolean;
  message?: string;
  /** By path, such as "name" or "variants.0.sku". */
  fieldErrors?: Record<string, string>;
}

const fieldMessages: Record<string, string> = {
  name: 'Enter a name of up to 100 characters.',
  brand: 'Enter a brand.',
  slug: 'Use only lower-case letters, digits and hyphens.',
  description: 'Enter a description of up to 2,000 characters.',
  specs: 'Check the specs.',
  'variants.sku': 'Use only capital letters, digits and hyphens.',
  'variants.name': 'Enter a name for the variant.',
  'variants.priceVnd': 'Enter a price above 0.',
  'variants.packSize': 'Enter the number of pieces per box.',
};

export async function saveProduct(
  id: string | null,
  previous: SaveState,
  input: unknown,
): Promise<SaveState> {
  const { version } = previous;
  let createdId: string;
  try {
    if (id) {
      const product = updateProductSchema.safeParse({
        ...z.record(z.string(), z.unknown()).parse(input),
        version,
      });
      if (!product.success) return invalid(version, product.error);

      const saved = await productDesk.updateProduct(
        z.uuid().parse(id),
        product.data,
      );
      // Customers see the new price on their next click.
      updateTag('products');
      refresh();
      return { version: saved.version, saved: true };
    }

    const product = createProductSchema.safeParse(input);
    if (!product.success) return invalid(version, product.error);
    createdId = (await productDesk.createProduct(product.data)).id;
  } catch (error) {
    if (!(error instanceof ApiError) || !error.code) throw error;
    return { version, ...explain(error) };
  }
  updateTag('products');
  redirect(`/admin/products/${createdId}`);
}

function invalid(version: number, error: z.ZodError): SaveState {
  const fieldErrors: Record<string, string> = {};
  for (const { path } of error.issues) {
    const [field, index, part] = path;
    if (field === 'variants' && typeof index === 'number') {
      fieldErrors[`variants.${index}.${String(part)}`] =
        fieldMessages[`variants.${String(part)}`] ?? 'This is not valid.';
    } else {
      fieldErrors[String(field)] =
        fieldMessages[String(field)] ?? 'This is not valid.';
    }
  }
  return {
    version,
    fieldErrors,
    message: 'Not saved. Fix the highlighted fields, then save again.',
  };
}

function explain({
  code,
  details,
}: ApiError): Pick<SaveState, 'message' | 'isOutdated' | 'fieldErrors'> {
  switch (code) {
    case 'PRODUCT_CHANGED':
      return {
        isOutdated: true,
        message:
          'Not saved: someone else has just edited this product. Reload it, then make your changes again.',
      };
    case 'SLUG_TAKEN':
      return {
        message: 'Not saved.',
        fieldErrors: { slug: 'Another product already uses this address.' },
      };
    case 'SKU_TAKEN': {
      const sku = z.object({ sku: z.string() }).safeParse(details).data?.sku;
      return {
        message: `Not saved: another product already uses ${sku ? `SKU ${sku}` : 'this SKU'}.`,
      };
    }
    case 'DUPLICATE_SKU':
      return { message: 'Not saved: two variants have the same SKU.' };
    case 'NOTHING_TO_SELL':
      return {
        message: 'Not saved: a product on sale needs at least one variant.',
      };
    case 'ALREADY_PUBLISHED':
      return {
        message:
          'Not saved: a product that has been on sale cannot become a draft again. Choose “Discontinued” to hide it.',
      };
    default:
      return { message: 'Could not save. Try again in a few minutes.' };
  }
}

export interface AdjustState {
  message?: string;
  failed?: boolean;
}

export async function adjustStock(
  sku: string,
  _previous: AdjustState,
  form: FormData,
): Promise<AdjustState> {
  const adjustment = adjustStockSchema.safeParse({
    sku,
    change: Number(form.get('change')),
    reason: form.get('reason'),
  });
  if (!adjustment.success) {
    return {
      failed: true,
      message: 'Enter a number other than 0, for example 20 or -3.',
    };
  }
  try {
    const { available } = await productDesk.adjustStock(adjustment.data);
    refresh();
    return { message: `Saved, ${available} left.` };
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
    refresh();
    return {
      failed: true,
      message: 'Not saved: there is not that much in stock.',
    };
  }
}
