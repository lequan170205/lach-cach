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
  'order.shipped': 'Shipped',
  'order.delivered': 'Marked as delivered',
  'order.returned': 'Took back returned items',
  'order.cancelled': 'Cancelled',
  'order.refunded': 'Refunded',
  'product.created': 'Created product',
  'product.updated': 'Edited product',
  'stock.adjusted': 'Adjusted stock',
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
        ? [`${formatVnd(data.amountVnd)}, transaction ${data.reference}`]
        : [];
    }
    case 'stock.adjusted': {
      const { data } = adjustment.safeParse(details);
      if (!data) return [];
      const change = data.change > 0 ? `+${data.change}` : `−${-data.change}`;
      return [
        `${change} (${reasonLabels[data.reason].toLowerCase()}), ${data.available} left`,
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
      return `Price of ${sku}: ${values}`;
    case 'packSize':
      return `Pieces per box of ${sku}: ${values}`;
    case 'variantName':
      return `Name of ${sku}: ${values}`;
    case 'variant':
      return to === undefined
        ? `Removed variant ${sku} (${from})`
        : `Added variant ${sku} (${to})`;
    case 'appearance':
      return `Colours of ${sku}`;
    case 'name':
      return `Name: ${values}`;
    case 'brand':
      return `Brand: ${values}`;
    case 'slug':
      return `Address: ${values}`;
    case 'status':
      return `Status: ${values}`;
    case 'description':
      return 'Description';
    case 'specs':
      return 'Specs';
    case 'variantOrder':
      return 'Order of variants';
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
