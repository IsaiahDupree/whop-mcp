/**
 * Whop MCP Error Classes
 * Structured error hierarchy for all Whop API failure modes
 */

export class WhopError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode?: number,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "WhopError";
    Object.setPrototypeOf(this, WhopError.prototype);
  }
}

export class WhopAuthError extends WhopError {
  constructor(message = "Authentication failed — check your WHOP_API_KEY") {
    super(message, "AUTH_ERROR", 401);
    this.name = "WhopAuthError";
    Object.setPrototypeOf(this, WhopAuthError.prototype);
  }
}

export class WhopForbiddenError extends WhopError {
  constructor(message: string, public readonly requiredPermission?: string) {
    super(
      message,
      "FORBIDDEN",
      403,
      requiredPermission ? { requiredPermission } : undefined
    );
    this.name = "WhopForbiddenError";
    Object.setPrototypeOf(this, WhopForbiddenError.prototype);
  }
}

export class WhopNotFoundError extends WhopError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`, "NOT_FOUND", 404, { resource, id });
    this.name = "WhopNotFoundError";
    Object.setPrototypeOf(this, WhopNotFoundError.prototype);
  }
}

export class WhopValidationError extends WhopError {
  constructor(message: string, public readonly errors?: unknown) {
    super(message, "VALIDATION_ERROR", 422, errors);
    this.name = "WhopValidationError";
    Object.setPrototypeOf(this, WhopValidationError.prototype);
  }
}

export class WhopRateLimitError extends WhopError {
  constructor(public readonly retryAfterSeconds?: number) {
    super(
      retryAfterSeconds
        ? `Rate limited — retry after ${retryAfterSeconds}s`
        : "Rate limited by Whop API",
      "RATE_LIMIT",
      429,
      { retryAfterSeconds }
    );
    this.name = "WhopRateLimitError";
    Object.setPrototypeOf(this, WhopRateLimitError.prototype);
  }
}

export class WhopServerError extends WhopError {
  constructor(statusCode: number, message: string, details?: unknown) {
    super(
      `Whop server error ${statusCode}: ${message}`,
      "SERVER_ERROR",
      statusCode,
      details
    );
    this.name = "WhopServerError";
    Object.setPrototypeOf(this, WhopServerError.prototype);
  }
}

export class WhopNetworkError extends WhopError {
  constructor(message: string, public readonly cause?: unknown) {
    super(`Network error: ${message}`, "NETWORK_ERROR", undefined, { cause });
    this.name = "WhopNetworkError";
    Object.setPrototypeOf(this, WhopNetworkError.prototype);
  }
}

/**
 * Parse a Whop API error response into a typed WhopError
 */
export function parseWhopError(
  status: number,
  body: unknown,
  headers?: Headers
): WhopError {
  const msg =
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof (body as Record<string, unknown>).message === "string"
      ? (body as Record<string, unknown>).message as string
      : "Unknown error";

  switch (status) {
    case 401:
      return new WhopAuthError(msg);
    case 403: {
      const perm =
        typeof body === "object" &&
        body !== null &&
        "required_permission" in body
          ? String((body as Record<string, unknown>).required_permission)
          : undefined;
      return new WhopForbiddenError(msg, perm);
    }
    case 404: {
      const resource =
        typeof body === "object" &&
        body !== null &&
        "resource" in body
          ? String((body as Record<string, unknown>).resource)
          : "resource";
      const id =
        typeof body === "object" && body !== null && "id" in body
          ? String((body as Record<string, unknown>).id)
          : "unknown";
      return new WhopNotFoundError(resource, id);
    }
    case 422: {
      const errors =
        typeof body === "object" && body !== null && "errors" in body
          ? (body as Record<string, unknown>).errors
          : body;
      return new WhopValidationError(msg, errors);
    }
    case 429: {
      const retryAfter = headers?.get("retry-after");
      const retrySeconds = retryAfter ? parseInt(retryAfter, 10) : undefined;
      return new WhopRateLimitError(
        isNaN(retrySeconds ?? NaN) ? undefined : retrySeconds
      );
    }
    default:
      return status >= 500
        ? new WhopServerError(status, msg, body)
        : new WhopError(msg, "API_ERROR", status, body);
  }
}
