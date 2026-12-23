import type { ProductStatus, StockReason } from '@shop/contracts';

export const productStatusLabels: Record<ProductStatus, string> = {
  draft: 'Nháp',
  published: 'Đang bán',
  archived: 'Ngừng bán',
};

export const reasonLabels: Record<StockReason, string> = {
  delivery: 'Nhập hàng',
  recount: 'Kiểm kê lại',
  damaged: 'Hàng lỗi',
};
