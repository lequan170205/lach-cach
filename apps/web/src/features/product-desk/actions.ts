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
  name: 'Nhập tên, tối đa 100 ký tự.',
  brand: 'Nhập thương hiệu.',
  slug: 'Chỉ dùng chữ thường không dấu, số và dấu gạch ngang.',
  description: 'Nhập mô tả, tối đa 2.000 ký tự.',
  specs: 'Kiểm tra lại thông số.',
  'variants.sku': 'Chỉ dùng chữ in hoa không dấu, số và dấu gạch ngang.',
  'variants.name': 'Nhập tên phiên bản.',
  'variants.priceVnd': 'Nhập giá lớn hơn 0.',
  'variants.packSize': 'Nhập số chiếc trong hộp.',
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
  redirect(`/quan-tri/san-pham/${createdId}`);
}

function invalid(version: number, error: z.ZodError): SaveState {
  const fieldErrors: Record<string, string> = {};
  for (const { path } of error.issues) {
    const [field, index, part] = path;
    if (field === 'variants' && typeof index === 'number') {
      fieldErrors[`variants.${index}.${String(part)}`] =
        fieldMessages[`variants.${String(part)}`] ?? 'Chưa hợp lệ.';
    } else {
      fieldErrors[String(field)] =
        fieldMessages[String(field)] ?? 'Chưa hợp lệ.';
    }
  }
  return {
    version,
    fieldErrors,
    message: 'Chưa lưu. Sửa các ô được đánh dấu rồi lưu lại.',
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
          'Chưa lưu: người khác vừa sửa sản phẩm này. Tải lại để xem bản mới nhất rồi sửa tiếp.',
      };
    case 'SLUG_TAKEN':
      return {
        message: 'Chưa lưu.',
        fieldErrors: { slug: 'Sản phẩm khác đang dùng đường dẫn này.' },
      };
    case 'SKU_TAKEN': {
      const sku = z.object({ sku: z.string() }).safeParse(details).data?.sku;
      return {
        message: `Chưa lưu: sản phẩm khác đang dùng SKU ${sku ?? 'này'}.`,
      };
    }
    case 'DUPLICATE_SKU':
      return { message: 'Chưa lưu: có hai phiên bản trùng SKU.' };
    case 'NOTHING_TO_SELL':
      return { message: 'Chưa lưu: muốn bán thì cần ít nhất một phiên bản.' };
    case 'ALREADY_PUBLISHED':
      return {
        message:
          'Chưa lưu: sản phẩm từng được bán thì không thành nháp được nữa. Chọn “Ngừng bán” để ẩn nó.',
      };
    default:
      return { message: 'Chưa lưu được. Thử lại sau ít phút.' };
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
    return { failed: true, message: 'Nhập số khác 0, ví dụ 20 hoặc -3.' };
  }
  try {
    const { available } = await productDesk.adjustStock(adjustment.data);
    refresh();
    return { message: `Đã lưu, còn ${available}.` };
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
    refresh();
    return { failed: true, message: 'Chưa lưu: kho không còn đủ để bớt.' };
  }
}
