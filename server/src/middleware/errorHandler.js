import multer from 'multer';
import { config } from '../config.js';
import { AppError } from '../utils/AppError.js';

/** Unknown route under /api. */
export function notFound(req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`));
}

/**
 * Turns every error into the same JSON shape:
 *   { error: { code, message } }
 * Internal details are logged, never sent to the user.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err instanceof multer.MulterError) {
    error =
      err.code === 'LIMIT_FILE_SIZE'
        ? new AppError(413, 'FILE_TOO_LARGE', `The file is too large. The maximum size is ${config.maxFileSizeMb} MB.`)
        : new AppError(400, 'UPLOAD_ERROR', 'The upload failed. Please upload a single PDF file in the "resume" field.');
  }

  // Bad JSON bodies (from express.json).
  if (err.type === 'entity.parse.failed') {
    error = new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  } else if (err.type === 'entity.too.large') {
    error = new AppError(413, 'BODY_TOO_LARGE', 'The request is too large.');
  }

  if (!(error instanceof AppError)) {
    console.error('[unexpected error]', err);
    error = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong while processing your resume. Please try again.');
  }

  res.status(error.status).json({ error: { code: error.code, message: error.message } });
}
