import 'server-only';
import { salesReportSchema, type SalesQuery } from '@shop/contracts';
import { adminApi } from '@/features/staff/session';

export const getSales = ({ days }: SalesQuery) =>
  adminApi(salesReportSchema, `/admin/sales?days=${days}`);
