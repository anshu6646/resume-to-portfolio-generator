/**
 * An error that is safe to show to the user.
 * `status` is the HTTP status code, `code` a stable machine-readable id
 * the frontend can use to pick a message.
 */
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}
