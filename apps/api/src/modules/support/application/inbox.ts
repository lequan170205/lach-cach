import type {
  ListMessagesQuery,
  MessagePage,
  SendMessage,
} from '@shop/contracts';

/** What customers wrote to the shop. */
export abstract class Inbox {
  abstract add(message: SendMessage): Promise<void>;
  /** From one phone number, and from everyone together. */
  abstract countSince(
    since: Date,
    phone: string,
  ): Promise<{ fromPhone: number; total: number }>;
  /** The latest first. */
  abstract list(query: ListMessagesQuery): Promise<MessagePage>;
  /**
   * Keeps the first answer if there already is one.
   * @returns false if there is no such message.
   */
  abstract markAnswered(id: number, staffName: string): Promise<boolean>;
}
