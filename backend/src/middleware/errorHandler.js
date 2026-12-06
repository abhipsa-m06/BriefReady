import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: 'Invalid resource identifier format.' });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed';
    return res.status(400).json({ error: firstMsg });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }

  if (
    err?.name === 'MongooseServerSelectionError' ||
    err?.name === 'MongoServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.message?.includes('MONGODB_URI')
  ) {
    console.error('[DB Error]', err.message);
    return res.status(503).json({
      error: 'Database connection unavailable. Please verify MONGODB_URI and Atlas network access.',
    });
  }

  console.error('[API Error]', err);
  return res.status(500).json({
    error: 'An unexpected server error occurred. Please try again.',
  });
}
