import {
  createProductSchema,
  listAdminProductsQuerySchema,
  updateProductSchema,
  type AdminProduct,
  type AdminProductPage,
  type CreateProduct,
  type ListAdminProductsQuery,
  type Staff,
  type UpdateProduct,
} from '@shop/contracts';
import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import {
  AdminOnly,
  CurrentStaff,
  StaffOnly,
} from '../../../shared/presentation/staff-guard.js';
import { ProductDesk } from '../application/product-desk.js';
import { SaveProduct } from '../application/save-product.js';
import type { Product } from '../domain/product.js';

const ProductId = () => Param('id', { schema: z.uuid() });

@Controller('admin/products')
@StaffOnly()
export class AdminProductsController {
  constructor(
    private readonly desk: ProductDesk,
    private readonly saveProduct: SaveProduct,
  ) {}

  @Get()
  list(
    @Query({ schema: listAdminProductsQuerySchema })
    query: ListAdminProductsQuery,
  ): Promise<AdminProductPage> {
    return this.desk.list(query);
  }

  @Get(':id')
  async detail(@ProductId() id: string): Promise<AdminProduct> {
    const product = await this.desk.findById(id);
    if (!product) {
      throw new NotFoundError('PRODUCT_NOT_FOUND', 'Product not found');
    }
    return product;
  }

  @Post()
  @AdminOnly()
  async create(
    @Body({ schema: createProductSchema }) input: CreateProduct,
    @CurrentStaff() staff: Staff,
  ): Promise<AdminProduct> {
    return present(await this.saveProduct.create(input, staff));
  }

  @Put(':id')
  @AdminOnly()
  async update(
    @ProductId() id: string,
    @Body({ schema: updateProductSchema }) input: UpdateProduct,
    @CurrentStaff() staff: Staff,
  ): Promise<AdminProduct> {
    return present(await this.saveProduct.update(id, input, staff));
  }
}

function present(product: Product): AdminProduct {
  const { variants, ...rest } = product.snapshot();
  return {
    ...rest,
    variants: variants.map(({ price, ...variant }) => ({
      ...variant,
      priceVnd: price.amount,
    })),
    version: product.version,
  };
}
