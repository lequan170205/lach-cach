import {
  productChangeSchema,
  type AuditAction,
  type AuditEntry,
  type ProductChange,
} from '@shop/contracts';
import { z } from 'zod';
import {
  reasonLabels,
  productStatusLabels,
} from '@/features/product-desk/labels';
import { formatVnd } from '@/shared/format';

const actionLabels: Record<AuditAction, string> = {
  'order.shipped': 'Đưa đi giao',
  'order.delivered': 'Báo đã giao',
  'order.returned': 'Nhận lại hàng bị trả',
  'order.cancelled': 'Hủy đơn',
  'order.refunded': 'Hoàn tiền',
  'product.created': 'Tạo sản phẩm',
  'product.updated': 'Sửa sản phẩm',
  'stock.adjusted': 'Chỉnh tồn kho',
};

const refund = z.object({ amountVnd: z.number(), reference: z.string() });
const adjustment = z.object({
  change: z.number(),
  reason: z.enum(['delivery', 'recount', 'damaged']),
  available: z.number(),
});
const update = z.object({ changes: z.array(productChangeSchema) });

/**
 * Entries are never rewritten, so old ones may have a shape this version no
 * longer knows. Those are shown without their details.
 */
export function describe(entry: AuditEntry): {
  action: string;
  details: string[];
} {
  return {
    action: actionLabels[entry.action],
    details: detailsOf(entry),
  };
}

function detailsOf({ action, details }: AuditEntry): string[] {
  switch (action) {
    case 'order.refunded': {
      const { data } = refund.safeParse(details);
      return data
        ? [`${formatVnd(data.amountVnd)}, mã giao dịch ${data.reference}`]
        : [];
    }
    case 'stock.adjusted': {
      const { data } = adjustment.safeParse(details);
      if (!data) return [];
      const change = data.change > 0 ? `+${data.change}` : `−${-data.change}`;
      return [
        `${change} (${reasonLabels[data.reason].toLowerCase()}), còn ${data.available}`,
      ];
    }
    case 'product.updated':
      return update.safeParse(details).data?.changes.map(describeChange) ?? [];
    default:
      return [];
  }
}

function describeChange({ field, sku, from, to }: ProductChange): string {
  const values = `${show(field, from)} → ${show(field, to)}`;
  switch (field) {
    case 'price':
      return `Giá ${sku}: ${values}`;
    case 'packSize':
      return `Số chiếc mỗi hộp ${sku}: ${values}`;
    case 'variantName':
      return `Tên ${sku}: ${values}`;
    case 'variant':
      return to === undefined
        ? `Bỏ phiên bản ${sku} (${from})`
        : `Thêm phiên bản ${sku} (${to})`;
    case 'appearance':
      return `Màu của ${sku}`;
    case 'name':
      return `Tên: ${values}`;
    case 'brand':
      return `Thương hiệu: ${values}`;
    case 'slug':
      return `Đường dẫn: ${values}`;
    case 'status':
      return `Trạng thái: ${values}`;
    case 'description':
      return 'Mô tả';
    case 'specs':
      return 'Thông số';
    case 'variantOrder':
      return 'Thứ tự phiên bản';
    default:
      return field;
  }
}

function show(field: string, value: string | number | undefined): string {
  if (field === 'price' && typeof value === 'number') return formatVnd(value);
  if (field === 'status') {
    const status = z.enum(['draft', 'published', 'archived']).safeParse(value);
    if (status.success) return productStatusLabels[status.data];
  }
  return String(value);
}
