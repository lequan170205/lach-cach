import { orderIdSchema, type PaymentInstructions } from '@shop/contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import { NeedsNoApiKey } from '../../../shared/presentation/api-key-guard.js';
import { GetPaymentInstructions } from '../application/get-payment-instructions.js';
import { ReceiveTransfer } from '../application/receive-transfer.js';
import { BankSignatureGuard } from './bank-signature.guard.js';
import {
  type SepayTransaction,
  sepayTransactionSchema,
  toBankTransfer,
} from './sepay-transaction.js';

@Controller()
export class PaymentController {
  constructor(
    private readonly getInstructions: GetPaymentInstructions,
    private readonly receiveTransfer: ReceiveTransfer,
  ) {}

  @Get('orders/:id/payment')
  async instructions(
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<PaymentInstructions> {
    const instructions = await this.getInstructions.execute(id);
    if (!instructions) {
      throw new NotFoundError('NOTHING_TO_PAY', 'This order awaits no payment');
    }
    return instructions;
  }

  /**
   * SePay watches the account and calls this for every transaction. Repeated
   * and unmatched ones also succeed: it would only send them again. Any failure
   * on our side is a 5xx, which makes it retry.
   */
  @Post('bank-transfers')
  @NeedsNoApiKey()
  @UseGuards(BankSignatureGuard)
  @HttpCode(200)
  async report(
    @Body({ schema: sepayTransactionSchema }) transaction: SepayTransaction,
  ): Promise<{ success: true }> {
    if (transaction.transferType === 'in') {
      await this.receiveTransfer.execute(toBankTransfer(transaction));
    }
    // Without exactly this, SePay counts the call as failed.
    return { success: true };
  }
}
