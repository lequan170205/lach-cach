import {
  findOrderSchema,
  orderIdSchema,
  placeOrderSchema,
  quoteCartSchema,
  type CartQuote,
  type FindOrder as FindOrderBody,
  type Order as OrderView,
  type PlaceOrder as PlaceOrderBody,
} from '@shop/contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import { CancelOrder } from '../application/cancel-order.js';
import { FindOrder } from '../application/find-order.js';
import {
  OFFERED_PAYMENT_METHODS,
  type OfferedPaymentMethods,
} from '../application/offered-payment-methods.js';
import { OrderRepository } from '../application/order.repository.js';
import { PlaceOrder } from '../application/place-order.js';
import { QuoteCart } from '../application/quote-cart.js';
import { IdempotencyKey } from './idempotency-key.decorator.js';
import { presentOrder } from './order.presenter.js';

@Controller()
export class OrderingController {
  constructor(
    private readonly quoteCart: QuoteCart,
    private readonly placeOrder: PlaceOrder,
    private readonly cancelOrder: CancelOrder,
    private readonly findOrder: FindOrder,
    private readonly orders: OrderRepository,
    @Inject(OFFERED_PAYMENT_METHODS)
    private readonly offered: OfferedPaymentMethods,
  ) {}

  @Get('payment-methods')
  paymentMethods(): OfferedPaymentMethods {
    return this.offered;
  }

  @Post('cart/quote')
  @HttpCode(200)
  quote(
    @Body({ schema: quoteCartSchema })
    { lines }: { lines: PlaceOrderBody['lines'] },
  ): Promise<CartQuote> {
    return this.quoteCart.execute(lines);
  }

  @Post('orders')
  async place(
    @IdempotencyKey() idempotencyKey: string,
    @Body({ schema: placeOrderSchema }) body: PlaceOrderBody,
  ): Promise<OrderView> {
    return presentOrder(
      await this.placeOrder.execute({ ...body, idempotencyKey }),
    );
  }

  /** Not a GET, which would leave phone numbers in the logs. */
  @Post('orders/find')
  @HttpCode(200)
  async find(
    @Body({ schema: findOrderSchema }) { code, phone }: FindOrderBody,
  ): Promise<OrderView> {
    return presentOrder(await this.findOrder.execute(code, phone));
  }

  /** The random id is the buyer's key to the order: there are no accounts. */
  @Get('orders/:id')
  async detail(
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<OrderView> {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundError('ORDER_NOT_FOUND', 'Order not found');
    return presentOrder(order);
  }

  @Post('orders/:id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<OrderView> {
    return presentOrder(await this.cancelOrder.execute(id));
  }
}
