import type { ProductStatus, StockReason } from '@shop/contracts';

export const productStatusLabels: Record<ProductStatus, string> = {
  draft: 'Draft',
  published: 'On sale',
  archived: 'Discontinued',
};

export const reasonLabels: Record<StockReason, string> = {
  delivery: 'Delivery',
  recount: 'Recount',
  damaged: 'Damaged',
};
