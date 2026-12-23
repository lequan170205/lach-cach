import {
  logInSchema,
  type LogIn as Credentials,
  type Session,
  type Staff,
} from '@shop/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  bearerToken,
  CurrentStaff,
  StaffOnly,
} from '../../../shared/presentation/staff-guard.js';
import { LogIn } from '../application/log-in.js';
import { SessionAuthenticator } from '../application/session-authenticator.js';

@Controller('admin/session')
export class SessionController {
  constructor(
    private readonly logIn: LogIn,
    private readonly sessions: SessionAuthenticator,
  ) {}

  @Post()
  start(
    @Body({ schema: logInSchema }) credentials: Credentials,
  ): Promise<Session> {
    return this.logIn.execute(credentials);
  }

  @Get()
  @StaffOnly()
  current(@CurrentStaff() staff: Staff): Staff {
    return staff;
  }

  @Delete()
  @StaffOnly()
  @HttpCode(204)
  async end(@Req() request: Request): Promise<void> {
    await this.sessions.logOut(bearerToken(request)!);
  }
}
