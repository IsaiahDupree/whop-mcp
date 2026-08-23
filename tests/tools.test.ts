/**
 * Tool-level tests — verifies each tool builds correct API calls
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { WhopClient, WHOP_BASE_URL, WHOP_V1_BASE_URL } from "../src/client.js";
import {
  listMemberships, getMembership, cancelMembership,
  pauseMembership, resumeMembership, addFreeDays, uncancelMembership,
} from "../src/tools/memberships.js";
import {
  listProducts, getProduct, createProduct, updateProduct,
} from "../src/tools/products.js";
import {
  listPlans, createPlan, updatePlan,
} from "../src/tools/plans.js";
import {
  listPayments, refundPayment,
} from "../src/tools/payments.js";
import {
  getUser, checkUserAccess,
} from "../src/tools/users.js";
import {
  sendMessage, sendDm, sendNotification,
} from "../src/tools/messaging.js";
import {
  createWebhook, listWebhooks,
} from "../src/tools/webhooks.js";
import {
  createPromoCode, listPromoCodes,
} from "../src/tools/promo-codes.js";
import {
  describeStats, querySqlStats,
} from "../src/tools/stats.js";
import {
  createForumPost,
} from "../src/tools/forums.js";

const TEST_KEY = "test-key";
const client = new WhopClient({ apiKey: TEST_KEY, retryDelayMs: 1 });
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Helpers
function membershipFixture(overrides = {}) {
  return { id: "mem_1", user_id: "u_1", plan_id: "plan_1", product_id: "prod_1", status: "active", valid: true, quantity: 1, cancel_at_period_end: false, created_at: 0, ...overrides };
}

function paginatedFixture<T>(data: T[]) {
  return { data, pagination: { current_page: 1, total_count: data.length, total_page: 1, next_page: null } };
}

// ─── Memberships ──────────────────────────────────────────────────────────

describe("Membership tools", () => {
  it("listMemberships applies status filter", async () => {
    let capturedUrl = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships`, ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json(paginatedFixture([membershipFixture()]));
      })
    );
    await listMemberships(client, { status: "active", page: 1, per: 25 });
    expect(new URL(capturedUrl).searchParams.get("status[]")).toBe("active");
  });

  it("getMembership calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/memberships/mem_1`, () =>
        HttpResponse.json(membershipFixture())
      )
    );
    const result = await getMembership(client, { id: "mem_1" });
    expect(result.id).toBe("mem_1");
  });

  it("cancelMembership posts to correct path", async () => {
    let url = "";
    server.use(
      http.post(`${WHOP_BASE_URL}/memberships/mem_1/cancel`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(membershipFixture({ status: "canceled" }));
      })
    );
    const result = await cancelMembership(client, { id: "mem_1" });
    expect(result.status).toBe("canceled");
    expect(url).toContain("/memberships/mem_1/cancel");
  });

  it("uncancelMembership posts to uncancel path", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/memberships/mem_1/uncancel`, () =>
        HttpResponse.json(membershipFixture({ status: "active" }))
      )
    );
    const result = await uncancelMembership(client, { id: "mem_1" });
    expect(result.status).toBe("active");
  });

  it("pauseMembership posts to pause path", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/memberships/mem_1/pause`, () =>
        HttpResponse.json(membershipFixture({ status: "canceled" }))
      )
    );
    await pauseMembership(client, { id: "mem_1" });
  });

  it("resumeMembership posts to resume path", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/memberships/mem_1/resume`, () =>
        HttpResponse.json(membershipFixture({ status: "active" }))
      )
    );
    await resumeMembership(client, { id: "mem_1" });
  });

  it("addFreeDays sends correct body", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/memberships/mem_1/add-free-days`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(membershipFixture());
      })
    );
    await addFreeDays(client, { id: "mem_1", days: 7 });
    expect(body).toEqual({ days: 7 });
  });
});

// ─── Products ─────────────────────────────────────────────────────────────

describe("Product tools", () => {
  const productFixture = (o = {}) => ({
    id: "prod_1", name: "Test Product", slug: "test-product",
    product_type: "digital", visibility: "hidden", company_id: "co_1", created_at: 0, ...o,
  });

  it("listProducts returns paginated products", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/products`, () =>
        HttpResponse.json(paginatedFixture([productFixture()]))
      )
    );
    const res = await listProducts(client, { page: 1, per: 25 });
    expect(res.data).toHaveLength(1);
  });

  it("getProduct calls correct path (v1 surface)", async () => {
    server.use(
      http.get(`${WHOP_V1_BASE_URL}/products/prod_1`, () =>
        HttpResponse.json(productFixture())
      )
    );
    const res = await getProduct(client, { id: "prod_1" });
    expect(res.id).toBe("prod_1");
  });

  it("createProduct posts company_id + title to v1", async () => {
    // v2 POST /products answers 401 even with access_pass:create; v1 works.
    // Verified live 2026-08-23 (created prod_l75CN6090upPd).
    let body: unknown;
    let hitV2 = false;
    server.use(
      http.post(`${WHOP_BASE_URL}/products`, () => {
        hitV2 = true;
        return HttpResponse.json({}, { status: 401 });
      }),
      http.post(`${WHOP_V1_BASE_URL}/products`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(productFixture({ name: "New Product" }));
      })
    );
    await createProduct(client, {
      company_id: "biz_TEST",
      title: "New Product",
      visibility: "hidden",
    });
    const sent = body as { company_id: string; title: string };
    expect(sent.company_id).toBe("biz_TEST");
    expect(sent.title).toBe("New Product");
    expect(hitV2).toBe(false);
  });

  it("createProduct accepts the legacy name alias as title", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_V1_BASE_URL}/products`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(productFixture({ name: "Legacy" }));
      })
    );
    await createProduct(client, { company_id: "biz_TEST", name: "Legacy" });
    expect((body as { title: string }).title).toBe("Legacy");
  });

  it("updateProduct sends only changed fields", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/products/prod_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(productFixture({ visibility: "visible" }));
      })
    );
    await updateProduct(client, { id: "prod_1", visibility: "visible" });
    expect((body as { visibility: string }).visibility).toBe("visible");
    expect((body as Record<string, unknown>).id).toBeUndefined();
  });
});

// ─── Plans ────────────────────────────────────────────────────────────────

describe("Plan tools", () => {
  const planFixture = (o = {}) => ({
    id: "plan_1", plan_type: "renewal", release_method: "immediate",
    visibility: "visible", price: 999, currency: "usd",
    billing_period: "monthly", product_id: "prod_1", created_at: 0, ...o,
  });

  it("createPlan sends correct body for monthly renewal", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/plans`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(planFixture());
      })
    );
    await createPlan(client, {
      product_id: "prod_1",
      plan_type: "renewal",
      price: 999,
      currency: "usd",
      billing_period: "monthly",
      visibility: "visible",
      release_method: "immediate",
    });
    expect((body as { price: number }).price).toBe(999);
    expect((body as { billing_period: string }).billing_period).toBe("monthly");
  });

  it("updatePlan patches only specified fields", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/plans/plan_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(planFixture({ price: 1999 }));
      })
    );
    await updatePlan(client, { id: "plan_1", price: 1999 });
    expect((body as { price: number }).price).toBe(1999);
  });
});

// ─── Payments ─────────────────────────────────────────────────────────────

describe("Payment tools", () => {
  const paymentFixture = (o = {}) => ({
    id: "pay_1", amount: 999, currency: "usd", status: "succeeded",
    user_id: "u_1", created_at: 0, ...o,
  });

  it("listPayments filters by membership_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/payments`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([paymentFixture()]));
      })
    );
    await listPayments(client, { membership_id: "mem_1", page: 1, per: 25 });
    expect(new URL(url).searchParams.get("membership_id")).toBe("mem_1");
  });

  it("refundPayment sends amount for partial refund", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/payments/pay_1/refund`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(paymentFixture({ status: "partially_refunded", refunded_amount: 500 }));
      })
    );
    await refundPayment(client, { id: "pay_1", amount: 500, reason: "requested_by_customer" });
    expect((body as { amount: number }).amount).toBe(500);
  });
});

// ─── Users ────────────────────────────────────────────────────────────────

describe("User tools", () => {
  it("getUser by username", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/users/johndoe`, () =>
        HttpResponse.json({ id: "u_1", username: "johndoe", created_at: 0 })
      )
    );
    const user = await getUser(client, { id: "johndoe" });
    expect(user.username).toBe("johndoe");
  });

  it("checkUserAccess returns has_access true", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/users/u_1/access/prod_1`, () =>
        HttpResponse.json({ has_access: true, access_level: "customer" })
      )
    );
    const access = await checkUserAccess(client, { user_id: "u_1", resource_id: "prod_1" });
    expect(access.has_access).toBe(true);
    expect(access.access_level).toBe("customer");
  });

  it("checkUserAccess returns has_access false", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/users/u_2/access/prod_1`, () =>
        HttpResponse.json({ has_access: false, access_level: "no_access" })
      )
    );
    const access = await checkUserAccess(client, { user_id: "u_2", resource_id: "prod_1" });
    expect(access.has_access).toBe(false);
  });
});

// ─── Messaging ───────────────────────────────────────────────────────────

describe("Messaging tools", () => {
  it("sendMessage posts to /messages", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/messages`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: "msg_1", content: "Hello!", channel_id: "ch_1", user_id: "u_1", created_at: 0 });
      })
    );
    const msg = await sendMessage(client, {
      channel_id: "ch_1",
      content: "Hello!",
      auto_detect_links: true,
    });
    expect(msg.id).toBe("msg_1");
    expect((body as { channel_id: string }).channel_id).toBe("ch_1");
  });

  it("sendDm creates DM channel then sends message", async () => {
    let dmChannelCreated = false;
    let messageSent = false;
    server.use(
      http.post(`${WHOP_BASE_URL}/dm-channels`, () => {
        dmChannelCreated = true;
        return HttpResponse.json({ id: "dm_ch_1", participant_ids: ["u_1"], created_at: 0 });
      }),
      http.post(`${WHOP_BASE_URL}/messages`, () => {
        messageSent = true;
        return HttpResponse.json({ id: "msg_1", content: "Hey!", channel_id: "dm_ch_1", user_id: "bot", created_at: 0 });
      })
    );
    await sendDm(client, { user_id: "u_1", content: "Hey!" });
    expect(dmChannelCreated).toBe(true);
    expect(messageSent).toBe(true);
  });

  it("sendNotification requires at least one target", async () => {
    await expect(
      sendNotification(client, { title: "Test", content: "Hello" })
    ).rejects.toThrow("At least one of");
  });

  it("sendNotification posts to /notifications", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/notifications`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ sent: true });
      })
    );
    await sendNotification(client, {
      title: "Flash Sale",
      content: "50% off today!",
      company_id: "co_1",
    });
    expect((body as { title: string }).title).toBe("Flash Sale");
    expect((body as { company_id: string }).company_id).toBe("co_1");
  });
});

// ─── Webhooks ─────────────────────────────────────────────────────────────

describe("Webhook tools", () => {
  it("createWebhook rejects non-HTTPS URLs", async () => {
    await expect(
      createWebhook(client, {
        url: "http://example.com/webhook",
        events: ["membership.activated"],
      })
    ).rejects.toThrow("HTTPS");
  });

  it("createWebhook succeeds with HTTPS URL", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/webhooks`, () =>
        HttpResponse.json({
          id: "wh_1", url: "https://example.com/webhook",
          events: ["membership.activated"], active: true, created_at: 0,
        })
      )
    );
    const wh = await createWebhook(client, {
      url: "https://example.com/webhook",
      events: ["membership.activated"],
    });
    expect(wh.id).toBe("wh_1");
  });

  it("listWebhooks returns paginated results", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/webhooks`, () =>
        HttpResponse.json(paginatedFixture([{ id: "wh_1", url: "https://ex.com", events: [], active: true, created_at: 0 }]))
      )
    );
    const res = await listWebhooks(client, { page: 1, per: 25 });
    expect(res.data).toHaveLength(1);
  });
});

// ─── Promo Codes ──────────────────────────────────────────────────────────

describe("Promo code tools", () => {
  it("createPromoCode sends correct body", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/promo-codes`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          id: "promo_1", code: "SAVE20", discount_type: "percent",
          discount_amount: 20, usage_count: 0, created_at: 0,
        });
      })
    );
    await createPromoCode(client, {
      code: "SAVE20", // handlers receive post-parse values; MCP server applies Zod transform
      discount_type: "percent",
      discount_amount: 20,
    });
    expect((body as { code: string }).code).toBe("SAVE20");
    expect((body as { discount_amount: number }).discount_amount).toBe(20);
  });

  it("listPromoCodes paginates", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/promo-codes`, () =>
        HttpResponse.json(paginatedFixture([]))
      )
    );
    const res = await listPromoCodes(client, { page: 1, per: 25 });
    expect(Array.isArray(res.data)).toBe(true);
  });
});

// ─── Stats ────────────────────────────────────────────────────────────────

describe("Stats tools", () => {
  it("describeStats calls /stats/describe", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/stats/describe`, () =>
        HttpResponse.json({ metrics: [{ name: "revenue", description: "Total revenue", type: "sum" }] })
      )
    );
    const res = await describeStats(client);
    expect(res.metrics[0].name).toBe("revenue");
  });

  it("querySqlStats blocks mutating queries", async () => {
    await expect(
      querySqlStats(client, { sql: "DROP TABLE memberships" })
    ).rejects.toThrow("Only SELECT queries");

    await expect(
      querySqlStats(client, { sql: "DELETE FROM payments" })
    ).rejects.toThrow("Only SELECT queries");
  });

  it("querySqlStats allows SELECT queries", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/stats/sql`, () =>
        HttpResponse.json({ rows: [{ count: 42 }] })
      )
    );
    const res = await querySqlStats(client, { sql: "SELECT count(*) FROM memberships" }) as { rows: { count: number }[] };
    expect(res.rows[0].count).toBe(42);
  });
});

// ─── Forums ───────────────────────────────────────────────────────────────

describe("Forum tools", () => {
  it("createForumPost sends title and content", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/forum-posts`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          id: "fp_1", title: "Announcement", content: "Big news!",
          forum_id: "forum_1", user_id: "u_1", created_at: 0,
        });
      })
    );
    await createForumPost(client, {
      forum_id: "forum_1",
      title: "Announcement",
      content: "Big news!",
    });
    expect((body as { title: string }).title).toBe("Announcement");
  });
});
