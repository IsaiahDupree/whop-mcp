/**
 * Error class tests
 */

import { describe, it, expect } from "vitest";
import {
  WhopError, WhopAuthError, WhopForbiddenError, WhopNotFoundError,
  WhopValidationError, WhopRateLimitError, WhopServerError,
  WhopNetworkError, parseWhopError,
} from "../src/errors.js";

describe("Error classes", () => {
  it("WhopError preserves code and statusCode", () => {
    const err = new WhopError("test", "TEST_CODE", 400, { extra: true });
    expect(err.code).toBe("TEST_CODE");
    expect(err.statusCode).toBe(400);
    expect(err.details).toEqual({ extra: true });
    expect(err.name).toBe("WhopError");
    expect(err instanceof WhopError).toBe(true);
    expect(err instanceof Error).toBe(true);
  });

  it("WhopAuthError has 401 status", () => {
    const err = new WhopAuthError();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("AUTH_ERROR");
    expect(err instanceof WhopAuthError).toBe(true);
    expect(err instanceof WhopError).toBe(true);
  });

  it("WhopForbiddenError captures requiredPermission", () => {
    const err = new WhopForbiddenError("Forbidden", "member:basic:read");
    expect(err.statusCode).toBe(403);
    expect(err.requiredPermission).toBe("member:basic:read");
  });

  it("WhopNotFoundError formats message", () => {
    const err = new WhopNotFoundError("membership", "mem_123");
    expect(err.message).toContain("mem_123");
    expect(err.statusCode).toBe(404);
  });

  it("WhopValidationError captures errors object", () => {
    const errors = { name: ["can't be blank"] };
    const err = new WhopValidationError("Validation failed", errors);
    expect(err.errors).toEqual(errors);
    expect(err.statusCode).toBe(422);
  });

  it("WhopRateLimitError captures retryAfterSeconds", () => {
    const err = new WhopRateLimitError(60);
    expect(err.retryAfterSeconds).toBe(60);
    expect(err.statusCode).toBe(429);
  });

  it("WhopRateLimitError works without retryAfterSeconds", () => {
    const err = new WhopRateLimitError();
    expect(err.retryAfterSeconds).toBeUndefined();
  });

  it("WhopServerError captures statusCode", () => {
    const err = new WhopServerError(503, "Service unavailable");
    expect(err.statusCode).toBe(503);
    expect(err.code).toBe("SERVER_ERROR");
  });

  it("WhopNetworkError captures cause", () => {
    const cause = new Error("ECONNREFUSED");
    const err = new WhopNetworkError("Connection refused", cause);
    expect(err.code).toBe("NETWORK_ERROR");
    expect((err.details as { cause: Error }).cause).toBe(cause);
  });
});

describe("parseWhopError", () => {
  it("parses 401 to WhopAuthError", () => {
    const err = parseWhopError(401, { message: "Unauthorized" });
    expect(err).toBeInstanceOf(WhopAuthError);
  });

  it("parses 403 to WhopForbiddenError with permission", () => {
    const err = parseWhopError(403, {
      message: "Forbidden",
      required_permission: "member:email:read",
    });
    expect(err).toBeInstanceOf(WhopForbiddenError);
    expect((err as WhopForbiddenError).requiredPermission).toBe("member:email:read");
  });

  it("parses 404 to WhopNotFoundError", () => {
    const err = parseWhopError(404, { message: "Not found", resource: "plan", id: "plan_bad" });
    expect(err).toBeInstanceOf(WhopNotFoundError);
    expect(err.message).toContain("plan_bad");
  });

  it("parses 422 to WhopValidationError with errors field", () => {
    const err = parseWhopError(422, {
      message: "Unprocessable",
      errors: { code: ["is invalid"] },
    });
    expect(err).toBeInstanceOf(WhopValidationError);
    expect((err as WhopValidationError).errors).toEqual({ code: ["is invalid"] });
  });

  it("parses 429 with retry-after header", () => {
    const headers = new Headers({ "retry-after": "30" });
    const err = parseWhopError(429, null, headers);
    expect(err).toBeInstanceOf(WhopRateLimitError);
    expect((err as WhopRateLimitError).retryAfterSeconds).toBe(30);
  });

  it("parses 429 without retry-after header", () => {
    const err = parseWhopError(429, null);
    expect(err).toBeInstanceOf(WhopRateLimitError);
    expect((err as WhopRateLimitError).retryAfterSeconds).toBeUndefined();
  });

  it("parses 500 to WhopServerError", () => {
    const err = parseWhopError(500, { message: "Server error" });
    expect(err).toBeInstanceOf(WhopServerError);
    expect(err.statusCode).toBe(500);
  });

  it("parses 503 to WhopServerError", () => {
    const err = parseWhopError(503, { message: "Service unavailable" });
    expect(err).toBeInstanceOf(WhopServerError);
    expect(err.statusCode).toBe(503);
  });

  it("parses non-standard status to base WhopError", () => {
    const err = parseWhopError(409, { message: "Conflict" });
    expect(err).toBeInstanceOf(WhopError);
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe("API_ERROR");
  });

  it("handles non-object body gracefully", () => {
    const err = parseWhopError(500, "raw string error");
    expect(err).toBeInstanceOf(WhopServerError);
    expect(err.message).toContain("Unknown error");
  });

  it("handles null body gracefully", () => {
    const err = parseWhopError(401, null);
    expect(err).toBeInstanceOf(WhopAuthError);
  });
});
