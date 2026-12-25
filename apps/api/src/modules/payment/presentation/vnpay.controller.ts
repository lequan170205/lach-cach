import {
  orderIdSchema,
  startVnpaySchema,
  vnpayParametersSchema,
  type StartVnpay,
  type VnpayDue,
  type VnpayOutcome,
  type VnpayPage,
} from '@shop/contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ConflictError,
  NotFoundError,
} from '../../../shared/domain/domain-error.js';
import { NeedsNoApiKey } from '../../../shared/presentation/api-key-guard.js';
import {
  ReceiveVnpayResult,
  type VnpayReceipt,
} from '../application/receive-vnpay-result.js';
import { StartVnpayPayment } from '../application/start-vnpay-payment.js';

/** Answers that VNPay understands. It asks again after all but the first two. */
const answers = {
  recorded: { RspCode: '00', Message: 'Confirm Success' },
  'already-recorded': { RspCode: '02', Message: 'Order already confirmed' },
  unknown: { RspCode: '01', Message: 'Order not found' },
  'wrong-amount': { RspCode: '04', Message: 'Invalid amount' },
  forged: { RspCode: '97', Message: 'Invalid signature' },
} satisfies Record<VnpayReceipt['status'], unknown>;

@Controller()
export class VnpayController {
  private readonly logger = new Logger(VnpayController.name);

  constructor(
    private readonly startPayment: StartVnpayPayment,
    private readonly receiveResult: ReceiveVnpayResult,
  ) {}

  @Get('orders/:id/vnpay')
  async due(
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<VnpayDue> {
    return (await this.startPayment.due(id)) ?? nothingToPay();
  }

  @Post('orders/:id/vnpay')
  async start(
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: startVnpaySchema }) body: StartVnpay,
  ): Promise<VnpayPage> {
    const url = await this.startPayment.execute(id, body);
    return url ? { url } : nothingToPay();
  }

  /** The web server passes on what the buyer came back with. */
  @Post('vnpay/returns')
  @HttpCode(200)
  async buyerReturned(
    @Body({ schema: vnpayParametersSchema })
    parameters: Record<string, string>,
  ): Promise<VnpayOutcome> {
    const receipt = await this.receiveResult.execute(parameters);
    if (!('orderId' in receipt)) {
      throw new ConflictError(
        'VNPAY_RESULT_REFUSED',
        `It is ${receipt.status}`,
      );
    }
    return { orderId: receipt.orderId, outcome: receipt.outcome };
  }

  /**
   * VNPay calls this itself, and calls it IPN. The signature stands in for the
   * key. It expects a 200 with a code in the body, whatever has happened.
   */
  @Get('vnpay/ipn')
  @NeedsNoApiKey()
  async report(
    @Query() query: unknown,
  ): Promise<{ RspCode: string; Message: string }> {
    const parameters = vnpayParametersSchema.safeParse(query);
    if (!parameters.success) return answers.forged;
    try {
      const { status } = await this.receiveResult.execute(parameters.data);
      return answers[status];
    } catch (error) {
      this.logger.error('Could not record a payment', error);
      return { RspCode: '99', Message: 'Unknown error' };
    }
  }
}

function nothingToPay(): never {
  throw new NotFoundError('NOTHING_TO_PAY', 'This order awaits no payment');
}
