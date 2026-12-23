import {
  simulateTransferSchema,
  type BankTransfer,
  type SimulateTransfer,
} from '@shop/contracts';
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
import {
  sign,
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
} from './webhook-signature.js';

/**
 * Plays the bank in demos and tests. It has no shortcut into the shop: it signs
 * its reports and sends them over HTTP, like a real bank would.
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

    const transfer: BankTransfer = {
      id: `SANDBOX-${crypto.randomUUID()}`,
      amountVnd,
      content,
      occurredAt: new Date().toISOString(),
    };
    const url =
      loadEnv().BANK_WEBHOOK_URL ??
      `http://127.0.0.1:${request.socket.localPort}/bank-transfers`;
    await Promise.all(
      Array.from({ length: reports }, () => report(url, transfer)),
    );
  }
}

async function report(url: string, transfer: BankTransfer): Promise<void> {
  const body = JSON.stringify(transfer);
  const timestamp = String(Date.now());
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
