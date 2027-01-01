/** A problem the user can fix. The message is safe to show on the screen. */
export class UserError extends Error {}

/** The seller must log in (again). */
export class LoginRequiredError extends UserError {
  constructor() {
    super('Please log in again.');
  }
}
