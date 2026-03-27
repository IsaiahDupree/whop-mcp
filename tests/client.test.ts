/**
 * WhopClient unit tests using MSW HTTP interception
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { WhopClient, WHOP_BASE_URL } from "../src/client.js";
import {
  WhopAuthError,
  WhopForbiddenError,
  WhopNotFoundError,
  WhopValidationError,
  WhopRateLimitError,
  WhopServerError,
} from "../src/errors.js";

const TEST_API_KEY = "test-api-key-12345";

function makeClient() {
  return new WhopClient({ apiKey: TEST_API_KEY, retryDelayMs: 10 });
}

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ─── Auth & Construction ──────────────────────────────────────────────────

describe("WhopClient construction", () => {
  it("throws if apiKey is empty", () => {
    expect(() => new WhopClient({ apiKey: "" })).toThrow("WHOP_API_KEY is required");
  });

  it("sets Authorization header correctly", async () => {
    let capturedAuth = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, ({ request }) => {
        capturedAuth = request.headers.get("authorization") ?? "";
        return HttpResponse.json({ data: [], pagination: { current_page: 1, total_count: 0, total_page: 1, next_page: null } });
      })
    );

    await makeClient().get("/memberships");
    expect(capturedAuth).toBe(`Bearer ${TEST_API_KEY}`);
  });
});

// ─── HTTP Methods ─────────────────────────────────────────────────────────

describe("HTTP methods", () => {
  it("GET sends query params", async () => {
    let capturedUrl = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ data: [], pagination: { current_page: 1, total_count: 0, total_page: 1, next_page: null } });
      })
    );
    await makeClient().get("/memberships", { page: 2, per: 10 });
    const url = new URL(capturedUrl);
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("per")).toBe("10");
  });

  it("GET omits undefined/null params", async () => {
    let capturedUrl = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ data: [], pagination: { current_page: 1, total_count: 0, total_page: 1, next_page: null } });
      })
    );
    await makeClient().get("/memberships", { page: 1, status: undefined, per: null });
    const url = new URL(capturedUrl);
    expect(url.searchParams.has("status")).toBe(false);
    expect(url.searchParams.has("per")).toBe(false);
  });

  it("POST sends JSON body", async () => {
    let capturedBody: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/messages`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({ id: "msg_1", content: "hello", channel_id: "ch_1", user_id: "u_1", created_at: 0 });
      })
    );
    await makeClient().post("/messages", { channel_id: "ch_1", content: "hello" });
    expect(capturedBody).toEqual({ channel_id: "ch_1", content: "hello" });
  });

  it("PATCH sends JSON body", async () => {
    let method = "";
    server.use(
      http.patch(`${WHOP_BASE_URL}/memberships/mem_1`, async ({ request }) => {
        method = request.method;
        return HttpResponse.json({ id: "mem_1" });
      })
    );
    await makeClient().patch("/memberships/mem_1", { metadata: { foo: "bar" } });
    expect(method).toBe("PATCH");
  });

  it("DELETE sends DELETE method", async () => {
    let method = "";
    server.use(
      http.delete(`${WHOP_BASE_URL}/products/prod_1`, ({ request }) => {
        method = request.method;
        return HttpResponse.json({ deleted: true });
      })
    );
    await makeClient().delete("/products/prod_1");
    expect(method).toBe("DELETE");
  });
});

// ─── Error Handling ───────────────────────────────────────────────────────

describe("Error handling", () => {
  it("throws WhopAuthError on 401", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () =>
        HttpResponse.json({ message: "Unauthorized" }, { status: 401 })
      )
    );
    await expect(makeClient().get("/memberships")).rejects.toThrow(WhopAuthError);
  });

  it("throws WhopForbiddenError on 403", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () =>
        HttpResponse.json({ message: "Forbidden", required_permission: "member:basic:read" }, { status: 403 })
      )
    );
    const err = await makeClient().get("/memberships").catch((e) => e);
    expect(err).toBeInstanceOf(WhopForbiddenError);
    expect((err as WhopForbiddenError).requiredPermission).toBe("member:basic:read");
  });

  it("throws WhopNotFoundError on 404", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships/bad_id`, () =>
        HttpResponse.json({ message: "Not found", resource: "membership", id: "bad_id" }, { status: 404 })
      )
    );
    await expect(makeClient().get("/memberships/bad_id")).rejects.toThrow(WhopNotFoundError);
  });

  it("throws WhopValidationError on 422", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/products`, () =>
        HttpResponse.json({
          message: "Validation failed",
          errors: { name: ["can't be blank"] }
        }, { status: 422 })
      )
    );
    const err = await makeClient().post("/products", {}).catch((e) => e);
    expect(err).toBeInstanceOf(WhopValidationError);
    expect((err as WhopValidationError).errors).toEqual({ name: ["can't be blank"] });
  });

  it("throws WhopRateLimitError on 429 with retry-after", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () =>
        new HttpResponse(null, {
          status: 429,
          headers: { "retry-after": "60" }
        })
      )
    );
    const client = new WhopClient({ apiKey: TEST_API_KEY, maxRetries: 0 });
    const err = await client.get("/memberships").catch((e) => e);
    expect(err).toBeInstanceOf(WhopRateLimitError);
    expect((err as WhopRateLimitError).retryAfterSeconds).toBe(60);
  });

  it("throws WhopServerError on 500", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () =>
        HttpResponse.json({ message: "Internal server error" }, { status: 500 })
      )
    );
    const client = new WhopClient({ apiKey: TEST_API_KEY, maxRetries: 0 });
    await expect(client.get("/memberships")).rejects.toThrow(WhopServerError);
  });
});

// ─── Retry Logic ──────────────────────────────────────────────────────────

describe("Retry logic", () => {
  it("retries on 500 up to maxRetries", async () => {
    let callCount = 0;
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () => {
        callCount++;
        if (callCount < 3) {
          return HttpResponse.json({ message: "server error" }, { status: 500 });
        }
        return HttpResponse.json({ data: [], pagination: { current_page: 1, total_count: 0, total_page: 1, next_page: null } });
      })
    );
    const client = new WhopClient({ apiKey: TEST_API_KEY, maxRetries: 3, retryDelayMs: 1 });
    const result = await client.get("/memberships");
    expect(callCount).toBe(3);
    expect(result).toBeDefined();
  });

  it("retries on 429 and eventually succeeds", async () => {
    let callCount = 0;
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () => {
        callCount++;
        if (callCount === 1) {
          return new HttpResponse(null, {
            status: 429,
            headers: { "retry-after": "0" }
          });
        }
        return HttpResponse.json({ data: [], pagination: { current_page: 1, total_count: 0, total_page: 1, next_page: null } });
      })
    );
    const client = new WhopClient({ apiKey: TEST_API_KEY, maxRetries: 2, retryDelayMs: 1 });
    const result = await client.get("/memberships");
    expect(callCount).toBe(2);
    expect(result).toBeDefined();
  });

  it("stops retrying after maxRetries exhausted", async () => {
    let callCount = 0;
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () => {
        callCount++;
        return HttpResponse.json({ message: "error" }, { status: 500 });
      })
    );
    const client = new WhopClient({ apiKey: TEST_API_KEY, maxRetries: 2, retryDelayMs: 1 });
    await expect(client.get("/memberships")).rejects.toThrow(WhopServerError);
    expect(callCount).toBe(3); // initial + 2 retries
  });
});

// ─── Pagination ───────────────────────────────────────────────────────────

describe("Pagination", () => {
  it("paginateAll collects all pages", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, ({ request }) => {
        const url = new URL(request.url);
        const page = parseInt(url.searchParams.get("page") ?? "1");
        return HttpResponse.json({
          data: [{ id: `mem_${page}` }],
          pagination: {
            current_page: page,
            total_count: 2,
            total_page: 2,
            next_page: page < 2 ? page + 1 : null,
          },
        });
      })
    );
    const client = makeClient();
    const all = await client.paginateAll<{ id: string }>("/memberships");
    expect(all).toHaveLength(2);
    expect(all[0].id).toBe("mem_1");
    expect(all[1].id).toBe("mem_2");
  });

  it("stops pagination when next_page is null", async () => {
    let pageCount = 0;
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, () => {
        pageCount++;
        return HttpResponse.json({
          data: [{ id: "mem_1" }],
          pagination: { current_page: 1, total_count: 1, total_page: 1, next_page: null },
        });
      })
    );
    await makeClient().paginateAll("/memberships");
    expect(pageCount).toBe(1);
  });
});
