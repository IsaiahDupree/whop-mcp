# Whop MCP Server — Complete API Reference

**Base URL:** `https://api.whop.com/api/v2`
**Auth:** `Authorization: Bearer <WHOP_API_KEY>`
**MCP Tools:** 110 total
**Docs:** https://docs.whop.com/
**Developer Portal:** https://app.whop.com/settings/developer

---

## Quick Start

### Get Your API Key

```bash
# Option 1: AppleScript (opens Whop dev portal + extracts key)
osascript scripts/get-api-key.applescript

# Option 2: Open all docs in Safari
osascript scripts/open-whop-docs.applescript

# Option 3: Manual — go to app.whop.com/settings/developer → Create API Key
```

### Configure

```bash
# Set env var
export WHOP_API_KEY=apik_your_key_here

# Or add to .env
echo "WHOP_API_KEY=apik_your_key_here" >> .env
```

### Build + Run

```bash
npm install && npm run build
node dist/index.js   # starts MCP stdio server
```

---

## What is a "Whop Community"?

On Whop, a **community** is a **Product** under your **Company**. The architecture is:

```
Company (your brand/seller account)
  └── Product (your community/offer)
        ├── Plans (free, $9/mo, $99 one-time, etc.)
        ├── Experiences (chat, forum, course, video, link)
        ├── Chat Channels (real-time messaging)
        ├── Forums (threaded discussions)
        ├── Courses (structured curriculum)
        └── Members (via Memberships)
```

### Create a Community Step-by-Step

```
1. whop_get_my_company         → get your company_id
2. whop_create_product         → create the community (name, description)
3. whop_create_plan            → add pricing tiers
4. whop_create_experience      → add chat/forum/course experiences
5. whop_update_product         → set visibility to "visible" to launch
6. whop_send_notification      → notify existing members
```

---

## Tool Reference

### Companies (4 tools)

| Tool | Description |
|------|-------------|
| `whop_get_my_company` | Get your company (API key owner). Returns company_id. |
| `whop_list_companies` | List all accessible companies. |
| `whop_get_company` | Get a company by ID. |
| `whop_update_company` | Update company title, description, or image. |

**Fields:** `id`, `title`, `route`, `image_url`, `description`, `created_at`

---

### Memberships (8 tools)

| Tool | Description |
|------|-------------|
| `whop_list_memberships` | List with filters: status, product_id, plan_id, user_id |
| `whop_get_membership` | Get by ID |
| `whop_update_membership` | Update metadata |
| `whop_cancel_membership` | Cancel immediately |
| `whop_uncancel_membership` | Reverse a cancellation |
| `whop_pause_membership` | Pause billing + access |
| `whop_resume_membership` | Resume paused membership |
| `whop_add_free_days` | Add 1-365 free days |

**Statuses:** `trialing`, `active`, `past_due`, `completed`, `canceled`, `expired`, `unresolved`, `drafted`, `canceling`

---

### Products (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_products` | List with visibility filter |
| `whop_get_product` | Get by ID or slug |
| `whop_create_product` | Create (starts hidden) |
| `whop_update_product` | Update name, description, headline, visibility |
| `whop_delete_product` | Delete permanently |

**Visibility:** `visible`, `hidden`, `archived`
**Types:** `digital`, `physical`, `service`, `experience`, `nft`

---

### Plans (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_plans` | List by product, visibility, plan_type |
| `whop_get_plan` | Get by ID |
| `whop_create_plan` | Create pricing tier |
| `whop_update_plan` | Update price, visibility, stock |
| `whop_delete_plan` | Delete plan |

**Types:** `one_time`, `renewal`, `trial`
**Billing periods:** `daily`, `weekly`, `monthly`, `quarterly`, `yearly`
**Price:** in cents (e.g. 999 = $9.99)

---

### Payments (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_payments` | Filter by membership, user, status |
| `whop_get_payment` | Get by ID |
| `whop_refund_payment` | Full or partial refund |
| `whop_retry_payment` | Retry failed payment |
| `whop_void_payment` | Void uncaptured payment |

**Statuses:** `pending`, `succeeded`, `failed`, `refunded`, `partially_refunded`, `voided`
**Refund reasons:** `duplicate`, `fraudulent`, `requested_by_customer`, `other`

---

### Invoices (4 tools)

| Tool | Description |
|------|-------------|
| `whop_list_invoices` | Filter by membership, user, status |
| `whop_get_invoice` | Get by ID |
| `whop_pay_invoice` | Pay a pending invoice |
| `whop_void_invoice` | Void an invoice |

**Statuses:** `pending`, `paid`, `past_due`, `voided`, `draft`

---

### Users (3 tools)

| Tool | Description |
|------|-------------|
| `whop_list_users` | List paginated users |
| `whop_get_user` | Get by ID or username |
| `whop_check_user_access` | Check access → `no_access`, `admin`, `customer` |

---

### Messaging (8 tools)

