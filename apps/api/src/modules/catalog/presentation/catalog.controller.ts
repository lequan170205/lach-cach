import {
  listProductsQuerySchema,
  type ListProductsQuery,
  type ProductDetail,
  type ProductList,
} from '@shop/contracts';
import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common';
import { ProductCatalog } from '../application/product-catalog.js';

@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: ProductCatalog) {}

  @Get()
  list(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQuery,
  ): Promise<ProductList> {
    return this.catalog.list(query);
  }

  @Get(':slug')
  async detail(@Param('slug') slug: string): Promise<ProductDetail> {
    const product = await this.catalog.findBySlug(slug);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }
}
