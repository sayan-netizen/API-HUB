import { AppError } from "../utils/AppError.js";

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error.";

  // Mongoose invalid ObjectId cast
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for field "${err.path}".`;
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(" ");
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `A record with that ${field} already exists.`;
  }

  // Express JSON body too large
  if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request payload exceeds the maximum allowed size.";
  }

  // Malformed JSON request body
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body.";
  }

  const payload = {
    success: false,
    error: message,
  };

  if (process.env.NODE_ENV === "development" && !err.isOperational) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
