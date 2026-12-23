import {
  listOrdersQuerySchema,
  orderIdSchema,
  refundOrderSchema,
  salesQuerySchema,
  type ListOrdersQuery,
  type Order as OrderView,
  type OrderCounts,
  type OrderPage,
  type RefundOrder,
  type SalesQuery,
  type SalesReport,
  type Staff,
} from '@shop/contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  AdminOnly,
  CurrentStaff,
  StaffOnly,
} from '../../../shared/presentation/staff-guard.js';
import { OrderOverview } from '../application/order-overview.js';
import { ProcessOrder } from '../application/process-order.js';
import { presentOrder } from './order.presenter.js';

const OrderId = () => Param('id', { schema: orderIdSchema });

@Controller('admin')
@StaffOnly()
export class AdminOrdersController {
  constructor(
    private readonly overview: OrderOverview,
    private readonly processOrder: ProcessOrder,
  ) {}

  @Get('orders')
  list(
    @Query({ schema: listOrdersQuerySchema }) query: ListOrdersQuery,
  ): Promise<OrderPage> {
    return this.overview.list(query);
  }

  @Get('orders/counts')
  counts(): Promise<OrderCounts> {
    return this.overview.counts();
  }

  @Get('sales')
  @AdminOnly()
  sales(
    @Query({ schema: salesQuerySchema }) query: SalesQuery,
  ): Promise<SalesReport> {
    return this.overview.sales(query);
  }

  @Post('orders/:id/ship')
  @HttpCode(200)
  async ship(
    @OrderId() id: string,
    @CurrentStaff() staff: Staff,
  ): Promise<OrderView> {
    return presentOrder(await this.processOrder.ship(id, staff));
  }

  @Post('orders/:id/deliver')
  @HttpCode(200)
  async deliver(
    @OrderId() id: string,
    @CurrentStaff() staff: Staff,
  ): Promise<OrderView> {
    return presentOrder(await this.processOrder.deliver(id, staff));
  }

  @Post('orders/:id/take-back')
  @HttpCode(200)
  async takeBack(
    @OrderId() id: string,
    @CurrentStaff() staff: Staff,
  ): Promise<OrderView> {
    return presentOrder(await this.processOrder.takeBack(id, staff));
  }

  @Post('orders/:id/cancel')
  @HttpCode(200)
  async cancel(
    @OrderId() id: string,
    @CurrentStaff() staff: Staff,
  ): Promise<OrderView> {
    return presentOrder(await this.processOrder.cancel(id, staff));
  }

  /** Records a transfer that a person has made. It moves no money itself. */
  @Post('orders/:id/refund')
  @AdminOnly()
  @HttpCode(200)
  async refund(
    @OrderId() id: string,
    @Body({ schema: refundOrderSchema }) body: RefundOrder,
    @CurrentStaff() staff: Staff,
  ): Promise<OrderView> {
    return presentOrder(await this.processOrder.refund(id, body, staff));
  }
}