| Tool | Description |
|------|-------------|
| `whop_list_messages` | List messages in a channel |
| `whop_send_message` | Send to channel (Markdown) |
| `whop_update_message` | Edit message |
| `whop_delete_message` | Delete message |
| `whop_list_chat_channels` | List channels by product |
| `whop_get_chat_channel` | Get channel by ID |
| `whop_send_dm` | DM a user (auto-creates channel) |
| `whop_send_notification` | Push notification to company/experience/users |

---

### Courses (17 tools)

| Tool | Description |
|------|-------------|
| `whop_list_courses` | List courses by product |
| `whop_get_course` | Get course by ID |
| `whop_create_course` | Create course for product |
| `whop_update_course` | Update name/description/image |
| `whop_delete_course` | Delete course |
| `whop_list_course_chapters` | List chapters in a course |
| `whop_get_course_chapter` | Get chapter by ID |
| `whop_create_course_chapter` | Create chapter (with order) |
| `whop_update_course_chapter` | Update chapter name/order |
| `whop_delete_course_chapter` | Delete chapter |
| `whop_list_course_lessons` | List lessons by course/chapter |
| `whop_get_course_lesson` | Get lesson by ID |
| `whop_create_course_lesson` | Create lesson (Markdown content + video URL) |
| `whop_update_course_lesson` | Update lesson |
| `whop_delete_course_lesson` | Delete lesson |
| `whop_list_course_students` | List enrolled students |

---

### Experiences (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_experiences` | List experiences by product |
| `whop_get_experience` | Get by ID |
| `whop_create_experience` | Create (type: chat, course, forum, video, link) |
| `whop_update_experience` | Update name/config |
| `whop_delete_experience` | Delete experience |

**Experience types:** `chat`, `course`, `forum`, `video`, `link`, `file`, `custom`

---

### Forums (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_forums` | List by product |
| `whop_list_forum_posts` | List by forum |
| `whop_get_forum_post` | Get post by ID |
| `whop_create_forum_post` | Create post (Markdown) |
| `whop_update_forum_post` | Update title/content |

---

### Webhooks (5 tools + 27 events)

| Tool | Description |
|------|-------------|
| `whop_list_webhooks` | List all webhooks |
| `whop_get_webhook` | Get by ID |
| `whop_create_webhook` | Create with event subscriptions |
| `whop_update_webhook` | Update URL/events/active |
| `whop_delete_webhook` | Delete webhook |

**Events (27):** membership.activated, membership.deactivated, payment.succeeded, payment.failed, invoice.paid, invoice.past_due, refund.created, dispute.created, entry.approved, entry.denied, verification.succeeded, courselessoninteraction.completed, + more

---

### Promo Codes (4 tools)

| Tool | Description |
|------|-------------|
| `whop_list_promo_codes` | List all codes |
| `whop_get_promo_code` | Get by ID |
| `whop_create_promo_code` | Create flat (cents) or percent discount |
| `whop_delete_promo_code` | Delete code |

---

### Reviews (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_reviews` | Filter by product, user, rating |
| `whop_get_review` | Get by ID |
| `whop_create_review` | Create 1-5 star review |
| `whop_update_review` | Update rating/content |
| `whop_delete_review` | Delete review |

---

### Affiliates (5 tools)

| Tool | Description |
|------|-------------|
| `whop_list_affiliates` | Filter by status (active/archived) |
| `whop_get_affiliate` | Get by ID |
| `whop_create_affiliate` | Assign user as affiliate with commission % |
| `whop_archive_affiliate` | Deactivate |
| `whop_unarchive_affiliate` | Restore |

---

### Disputes (4 tools)

| Tool | Description |
|------|-------------|
| `whop_list_disputes` | Filter by payment, status |
| `whop_get_dispute` | Get by ID |
| `whop_list_dispute_alerts` | List early fraud warnings |
| `whop_get_dispute_alert` | Get alert by ID |

---

### Entries / Waitlist (4 tools)

| Tool | Description |
|------|-------------|
| `whop_list_entries` | Filter by product, plan, status |
| `whop_get_entry` | Get by ID |
| `whop_approve_entry` | Approve → grants access |
| `whop_deny_entry` | Deny entry |

---

### Transfers (3 tools)

| Tool | Description |
|------|-------------|
| `whop_list_transfers` | List transfers |
| `whop_get_transfer` | Get by ID |
| `whop_create_transfer` | Transfer funds to user (cents) |

---

### Leads (2 tools)

| Tool | Description |
|------|-------------|
| `whop_list_leads` | List leads by product |
| `whop_create_lead` | Record a new lead (email, name, source, metadata) |

---

### Ads (13 tools)

| Tool | Description |
|------|-------------|
| `whop_list_ad_campaigns` | List campaigns by company |
| `whop_get_ad_campaign` | Get campaign by ID |
| `whop_create_ad_campaign` | Create campaign (name, budget, objective) |
| `whop_update_ad_campaign` | Update name/budget |
| `whop_pause_ad_campaign` | Pause campaign |
| `whop_unpause_ad_campaign` | Resume campaign |
| `whop_list_ad_groups` | List groups by campaign |
| `whop_get_ad_group` | Get group by ID |
| `whop_create_ad_group` | Create group with targeting |
| `whop_update_ad_group` | Update name/targeting |
| `whop_delete_ad_group` | Delete group |
| `whop_list_ads` | List ads by group/campaign |
| `whop_get_ad` | Get ad by ID |
| `whop_create_ad` | Create ad (headline, body, image, URL) |

