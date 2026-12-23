import type { Part } from '@shop/contracts';
import { Controller, Get } from '@nestjs/common';
import { ProductCatalog } from '../application/product-catalog.js';

@Controller('parts')
export class PartsController {
  constructor(private readonly catalog: ProductCatalog) {}

  @Get()
  list(): Promise<Part[]> {
    return this.catalog.listParts();
  }
}
