import {
  listMessagesQuerySchema,
  messageIdSchema,
  sendMessageSchema,
  type ListMessagesQuery,
  type MessagePage,
  type SendMessage,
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
import { NotFoundError } from '../../../shared/domain/domain-error.js';
import {
  CurrentStaff,
  StaffOnly,
} from '../../../shared/presentation/staff-guard.js';
import { Inbox } from '../application/inbox.js';
import { ReceiveMessage } from '../application/receive-message.js';

@Controller('messages')
export class MessagesController {
  constructor(private readonly receiveMessage: ReceiveMessage) {}

  @Post()
  @HttpCode(204)
  send(@Body({ schema: sendMessageSchema }) body: SendMessage): Promise<void> {
    return this.receiveMessage.execute(body);
  }
}

@Controller('admin/messages')
@StaffOnly()
export class AdminMessagesController {
  constructor(private readonly inbox: Inbox) {}

  @Get()
  list(
    @Query({ schema: listMessagesQuerySchema }) query: ListMessagesQuery,
  ): Promise<MessagePage> {
    return this.inbox.list(query);
  }

  /** Records that a person has called back. It sends nothing itself. */
  @Post(':id/answered')
  @HttpCode(204)
  async markAnswered(
    @Param('id', { schema: messageIdSchema }) id: number,
    @CurrentStaff() staff: Staff,
  ): Promise<void> {
    if (!(await this.inbox.markAnswered(id, staff.name))) {
      throw new NotFoundError('MESSAGE_NOT_FOUND', 'Message not found');
    }
  }
}
