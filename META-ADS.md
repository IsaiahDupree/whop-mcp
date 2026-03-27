# Meta Ads Enhanced — MCP Reference

**Account:** `act_2005521593177778` (Isaiah Dupree — main account, always use this)
**DO NOT USE:** Dupree Ops LLC account
**MCP to use:** `mcp__meta-ads-enhanced__*` only — `mcp__meta-ads-mcp__*` is broken (appsecret_proof error)

---

## Tools

### `get_account_overview`
One-call snapshot: balance, active campaigns, 7-day spend.

```
account_id: act_2005521593177778 (default)
```

Returns: balance_usd, total_spent_usd, status, active_campaigns[], last_7d_insights[]

**Use when:** Starting any session. Check balance before creating campaigns.

---

### `get_insights_compact`
Performance data at any level (account / campaign / adset / ad).

```
object_id: account ID, campaign ID, adset ID, or ad ID  (required)
time_range: last_7d | last_30d | last_90d | this_month | maximum  (default: last_30d)
level: campaign | adset | ad | account  (default: campaign)
breakdown: age | gender | publisher_platform | device_platform  (optional)
limit: max rows  (default: 25)
```

Returns: impressions, clicks, spend, cpc, cpm, ctr, reach, frequency, actions[], cost_per_action_type[]

**Key metrics to watch:**
- `ctr` > 2% = good hook
- `cpc` < $0.50 for awareness, < $3 for conversion
- `onsite_conversion.post_save` = strongest intent signal
- `video_view` cost < $0.05 = efficient reach

**Use when:** Checking what's working before scaling or creating new campaigns.

---

### `create_full_campaign`
Create a complete campaign + adset + ad in one call. Handles all Meta edge cases automatically.

```
name: campaign name  (required)
objective: OUTCOME_TRAFFIC | OUTCOME_LEADS | OUTCOME_ENGAGEMENT | OUTCOME_SALES | OUTCOME_AWARENESS  (required)
daily_budget_usd: dollars per day e.g. 7.0  (required)
creative_id: existing creative ID  (required)
targeting: targeting object  (required)
account_id: act_2005521593177778  (default)
optimization_goal: LINK_CLICKS | LEAD_GENERATION | PURCHASE | VIDEO_VIEWS  (default: LINK_CLICKS)
start_time: ISO 8601 (optional, defaults to immediate)
```

**Targeting template — cold audience:**
```json
{
  "age_min": 25,
  "age_max": 45,
  "geo_locations": {"countries": ["US", "CA", "GB", "AU"]},
  "targeting_automation": {"advantage_audience": 1}
}
```

**Targeting template — warm retarget (video viewers):**
```json
{
  "custom_audiences": [{"id": "{custom_audience_id}"}],
  "geo_locations": {"countries": ["US"]},
  "targeting_automation": {"advantage_audience": 0}
}
```

**Targeting template — lookalike from clickers:**
```json
{
  "lookalike_audiences": [{"id": "{lookalike_id}"}],
  "age_min": 25,
  "age_max": 50,
  "geo_locations": {"countries": ["US", "CA", "GB", "AU"]}
}
```

**ALWAYS validate creative first with `validate_creative` before calling this.**
Returns: campaign_id, adset_id, ad_id, activation_command

---

### `validate_creative`
Pre-flight check before activating any ad. Checks: placeholder links, empty copy, missing image, account balance.

```
creative_id: creative ID  (required)
```

Returns: PASS or FAIL with specific fix instructions.

**Use when:** Before every `create_full_campaign` or `safe_activate` call.

---

### `safe_activate`
Validate creative + check balance, then activate in correct order (campaign → adset → ad). Refuses if creative is broken or balance too low.

```
campaign_id: (required)
adset_id: (required)
ad_id: (required)
account_id: act_2005521593177778 (default)
min_balance_usd: 20 (default)
```

**Use when:** Activating campaigns that were created paused (from `create_full_campaign` or `duplicate_campaign_structure`).

---

### `duplicate_campaign_structure`
Clone a winning campaign to test new targeting or budget. Creates the duplicate PAUSED.

```
source_campaign_id: (required)
new_name: (required)
new_daily_budget_usd: (required)
new_targeting: override targeting dict (optional — copies source if omitted)
account_id: act_2005521593177778 (default)
```

**Use when:** A campaign hits CTR > 3% or CPC < $0.40 and you want to test a new audience against the same creative.

---

### `pause_campaign`
Pause a campaign with an optional reason logged.

```
campaign_id: (required)
reason: string (optional)
```

---

## Campaign Launch Checklist

Before creating any new campaign:

1. `get_account_overview` — confirm balance > $50
2. Upload creative to Meta ad account (image/video via Ads Manager or API)
3. Get `creative_id` from the upload
4. `validate_creative` — must PASS before proceeding
5. `create_full_campaign` — creates paused
6. Review in Meta Ads Manager to confirm setup
7. `safe_activate` — launches with balance check

---

## Draft Campaigns in Supabase (activate when Whop products are live)

All registered in `dp_ad_campaigns` table. Query with:
```sql
SELECT campaign_name, objective, daily_budget_cents/100.0 as budget_usd, funnel_stage, notes
FROM dp_ad_campaigns WHERE status = 'draft' ORDER BY daily_budget_cents DESC;
```

| Campaign | Objective | Budget/day | Stage |
|----------|-----------|------------|-------|
| SALES — AI Agency Launchpad $497 | SALES | $20 | conversion |
| LEADS — AI Automation Build-Out $4997 | LEADS | $20 | conversion |
| SALES — AI Web App Bootcamp $197 | SALES | $15 | conversion |
| SALES — AI Content Machine $247 | SALES | $15 | conversion |
| SALES — Solopreneur AI OS $297 | SALES | $10 | conversion |
| TRAFFIC — ChatGPT Masterclass $37 | TRAFFIC | $7 | consideration |
| TRAFFIC — AI Workflow Templates $27 | TRAFFIC | $7 | consideration |
| LEADS — 50 AI Tools Cheatsheet | LEADS | $5 | awareness |
| LEADS — Prompt Starter Pack | LEADS | $5 | awareness |

**Total daily budget when all live: $104/day**

---

## Active Winners to Scale

| Campaign | CTR | CPC | Saves | Action |
|----------|-----|-----|-------|--------|
| "Where apps code themselves" | 3.29% | $0.38 | 299 | Redirect to Bootcamp product page. Duplicate with lookalike from savers. |
| "friendship fade is real" | 8.53% | $0.10 | 12 | High CTR, low intent. Keep for awareness/follows. |

---

## Organic → Paid Escalation Rule

1. Post organically first
2. If a post gets **50+ saves** → boost it as TRAFFIC campaign at $7/day
3. If boosted post hits **CTR > 3%** → `duplicate_campaign_structure` with SALES objective pointing to Whop product
4. If SALES campaign hits **ROAS > 2x** → scale budget 2x weekly until CPA degrades

---

## Product URLs (update when Whop products are created)

| Product | Whop ID | URL |
|---------|---------|-----|
| AI Innovation (Bootcamp hub) | prod_hHi2Z1WqC8JVD | https://whop.com/ai-innovation/ |
| The Light Repurpose System | prod_GxsWnNDGeTgVC | TBD |
| All new products | pending | pending — blocked by app.whop.com DNS outage |

Update `dp_products.whop_product_id` and `dp_ad_campaigns.destination_url` once products are created.
