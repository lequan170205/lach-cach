import { Global, Module } from '@nestjs/common';
import { DbSession } from '../../database/db-session.js';
import { StaffAuthenticator } from '../../shared/application/staff-authenticator.js';
import { LogIn } from './application/log-in.js';
import {
  LogInAttempts,
  PasswordHasher,
  StaffAccounts,
  StaffSessions,
} from './application/ports.js';
import { SessionAuthenticator } from './application/session-authenticator.js';
import {
  DrizzleLogInAttempts,
  DrizzleStaffAccounts,
  DrizzleStaffSessions,
} from './infrastructure/drizzle-staff.js';
import { ScryptPasswordHasher } from './infrastructure/scrypt-password-hasher.js';
import { SessionController } from './presentation/session.controller.js';

/** Global, because the guard needs the authenticator in every module. */
@Global()
@Module({
  controllers: [SessionController],
  providers: [
    { provide: PasswordHasher, useClass: ScryptPasswordHasher },
    {
      provide: StaffAccounts,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleStaffAccounts(session),
    },
    {
      provide: StaffSessions,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleStaffSessions(session),
    },
    {
      provide: LogInAttempts,
      inject: [DbSession],
      useFactory: (session: DbSession) => new DrizzleLogInAttempts(session),
    },
    {
      provide: LogIn,
      inject: [StaffAccounts, StaffSessions, LogInAttempts, PasswordHasher],
      useFactory: (...deps: ConstructorParameters<typeof LogIn>) =>
        new LogIn(...deps),
    },
    {
      provide: SessionAuthenticator,
      inject: [StaffSessions],
      useFactory: (sessions: StaffSessions) =>
        new SessionAuthenticator(sessions),
    },
    { provide: StaffAuthenticator, useExisting: SessionAuthenticator },
  ],
  exports: [StaffAuthenticator],
})
export class IdentityModule {}
