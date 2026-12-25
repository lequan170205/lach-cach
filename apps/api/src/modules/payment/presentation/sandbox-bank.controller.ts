import { randomInt } from 'node:crypto';
import { simulateTransferSchema, type SimulateTransfer } from '@shop/contracts';
import {
  Body,
  Controller,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { loadEnv } from '../../../config/env.js';
import type { BankAccount } from '../domain/bank-account.js';
import { BANK_ACCOUNT } from './bank-account.token.js';
import { type SepayTransaction, vietnamTime } from './sepay-transaction.js';
import {
  sign,
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
} from './webhook-signature.js';

/** Far above the ids of SePay, which must never look like one of these. */
const FIRST_SANDBOX_ID = 1e15;

/**
 * Plays the bank and SePay in demos and tests. It has no shortcut into the shop:
 * it signs its reports and sends them over HTTP, exactly as SePay does.
 */
@Controller('sandbox-bank')
export class SandboxBankController {
  constructor(@Inject(BANK_ACCOUNT) private readonly account: BankAccount) {}

  @Post('transfers')
  @HttpCode(204)
  async transfer(
    @Body({ schema: simulateTransferSchema })
    { amountVnd, content, reports = 1 }: SimulateTransfer,
    @Req() request: Request,
  ): Promise<void> {
    // With a real account, this would let anyone mark an order as paid.
    if (!this.account.isSandbox) throw new NotFoundException();

    const transaction: SepayTransaction = {
      id: FIRST_SANDBOX_ID + randomInt(2 ** 47),
      transferType: 'in',
      transferAmount: amountVnd,
      content,
      transactionDate: vietnamTime(new Date()),
    };
    const url = `http://127.0.0.1:${request.socket.localPort}/bank-transfers`;
    await Promise.all(
      Array.from({ length: reports }, () => report(url, transaction)),
    );
  }
}

async function report(url: string, transaction: object): Promise<void> {
  const body = JSON.stringify(transaction);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const response = await fetch(url, {
    method: 'POST',
    body,
    headers: {
      'Content-Type': 'application/json',
      [TIMESTAMP_HEADER]: timestamp,
      [SIGNATURE_HEADER]: sign(
        loadEnv().BANK_WEBHOOK_SECRET,
        timestamp,
        Buffer.from(body),
      ),
    },
  });
  if (!response.ok) {
    throw new Error(`The shop refused the report with ${response.status}`);
  }
}
