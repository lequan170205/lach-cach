import {
  adjustStockSchema,
  type AdjustedStock,
  type AdjustStock as Adjustment,
  type LowStock,
  type Staff,
} from '@shop/contracts';
import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  CurrentStaff,
  StaffOnly,
} from '../../../shared/presentation/staff-guard.js';
import { AdjustStock } from '../application/adjust-stock.js';
import { ListLowStock } from '../application/list-low-stock.js';

@Controller('admin/stock')
@StaffOnly()
export class AdminStockController {
  constructor(
    private readonly listLowStock: ListLowStock,
    private readonly adjustStock: AdjustStock,
  ) {}

  @Get('low')
  low(): Promise<LowStock> {
    return this.listLowStock.execute();
  }

  @Post('adjustments')
  @HttpCode(200)
  async adjust(
    @Body({ schema: adjustStockSchema }) adjustment: Adjustment,
    @CurrentStaff() staff: Staff,
  ): Promise<AdjustedStock> {
    return { available: await this.adjustStock.execute(adjustment, staff) };
  }
}
