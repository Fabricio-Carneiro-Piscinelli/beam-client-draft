/** Domain errors. The error middleware in app.ts turns them into HTTP statuses. */

export class NotFoundError extends Error {
  override name = 'NotFoundError';
}

/** The request conflicts with the current state (e.g. the agent is still working). */
export class ConflictError extends Error {
  override name = 'ConflictError';
}

/** Input rejected after format validation (e.g. an attachment type that is not allowed). The message goes to the user. */
export class UnprocessableError extends Error {
  override name = 'UnprocessableError';
}
