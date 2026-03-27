/**
 * Extended tool tests — covers all new tool categories added in v2
 * Companies, Courses, Experiences, Invoices, Reviews, Disputes,
 * Entries, Transfers, Leads, and Ads.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { WhopClient, WHOP_BASE_URL } from "../src/client.js";

// Companies
import {
  getMyCompany, listCompanies, getCompany, updateCompany,
} from "../src/tools/companies.js";

// Courses
import {
  listCourses, getCourse, createCourse, updateCourse, deleteCourse,
  listCourseChapters, getCourseChapter, createCourseChapter, updateCourseChapter, deleteCourseChapter,
  listCourseLessons, getCourseLesson, createCourseLesson, updateCourseLesson, deleteCourseLesson,
  listCourseStudents,
} from "../src/tools/courses.js";

// Experiences
import {
  listExperiences, getExperience, createExperience, updateExperience, deleteExperience,
} from "../src/tools/experiences.js";

// Invoices
import {
  listInvoices, getInvoice, payInvoice, voidInvoice,
} from "../src/tools/invoices.js";

// Reviews
import {
  listReviews, getReview, createReview, updateReview, deleteReview,
} from "../src/tools/reviews.js";

// Disputes
import {
  listDisputes, getDispute, listDisputeAlerts, getDisputeAlert,
} from "../src/tools/disputes.js";

// Entries
import {
  listEntries, getEntry, approveEntry, denyEntry,
} from "../src/tools/entries.js";

// Transfers
import {
  listTransfers, getTransfer, createTransfer,
} from "../src/tools/transfers.js";

// Leads
import {
  listLeads, createLead,
} from "../src/tools/leads.js";

// Schemas for default-value tests
import { CreateTransferSchema } from "../src/tools/transfers.js";

// Ads
import {
  listAdCampaigns, getAdCampaign, createAdCampaign, updateAdCampaign,
  pauseAdCampaign, unpauseAdCampaign,
  listAdGroups, getAdGroup, createAdGroup, updateAdGroup, deleteAdGroup,
  listAds, getAd, createAd,
} from "../src/tools/ads.js";

const TEST_KEY = "test-key";
const client = new WhopClient({ apiKey: TEST_KEY, retryDelayMs: 1 });
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ─── Fixtures ─────────────────────────────────────────────────────────────

function paginatedFixture<T>(data: T[]) {
  return {
    data,
    pagination: { current_page: 1, total_count: data.length, total_page: 1, next_page: null },
  };
}

const companyFixture = (o = {}) => ({
  id: "biz_1", title: "AI Innovation", route: "ai-innovation",
  image_url: "https://example.com/logo.png", description: "Our community",
  created_at: 0, ...o,
});

const courseFixture = (o = {}) => ({
  id: "course_1", name: "Intro to AI", description: "Learn AI",
  product_id: "prod_1", created_at: 0, ...o,
});

const chapterFixture = (o = {}) => ({
  id: "ch_1", name: "Chapter 1", course_id: "course_1", order: 1, created_at: 0, ...o,
});

const lessonFixture = (o = {}) => ({
  id: "les_1", name: "Lesson 1", chapter_id: "ch_1", course_id: "course_1",
  content: "# Hello", order: 1, created_at: 0, ...o,
});

const experienceFixture = (o = {}) => ({
  id: "exp_1", name: "Community Chat", type: "chat",
  product_id: "prod_1", created_at: 0, ...o,
});

const invoiceFixture = (o = {}) => ({
  id: "inv_1", status: "pending", amount: 999, currency: "usd",
  user_id: "u_1", created_at: 0, ...o,
});

const reviewFixture = (o = {}) => ({
  id: "rev_1", user_id: "u_1", product_id: "prod_1",
  rating: 5, content: "Amazing!", created_at: 0, ...o,
});

const disputeFixture = (o = {}) => ({
  id: "disp_1", payment_id: "pay_1", status: "open",
  reason: "fraudulent", amount: 999, currency: "usd", created_at: 0, ...o,
});

const entryFixture = (o = {}) => ({
  id: "entry_1", user_id: "u_1", product_id: "prod_1", status: "pending", created_at: 0, ...o,
});

const transferFixture = (o = {}) => ({
  id: "txfr_1", amount: 500, currency: "usd",
  to_user_id: "u_2", status: "completed", created_at: 0, ...o,
});

const leadFixture = (o = {}) => ({
  id: "lead_1", company_id: "biz_1", email: "user@example.com",
  name: "Test User", source: "landing_page", created_at: 0, ...o,
});

const campaignFixture = (o = {}) => ({
  id: "camp_1", name: "Summer Campaign", company_id: "biz_1",
  status: "active", budget: 5000, created_at: 0, ...o,
});

const adGroupFixture = (o = {}) => ({
  id: "ag_1", campaign_id: "camp_1", name: "Group A",
  status: "active", created_at: 0, ...o,
});

const adFixture = (o = {}) => ({
  id: "ad_1", ad_group_id: "ag_1", name: "Ad 1",
  headline: "Try AI Innovation", body: "Join today",
  destination_url: "https://whop.com/ai-innovation", created_at: 0, ...o,
});

// ─── Companies ────────────────────────────────────────────────────────────

describe("Company tools", () => {
  it("getMyCompany calls /companies/me", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/companies/me`, () =>
        HttpResponse.json(companyFixture())
      )
    );
    const co = await getMyCompany(client, {});
    expect(co.id).toBe("biz_1");
    expect(co.title).toBe("AI Innovation");
  });

  it("listCompanies returns paginated results", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/companies`, () =>
        HttpResponse.json(paginatedFixture([companyFixture()]))
      )
    );
    const res = await listCompanies(client, { page: 1, per: 10 });
    expect((res as { data: unknown[] }).data).toHaveLength(1);
  });

  it("getCompany calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/companies/biz_1`, () =>
        HttpResponse.json(companyFixture())
      )
    );
    const co = await getCompany(client, { company_id: "biz_1" });
    expect(co.id).toBe("biz_1");
  });

  it("updateCompany sends only changed fields", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/companies/biz_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(companyFixture({ title: "AI Innovation 2.0" }));
      })
    );
    const co = await updateCompany(client, { company_id: "biz_1", title: "AI Innovation 2.0" });
    expect((body as { title: string }).title).toBe("AI Innovation 2.0");
    expect((body as Record<string, unknown>).company_id).toBeUndefined();
    expect(co.title).toBe("AI Innovation 2.0");
  });
});

// ─── Courses ──────────────────────────────────────────────────────────────

describe("Course tools", () => {
  it("listCourses filters by product_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/courses`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([courseFixture()]));
      })
    );
    await listCourses(client, { product_id: "prod_1" });
    expect(new URL(url).searchParams.get("product_id")).toBe("prod_1");
  });

  it("getCourse calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/courses/course_1`, () =>
        HttpResponse.json(courseFixture())
      )
    );
    const c = await getCourse(client, { course_id: "course_1" });
    expect(c.id).toBe("course_1");
  });

  it("createCourse sends correct body", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/courses`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(courseFixture());
      })
    );
    await createCourse(client, { name: "Intro to AI", product_id: "prod_1" });
    expect((body as { name: string }).name).toBe("Intro to AI");
    expect((body as { product_id: string }).product_id).toBe("prod_1");
  });

  it("updateCourse patches only specified fields", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/courses/course_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(courseFixture({ name: "Advanced AI" }));
      })
    );
    await updateCourse(client, { course_id: "course_1", name: "Advanced AI" });
    expect((body as { name: string }).name).toBe("Advanced AI");
    expect((body as Record<string, unknown>).course_id).toBeUndefined();
  });

  it("deleteCourse calls DELETE on correct path", async () => {
    let method = "";
    server.use(
      http.delete(`${WHOP_BASE_URL}/courses/course_1`, ({ request }) => {
        method = request.method;
        return HttpResponse.json({ success: true });
      })
    );
    await deleteCourse(client, { course_id: "course_1" });
    expect(method).toBe("DELETE");
  });

  // Chapters
  it("listCourseChapters filters by course_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/course_chapters`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([chapterFixture()]));
      })
    );
    await listCourseChapters(client, { course_id: "course_1" });
    expect(new URL(url).searchParams.get("course_id")).toBe("course_1");
  });

  it("createCourseChapter sends order field", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/course_chapters`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(chapterFixture());
      })
    );
    await createCourseChapter(client, { course_id: "course_1", name: "Chapter 1", order: 1 });
    expect((body as { order: number }).order).toBe(1);
  });

  it("getCourseChapter returns chapter", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/course_chapters/ch_1`, () =>
        HttpResponse.json(chapterFixture())
      )
    );
    const ch = await getCourseChapter(client, { chapter_id: "ch_1" });
    expect(ch.id).toBe("ch_1");
  });

  it("updateCourseChapter patches name only", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/course_chapters/ch_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(chapterFixture({ name: "Intro" }));
      })
    );
    await updateCourseChapter(client, { chapter_id: "ch_1", name: "Intro" });
    expect((body as { name: string }).name).toBe("Intro");
    expect((body as Record<string, unknown>).chapter_id).toBeUndefined();
  });

  it("deleteCourseChapter calls DELETE", async () => {
    server.use(
      http.delete(`${WHOP_BASE_URL}/course_chapters/ch_1`, () =>
        HttpResponse.json({ success: true })
      )
    );
    const res = await deleteCourseChapter(client, { chapter_id: "ch_1" });
    expect(res.success).toBe(true);
  });

  // Lessons
  it("createCourseLesson sends video_url", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/course_lessons`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(lessonFixture({ video_url: "https://vimeo.com/123" }));
      })
    );
    await createCourseLesson(client, {
      chapter_id: "ch_1",
      course_id: "course_1",
      name: "Lesson 1",
      video_url: "https://vimeo.com/123",
    });
    expect((body as { video_url: string }).video_url).toBe("https://vimeo.com/123");
  });

  it("listCourseLessons filters by chapter_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/course_lessons`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([lessonFixture()]));
      })
    );
    await listCourseLessons(client, { chapter_id: "ch_1" });
    expect(new URL(url).searchParams.get("chapter_id")).toBe("ch_1");
  });

  it("getCourseLesson returns lesson", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/course_lessons/les_1`, () =>
        HttpResponse.json(lessonFixture())
      )
    );
    const les = await getCourseLesson(client, { lesson_id: "les_1" });
    expect(les.id).toBe("les_1");
  });

  it("updateCourseLesson patches content", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/course_lessons/les_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(lessonFixture({ content: "# Updated" }));
      })
    );
    await updateCourseLesson(client, { lesson_id: "les_1", content: "# Updated" });
    expect((body as { content: string }).content).toBe("# Updated");
    expect((body as Record<string, unknown>).lesson_id).toBeUndefined();
  });

  it("deleteCourseLesson calls DELETE", async () => {
    server.use(
      http.delete(`${WHOP_BASE_URL}/course_lessons/les_1`, () =>
        HttpResponse.json({ success: true })
      )
    );
    const res = await deleteCourseLesson(client, { lesson_id: "les_1" });
    expect(res.success).toBe(true);
  });

  it("listCourseStudents filters by course_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/course_students`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([{ id: "u_1", username: "alice" }]));
      })
    );
    await listCourseStudents(client, { course_id: "course_1" });
    expect(new URL(url).searchParams.get("course_id")).toBe("course_1");
  });
});

// ─── Experiences ──────────────────────────────────────────────────────────

describe("Experience tools", () => {
  it("listExperiences filters by product_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/experiences`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([experienceFixture()]));
      })
    );
    await listExperiences(client, { product_id: "prod_1" });
    expect(new URL(url).searchParams.get("product_id")).toBe("prod_1");
  });

  it("getExperience calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/experiences/exp_1`, () =>
        HttpResponse.json(experienceFixture())
      )
    );
    const exp = await getExperience(client, { experience_id: "exp_1" });
    expect(exp.id).toBe("exp_1");
  });

  it("createExperience sends type and product_id", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/experiences`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(experienceFixture());
      })
    );
    await createExperience(client, {
      product_id: "prod_1",
      name: "Community Chat",
      type: "chat",
    });
    expect((body as { type: string }).type).toBe("chat");
    expect((body as { product_id: string }).product_id).toBe("prod_1");
  });

  it("updateExperience patches name", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/experiences/exp_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(experienceFixture({ name: "Main Chat" }));
      })
    );
    await updateExperience(client, { experience_id: "exp_1", name: "Main Chat" });
    expect((body as { name: string }).name).toBe("Main Chat");
    expect((body as Record<string, unknown>).experience_id).toBeUndefined();
  });

  it("deleteExperience calls DELETE", async () => {
    server.use(
      http.delete(`${WHOP_BASE_URL}/experiences/exp_1`, () =>
        HttpResponse.json({ success: true })
      )
    );
    const res = await deleteExperience(client, { experience_id: "exp_1" });
    expect(res.success).toBe(true);
  });
});

// ─── Invoices ─────────────────────────────────────────────────────────────

describe("Invoice tools", () => {
  it("listInvoices filters by status", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/invoices`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([invoiceFixture()]));
      })
    );
    await listInvoices(client, { status: "pending" });
    expect(new URL(url).searchParams.get("status")).toBe("pending");
  });

  it("listInvoices filters by membership_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/invoices`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([invoiceFixture()]));
      })
    );
    await listInvoices(client, { membership_id: "mem_1" });
    expect(new URL(url).searchParams.get("membership_id")).toBe("mem_1");
  });

  it("getInvoice calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/invoices/inv_1`, () =>
        HttpResponse.json(invoiceFixture())
      )
    );
    const inv = await getInvoice(client, { invoice_id: "inv_1" });
    expect(inv.id).toBe("inv_1");
  });

  it("payInvoice posts to /pay", async () => {
    let url = "";
    server.use(
      http.post(`${WHOP_BASE_URL}/invoices/inv_1/pay`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(invoiceFixture({ status: "paid" }));
      })
    );
    const inv = await payInvoice(client, { invoice_id: "inv_1" });
    expect(url).toContain("/invoices/inv_1/pay");
    expect(inv.status).toBe("paid");
  });

  it("voidInvoice posts to /void", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/invoices/inv_1/void`, () =>
        HttpResponse.json(invoiceFixture({ status: "voided" }))
      )
    );
    const inv = await voidInvoice(client, { invoice_id: "inv_1" });
    expect(inv.status).toBe("voided");
  });
});

// ─── Reviews ──────────────────────────────────────────────────────────────

describe("Review tools", () => {
  it("listReviews filters by product_id and rating", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/reviews`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([reviewFixture()]));
      })
    );
    await listReviews(client, { product_id: "prod_1", rating: 5 });
    const params = new URL(url).searchParams;
    expect(params.get("product_id")).toBe("prod_1");
    expect(params.get("rating")).toBe("5");
  });

  it("getReview calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/reviews/rev_1`, () =>
        HttpResponse.json(reviewFixture())
      )
    );
    const rev = await getReview(client, { review_id: "rev_1" });
    expect(rev.id).toBe("rev_1");
  });

  it("createReview sends rating and content", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/reviews`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(reviewFixture());
      })
    );
    await createReview(client, { product_id: "prod_1", rating: 5, content: "Amazing!" });
    expect((body as { rating: number }).rating).toBe(5);
    expect((body as { content: string }).content).toBe("Amazing!");
  });

  it("updateReview patches only rating", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/reviews/rev_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(reviewFixture({ rating: 4 }));
      })
    );
    await updateReview(client, { review_id: "rev_1", rating: 4 });
    expect((body as { rating: number }).rating).toBe(4);
    expect((body as Record<string, unknown>).review_id).toBeUndefined();
  });

  it("deleteReview calls DELETE on correct path", async () => {
    let url = "";
    server.use(
      http.delete(`${WHOP_BASE_URL}/reviews/rev_1`, ({ request }) => {
        url = request.url;
        return HttpResponse.json({ success: true });
      })
    );
    await deleteReview(client, { review_id: "rev_1" });
    expect(url).toContain("/reviews/rev_1");
  });
});

// ─── Disputes ─────────────────────────────────────────────────────────────

describe("Dispute tools", () => {
  it("listDisputes filters by payment_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/disputes`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([disputeFixture()]));
      })
    );
    await listDisputes(client, { payment_id: "pay_1" });
    expect(new URL(url).searchParams.get("payment_id")).toBe("pay_1");
  });

  it("getDispute calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/disputes/disp_1`, () =>
        HttpResponse.json(disputeFixture())
      )
    );
    const disp = await getDispute(client, { dispute_id: "disp_1" });
    expect(disp.id).toBe("disp_1");
  });

  it("listDisputeAlerts calls /dispute_alerts", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/dispute_alerts`, () =>
        HttpResponse.json(paginatedFixture([
          { id: "da_1", payment_id: "pay_1", alert_type: "fraud", status: "open", amount: 999, currency: "usd", created_at: 0 }
        ]))
      )
    );
    const res = await listDisputeAlerts(client, {});
    expect((res as { data: unknown[] }).data).toHaveLength(1);
  });

  it("getDisputeAlert calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/dispute_alerts/da_1`, () =>
        HttpResponse.json({ id: "da_1", payment_id: "pay_1", alert_type: "fraud", status: "open", amount: 999, currency: "usd", created_at: 0 })
      )
    );
    const alert = await getDisputeAlert(client, { alert_id: "da_1" });
    expect(alert.id).toBe("da_1");
  });
});

// ─── Entries ──────────────────────────────────────────────────────────────

describe("Entry (waitlist) tools", () => {
  it("listEntries filters by status", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/entries`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([entryFixture()]));
      })
    );
    await listEntries(client, { status: "pending" });
    expect(new URL(url).searchParams.get("status")).toBe("pending");
  });

  it("listEntries filters by product_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/entries`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([entryFixture()]));
      })
    );
    await listEntries(client, { product_id: "prod_1" });
    expect(new URL(url).searchParams.get("product_id")).toBe("prod_1");
  });

  it("getEntry calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/entries/entry_1`, () =>
        HttpResponse.json(entryFixture())
      )
    );
    const entry = await getEntry(client, { entry_id: "entry_1" });
    expect(entry.id).toBe("entry_1");
  });

  it("approveEntry posts to /approve", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/entries/entry_1/approve`, () =>
        HttpResponse.json(entryFixture({ status: "approved" }))
      )
    );
    const entry = await approveEntry(client, { entry_id: "entry_1" });
    expect(entry.status).toBe("approved");
  });

  it("denyEntry posts to /deny", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/entries/entry_1/deny`, () =>
        HttpResponse.json(entryFixture({ status: "denied" }))
      )
    );
    const entry = await denyEntry(client, { entry_id: "entry_1" });
    expect(entry.status).toBe("denied");
  });
});

// ─── Transfers ────────────────────────────────────────────────────────────

describe("Transfer tools", () => {
  it("listTransfers filters by user_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/transfers`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([transferFixture()]));
      })
    );
    await listTransfers(client, { user_id: "u_1" });
    expect(new URL(url).searchParams.get("user_id")).toBe("u_1");
  });

  it("getTransfer calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/transfers/txfr_1`, () =>
        HttpResponse.json(transferFixture())
      )
    );
    const txfr = await getTransfer(client, { transfer_id: "txfr_1" });
    expect(txfr.id).toBe("txfr_1");
  });

  it("createTransfer sends amount and to_user_id", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/transfers`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(transferFixture());
      })
    );
    await createTransfer(client, { to_user_id: "u_2", amount: 500 });
    expect((body as { to_user_id: string }).to_user_id).toBe("u_2");
    expect((body as { amount: number }).amount).toBe(500);
  });

  it("createTransfer defaults currency to usd via schema parse", async () => {
    // Zod applies the default during schema.parse() — simulate the MCP server flow
    const parsed = CreateTransferSchema.parse({ to_user_id: "u_2", amount: 1000 });
    expect(parsed.currency).toBe("usd");
  });
});

// ─── Leads ────────────────────────────────────────────────────────────────

describe("Lead tools", () => {
  it("listLeads filters by product_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/leads`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([leadFixture()]));
      })
    );
    await listLeads(client, { product_id: "prod_1" });
    expect(new URL(url).searchParams.get("product_id")).toBe("prod_1");
  });

  it("createLead sends email and source", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/leads`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(leadFixture());
      })
    );
    await createLead(client, {
      company_id: "biz_1",
      email: "user@example.com",
      source: "landing_page",
    });
    expect((body as { email: string }).email).toBe("user@example.com");
    expect((body as { source: string }).source).toBe("landing_page");
    expect((body as { company_id: string }).company_id).toBe("biz_1");
  });
});

// ─── Ads ──────────────────────────────────────────────────────────────────

describe("Ad Campaign tools", () => {
  it("listAdCampaigns filters by company_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/ad_campaigns`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([campaignFixture()]));
      })
    );
    await listAdCampaigns(client, { company_id: "biz_1" });
    expect(new URL(url).searchParams.get("company_id")).toBe("biz_1");
  });

  it("getAdCampaign calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/ad_campaigns/camp_1`, () =>
        HttpResponse.json(campaignFixture())
      )
    );
    const camp = await getAdCampaign(client, { campaign_id: "camp_1" });
    expect(camp.id).toBe("camp_1");
  });

  it("createAdCampaign sends name and company_id", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/ad_campaigns`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(campaignFixture());
      })
    );
    await createAdCampaign(client, { name: "Summer Campaign", company_id: "biz_1", budget: 5000 });
    expect((body as { name: string }).name).toBe("Summer Campaign");
    expect((body as { company_id: string }).company_id).toBe("biz_1");
    expect((body as { budget: number }).budget).toBe(5000);
  });

  it("updateAdCampaign patches without campaign_id in body", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/ad_campaigns/camp_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(campaignFixture({ budget: 10000 }));
      })
    );
    await updateAdCampaign(client, { campaign_id: "camp_1", budget: 10000 });
    expect((body as { budget: number }).budget).toBe(10000);
    expect((body as Record<string, unknown>).campaign_id).toBeUndefined();
  });

  it("pauseAdCampaign posts to /pause", async () => {
    let url = "";
    server.use(
      http.post(`${WHOP_BASE_URL}/ad_campaigns/camp_1/pause`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(campaignFixture({ status: "paused" }));
      })
    );
    await pauseAdCampaign(client, { campaign_id: "camp_1" });
    expect(url).toContain("/ad_campaigns/camp_1/pause");
  });

  it("unpauseAdCampaign posts to /unpause", async () => {
    server.use(
      http.post(`${WHOP_BASE_URL}/ad_campaigns/camp_1/unpause`, () =>
        HttpResponse.json(campaignFixture({ status: "active" }))
      )
    );
    const camp = await unpauseAdCampaign(client, { campaign_id: "camp_1" });
    expect(camp.status).toBe("active");
  });
});

describe("Ad Group tools", () => {
  it("listAdGroups filters by campaign_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/ad_groups`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([adGroupFixture()]));
      })
    );
    await listAdGroups(client, { campaign_id: "camp_1" });
    expect(new URL(url).searchParams.get("campaign_id")).toBe("camp_1");
  });

  it("createAdGroup sends campaign_id and targeting", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/ad_groups`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adGroupFixture());
      })
    );
    await createAdGroup(client, {
      campaign_id: "camp_1",
      name: "Group A",
      targeting: { age_min: 18, interests: ["AI"] },
    });
    expect((body as { campaign_id: string }).campaign_id).toBe("camp_1");
    expect((body as { targeting: { age_min: number } }).targeting.age_min).toBe(18);
  });

  it("getAdGroup calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/ad_groups/ag_1`, () =>
        HttpResponse.json(adGroupFixture())
      )
    );
    const ag = await getAdGroup(client, { ad_group_id: "ag_1" });
    expect(ag.id).toBe("ag_1");
  });

  it("updateAdGroup patches without ad_group_id in body", async () => {
    let body: unknown;
    server.use(
      http.patch(`${WHOP_BASE_URL}/ad_groups/ag_1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adGroupFixture({ name: "Group B" }));
      })
    );
    await updateAdGroup(client, { ad_group_id: "ag_1", name: "Group B" });
    expect((body as { name: string }).name).toBe("Group B");
    expect((body as Record<string, unknown>).ad_group_id).toBeUndefined();
  });

  it("deleteAdGroup calls DELETE", async () => {
    server.use(
      http.delete(`${WHOP_BASE_URL}/ad_groups/ag_1`, () =>
        HttpResponse.json({ success: true })
      )
    );
    const res = await deleteAdGroup(client, { ad_group_id: "ag_1" });
    expect(res.success).toBe(true);
  });
});

describe("Ad tools", () => {
  it("listAds filters by ad_group_id", async () => {
    let url = "";
    server.use(
      http.get(`${WHOP_BASE_URL}/ads`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(paginatedFixture([adFixture()]));
      })
    );
    await listAds(client, { ad_group_id: "ag_1" });
    expect(new URL(url).searchParams.get("ad_group_id")).toBe("ag_1");
  });

  it("getAd calls correct path", async () => {
    server.use(
      http.get(`${WHOP_BASE_URL}/ads/ad_1`, () =>
        HttpResponse.json(adFixture())
      )
    );
    const ad = await getAd(client, { ad_id: "ad_1" });
    expect(ad.id).toBe("ad_1");
  });

  it("createAd sends headline and destination_url", async () => {
    let body: unknown;
    server.use(
      http.post(`${WHOP_BASE_URL}/ads`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adFixture());
      })
    );
    await createAd(client, {
      ad_group_id: "ag_1",
      name: "Ad 1",
      headline: "Try AI Innovation",
      destination_url: "https://whop.com/ai-innovation",
    });
    expect((body as { headline: string }).headline).toBe("Try AI Innovation");
    expect((body as { destination_url: string }).destination_url).toBe("https://whop.com/ai-innovation");
  });
});
