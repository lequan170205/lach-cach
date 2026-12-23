/** A broken business rule. The HTTP layer decides how to present it. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    /** Data the caller needs to recover, such as what is still in stock. */
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** The request was fine, but the current state does not allow it. */
export class ConflictError extends DomainError {}

export class NotFoundError extends DomainError {}

/** Nobody is logged in, or not any more. */
export class UnauthenticatedError extends DomainError {}

export class ForbiddenError extends DomainError {}

export class TooManyAttemptsError extends DomainError {}
