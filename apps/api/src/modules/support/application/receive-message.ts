import type { SendMessage } from '@shop/contracts';
import { TooManyAttemptsError } from '../../../shared/domain/domain-error.js';
import type { Inbox } from './inbox.js';

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_PHONE = 5;
/** Far more than people write. Keeps a script from filling the database. */
const MAX_IN_TOTAL = 100;

export class ReceiveMessage {
  constructor(private readonly inbox: Inbox) {}

  async execute(message: SendMessage): Promise<void> {
    const { fromPhone, total } = await this.inbox.countSince(
      new Date(Date.now() - WINDOW_MS),
      message.phone,
    );
    if (fromPhone >= MAX_PER_PHONE || total >= MAX_IN_TOTAL) {
      throw new TooManyAttemptsError(
        'TOO_MANY_MESSAGES',
        'Too many messages, try again later',
      );
    }
    await this.inbox.add(message);
  }
}
