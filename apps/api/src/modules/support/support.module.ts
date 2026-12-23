import { Module } from '@nestjs/common';
import { DbSession } from '../../database/db-session.js';
import { Inbox } from './application/inbox.js';
import { ReceiveMessage } from './application/receive-message.js';
import { DrizzleInbox } from './infrastructure/drizzle-inbox.js';
import {
  AdminMessagesController,
  MessagesController,
} from './presentation/support.controller.js';

@Module({
  controllers: [MessagesController, AdminMessagesController],
  providers: [
    {
      provide: Inbox,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleInbox(session),
    },
    {
      provide: ReceiveMessage,
      inject: [Inbox],
      useFactory: (inbox: Inbox) => new ReceiveMessage(inbox),
    },
  ],
})
export class SupportModule {}
