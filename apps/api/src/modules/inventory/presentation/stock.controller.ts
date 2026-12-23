import { stockQuerySchema, type Stock, type StockQuery } from '@shop/contracts';
import { Controller, Get, Query } from '@nestjs/common';
import { Inventory } from '../application/inventory.js';

@Controller('stock')
export class StockController {
  constructor(private readonly inventory: Inventory) {}

  @Get()
  async stock(
    @Query({ schema: stockQuerySchema }) { skus }: StockQuery,
  ): Promise<Stock> {
    return Object.fromEntries(await this.inventory.available(skus));
  }
}
