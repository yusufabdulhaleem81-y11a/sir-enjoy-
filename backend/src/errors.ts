import type { FastifyInstance, FastifyReply, FastifyError } from "fastify";

/**
 * Centralised error handling.
 *
 * Domain errors map to clean HTTP responses; everything unexpected is a 500
 * with details logged (never leaked to the client).
 */

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: Record<string, string>;

  constructor(statusCode: number, code: string, message: string, details?: Record<string, string>) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, string>) {
    super(400, "validation_error", message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(401, "unauthorized", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(403, "forbidden", message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "not_found", message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, "conflict", message);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests, please try again later") {
    super(429, "rate_limited", message);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string) {
    super(503, "service_unavailable", message);
  }
}

interface ErrorBody {
  error: { code: string; message: string; details?: Record<string, string> };
}

export function errorBody(error: AppError): ErrorBody {
  const body: ErrorBody = { error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  return body;
}

export function sendError(reply: FastifyReply, error: AppError): void {
  void reply.status(error.statusCode).send(errorBody(error));
}

/**
 * Global error handler wired into Fastify. Zod validation errors are
 * flattened into field-level details; unknown errors become opaque 500s.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((rawError: unknown, request, reply) => {
    if (reply.sent) return;
    const error = rawError as FastifyError;

    // Rate limiter surfaces its own statusCode
    if (error.statusCode === 429) {
      void reply
        .status(429)
        .send({ error: { code: "rate_limited", message: "Too many requests, please try again later" } });
      return;
    }

    // Body too large / malformed multipart
    if (error.statusCode === 413) {
      void reply
        .status(413)
        .send({ error: { code: "payload_too_large", message: "The uploaded file or request body is too large" } });
      return;
    }

    if (error instanceof AppError) {
      if (error.statusCode >= 500) {
        request.log.error({ err: error }, error.message);
      }
      void reply.status(error.statusCode).send(errorBody(error));
      return;
    }

    // Zod schema failures — produce field-level details
    const issues = (error as { issues?: Array<{ path: Array<string | number | symbol>; message: string }> }).issues;
    if (Array.isArray(issues)) {
      const details: Record<string, string> = {};
      for (const issue of issues) {
        const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_";
        if (!(key in details)) details[key] = issue.message;
      }
      void reply.status(400).send({
        error: { code: "validation_error", message: "Please correct the highlighted fields", details },
      });
      return;
    }

    // Fastify JSON schema / malformed body / unsupported media type
    if (error.validation) {
      void reply.status(400).send({
        error: { code: "validation_error", message: "Invalid request", details: { _: error.message } },
      });
      return;
    }

    if (typeof error.statusCode === "number" && error.statusCode >= 400 && error.statusCode < 500) {
      const codeByStatus: Record<number, string> = {
        400: "bad_request",
        401: "unauthorized",
        403: "forbidden",
        404: "not_found",
        405: "method_not_allowed",
        409: "conflict",
        415: "unsupported_media_type",
        422: "unprocessable_entity",
      };
      const messageByStatus: Record<number, string> = {
        400: "Malformed request body",
        415: "Unsupported content type",
      };
      void reply.status(error.statusCode).send({
        error: {
          code: codeByStatus[error.statusCode] ?? "bad_request",
          message: messageByStatus[error.statusCode] ?? error.message,
        },
      });
      return;
    }

    request.log.error({ err: error }, "Unhandled server error");
    void reply.status(500).send({
      error: { code: "internal_error", message: "Something went wrong on our side. Please try again." },
    });
  });

  app.setNotFoundHandler((request, reply) => {
    void reply.status(404).send({
      error: { code: "not_found", message: `No route for ${request.method} ${request.url}` },
    });
  });
}