---

### Stats (4 tools)

| Tool | Description |
|------|-------------|
| `whop_describe_stats` | List all available metrics |
| `whop_get_metric_stats` | Time-series for a metric (day/week/month) |
| `whop_get_raw_stats` | Raw data points |
| `whop_query_sql_stats` | SELECT SQL against stats data |

---

## Capabilities vs Limitations

### What You CAN Do

| Capability | Tools |
|-----------|-------|
| Full community lifecycle | create product → plans → experiences → launch |
| Member management | list, cancel, pause, add free days, check access |
| Revenue tracking | payments, invoices, refunds, disputes |
| Content platform | courses (chapters+lessons), forums, chat |
| Automated messaging | DMs, channel messages, push notifications |
| Affiliate program | create, manage, commission overrides |
| Advertising | campaigns, ad groups, ads, pause/unpause |
| Waitlist management | entries: approve/deny |
| Lead capture | record + list leads |
| Analytics | SQL queries, time-series metrics |
| Promotions | promo codes (flat/percent, usage limits, expiry) |
| Transfers | fund transfers between users |

### Limitations

| Limitation | Notes |
|-----------|-------|
| **API Version** | Currently targeting v2; official docs reference v1. Some endpoints may need path adjustment. |
| **Community creation** | You cannot create a new Company via API (must be done via app.whop.com). You CAN create Products (communities) under your existing company. |
| **File uploads** | File records via `/files` endpoint, but actual upload uses a presigned URL workflow not yet wired. |
| **OAuth/user tokens** | This MCP only supports Company API Keys. OAuth 2.1 user-token flows not supported. |
| **Checkout** | Checkout configuration endpoints not exposed. |
| **Payout/withdrawal** | Payout accounts and withdrawal management endpoints not yet added. |
| **Setup intents** | Payment method setup intent flows not exposed. |
| **AI Chats** | Whop's AI chat feature (`/ai-chats`) not yet added. |
| **App management** | App registration/build endpoints not added. |
| **Rate limits** | Whop enforces rate limits; the client auto-retries with backoff on 429. |
| **Webhook signatures** | Server receives webhooks but signature verification is your responsibility. |

---

## Common Workflows

### Launch a Community

```
whop_get_my_company          → save company_id
whop_create_product          → name="My Community", description="..."
whop_create_plan             → plan_type="renewal", billing_period="monthly", price=999
whop_create_experience       → type="chat", product_id=...
whop_create_experience       → type="forum", product_id=...
whop_update_product          → visibility="visible"
```

### Add a Course

```
whop_create_course           → name="Beginner's Guide", product_id=...
whop_create_course_chapter   → name="Getting Started", course_id=..., order=1
whop_create_course_lesson    → name="Intro Video", chapter_id=..., video_url=...
whop_create_course_lesson    → name="Week 1 Homework", chapter_id=..., content="..."
```

### Manage a Waitlist

```
whop_list_entries            → status="pending"
whop_approve_entry           → entry_id=...   (grants access)
whop_deny_entry              → entry_id=...
```

### Run a Promo

```
whop_create_promo_code       → code="LAUNCH50", discount_type="percent", discount_amount=50, usage_limit=100
whop_list_promo_codes        → verify it exists
```

### Monitor Revenue

```
whop_get_metric_stats        → metric="mrr", start_date="2026-01-01", end_date="2026-03-26", period="month"
whop_list_payments           → status="succeeded"
whop_list_disputes           → see any chargebacks
```

---

## Error Codes

| Code | Meaning | Fix |
|------|---------|-----|
| 401 | Invalid API key | Check WHOP_API_KEY env var |
| 403 | Missing permission | Regenerate key with correct scopes |
| 404 | Resource not found | Check IDs |
| 422 | Validation error | Check required fields |
| 429 | Rate limited | Auto-retried with backoff |
| 500+ | Server error | Auto-retried 3× |

---

## Scripts

| Script | Usage |
|--------|-------|
| `scripts/get-api-key.applescript` | Open developer portal, auto-extract API key |
| `scripts/open-whop-docs.applescript` | Open all Whop docs in Safari tabs |

```bash
osascript scripts/get-api-key.applescript
osascript scripts/open-whop-docs.applescript
```

---

## Full Tool Count: 110

| Category | Count |
|----------|-------|
| Memberships | 8 |
| Products | 5 |
| Plans | 5 |
| Payments | 5 |
| Invoices | 4 |
| Users | 3 |
| Messaging | 8 |
| Courses | 17 |
| Experiences | 5 |
| Forums | 5 |
| Webhooks | 5 |
| Promo Codes | 4 |
| Reviews | 5 |
| Affiliates | 5 |
| Disputes | 4 |
| Entries/Waitlist | 4 |
| Transfers | 3 |
| Leads | 2 |
| Ads | 13 |
| Companies | 4 |
| Stats | 4 |
| **Total** | **110** |
