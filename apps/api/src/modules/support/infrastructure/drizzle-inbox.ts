import type {
  ListMessagesQuery,
  MessagePage,
  SendMessage,
} from '@shop/contracts';
import { and, count, desc, eq, gte, isNull, lt, sql } from 'drizzle-orm';
import type { DbSession } from '../../../database/db-session.js';
import { Inbox } from '../application/inbox.js';
import { messages } from './support.schema.js';

const PAGE_SIZE = 20;

export class DrizzleInbox extends Inbox {
  constructor(private readonly session: DbSession) {
    super();
  }

  async add(message: SendMessage): Promise<void> {
    await this.session.executor.insert(messages).values(message);
  }

  async countSince(since: Date, phone: string) {
    const [row] = await this.session.executor
      .select({
        total: count(),
        fromPhone:
          sql`count(*) filter (where ${messages.phone} = ${phone})`.mapWith(
            Number,
          ),
      })
      .from(messages)
      .where(gte(messages.sentAt, since));
    return row!;
  }

  async list({ filter, before }: ListMessagesQuery): Promise<MessagePage> {
    const isOpen = isNull(messages.answeredAt);
    const [rows, [open]] = await Promise.all([
      this.session.executor
        .select()
        .from(messages)
        .where(
          and(
            filter === 'open' ? isOpen : undefined,
            before ? lt(messages.id, before) : undefined,
          ),
        )
        .orderBy(desc(messages.id))
        .limit(PAGE_SIZE + 1),
      this.session.executor
        .select({ total: count() })
        .from(messages)
        .where(isOpen),
    ]);

    const items = rows
      .slice(0, PAGE_SIZE)
      .map(({ sentAt, answeredAt, answeredBy, ...message }) => ({
        ...message,
        sentAt: sentAt.toISOString(),
        answered: answeredAt && {
          at: answeredAt.toISOString(),
          by: answeredBy ?? '',
        },
      }));
    const hasMore = rows.length > PAGE_SIZE;
    return {
      items,
      next: hasMore ? items.at(-1)!.id : null,
      open: open!.total,
    };
  }

  async markAnswered(id: number, staffName: string): Promise<boolean> {
    const { rowCount } = await this.session.executor
      .update(messages)
      .set({
        answeredAt: sql`coalesce(${messages.answeredAt}, now())`,
        answeredBy: sql`coalesce(${messages.answeredBy}, ${staffName})`,
      })
      .where(eq(messages.id, id));
    return rowCount === 1;
  }
}
