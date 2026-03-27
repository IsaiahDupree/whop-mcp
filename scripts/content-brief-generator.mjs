#!/usr/bin/env node
/**
 * Content Brief Generator
 * Queries Supabase dp_products + dp_audience_personas + dp_content_funnels
 * Outputs production-ready content briefs and saves to dp_content_machine_jobs
 *
 * Usage:
 *   node scripts/content-brief-generator.mjs
 *   node scripts/content-brief-generator.mjs --product ai-web-app-bootcamp --count 3
 *   node scripts/content-brief-generator.mjs --funnel awareness --platform tiktok --count 5
 *   node scripts/content-brief-generator.mjs --type ad_video_ugc --tier mid
 *   node scripts/content-brief-generator.mjs --persona intermediate --funnel conversion
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ivhfuhxorppptyuofbgq.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_KEY) {
  console.error("❌ Set SUPABASE_SERVICE_KEY or SUPABASE_ANON_KEY");
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SUPABASE_KEY);

// ─── Arg Parsing ────────────────────────────────────────────────────────────

const args = Object.fromEntries(
  process.argv.slice(2)
    .filter(a => a.startsWith("--"))
    .map(a => {
      const eq = a.indexOf("=");
      if (eq === -1) return [a.slice(2), true];
      return [a.slice(2, eq), a.slice(eq + 1)];
    })
);

const PRODUCT_SLUG = args.product || null;
const PERSONA_LEVEL = args.persona || null;
const FUNNEL_STAGE = args.funnel || null;
const JOB_TYPE = args.type || null;
const PLATFORM = args.platform || null;
const TIER = args.tier || null;
const COUNT = parseInt(String(args.count || "5"), 10);
const KNOWLEDGE = args.knowledge || null;
const DRY_RUN = args["dry-run"] === true || args["dry-run"] === "true";

// ─── Knowledge Tier Discipline ───────────────────────────────────────────────

const KNOWLEDGE_RULES = {
  what:          "Show the problem exists and results are possible. Name tools. NEVER reveal the full system.",
  when_where:    "Show WHEN AI is useful and WHERE to apply it. Tease the HOW. Do not give step-by-step.",
  how:           "Step-by-step system. This is the paid content. Show enough to sell — not enough to replace.",
  implementation:"Show you doing it WITH them. Social proof + case studies. Process is part of the product.",
  hands_off:     "Sell the OUTCOME only. They don't want to learn. Show the before/after. Don't explain the work.",
};

// ─── Default Platform by Funnel Stage ────────────────────────────────────────

const STAGE_PLATFORMS = {
  awareness:     ["tiktok", "instagram", "twitter"],
  consideration: ["youtube", "instagram", "linkedin"],
  conversion:    ["instagram", "facebook", "email"],
  retention:     ["whop", "email"],
};

const STAGE_JOB_TYPES = {
  awareness:     ["tiktok_hook", "short_form_video", "twitter_thread", "instagram_carousel"],
  consideration: ["long_form_video", "instagram_carousel", "blog_post"],
  conversion:    ["ad_video_ugc", "ad_static", "email_sequence"],
  retention:     ["course_lesson_gen", "worksheet_gen", "email_sequence"],
};

// ─── Fetch Data ───────────────────────────────────────────────────────────────

async function fetchProducts() {
  let q = db.from("dp_products").select("*").eq("status", "active");
  if (PRODUCT_SLUG) q = q.eq("slug", PRODUCT_SLUG);
  if (TIER) q = q.eq("tier", TIER);
  if (KNOWLEDGE) q = q.eq("knowledge_tier", KNOWLEDGE);
  const { data, error } = await q.order("sort_order");
  if (error) throw error;
  return data;
}

async function fetchPersonas() {
  let q = db.from("dp_audience_personas").select("*");
  if (PERSONA_LEVEL) q = q.eq("level", PERSONA_LEVEL);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

async function fetchFunnels(productIds) {
  const { data, error } = await db
    .from("dp_content_funnels")
    .select("*")
    .in("product_id", productIds);
  if (error) throw error;
  return data;
}

async function fetchUGCTemplates(productIds) {
  const { data, error } = await db
    .from("dp_ugc_templates")
    .select("*")
    .in("product_id", productIds);
  if (error) throw error;
  return data;
}

// ─── Brief Generation ─────────────────────────────────────────────────────────

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function resolveJobType(stage) {
  if (JOB_TYPE) return JOB_TYPE;
  return pickRandom(STAGE_JOB_TYPES[stage] || STAGE_JOB_TYPES.awareness);
}

function resolvePlatforms(stage) {
  if (PLATFORM) return [PLATFORM];
  return STAGE_PLATFORMS[stage] || STAGE_PLATFORMS.awareness;
}

function resolveStage() {
  if (FUNNEL_STAGE) return FUNNEL_STAGE;
  const stages = ["awareness", "consideration", "conversion", "retention"];
  return pickRandom(stages.slice(0, 3)); // default: exclude retention
}

function generateBrief(product, persona, funnels, ugcTemplates, index) {
  const stage = resolveStage();
  const jobType = resolveJobType(stage);
  const platforms = resolvePlatforms(stage);
  const funnel = funnels.find(f => f.product_id === product.id);
  const ugc = ugcTemplates.find(t => t.product_id === product.id);

  // Pull hooks from funnel data or UGC template
  const hooks = stage === "awareness"
    ? funnel?.awareness_hooks || []
    : stage === "consideration"
    ? funnel?.consideration_hooks || []
    : funnel?.conversion_hooks || [];

  const hook = ugc?.hook_line || pickRandom(hooks) || `How ${product.name} changes everything`;
  const cta = stage === "awareness"
    ? funnel?.awareness_cta || "Follow for more"
    : stage === "consideration"
    ? funnel?.consideration_cta || "Link in bio"
    : funnel?.conversion_cta || `Get ${product.name} now`;

  const knowledgeTier = KNOWLEDGE || product.knowledge_tier;
  const knowledgeRule = KNOWLEDGE_RULES[knowledgeTier] || KNOWLEDGE_RULES.what;

  const painPoint = pickRandom(persona.pain_points || ["feeling stuck with AI"]);
  const desiredOutcome = pickRandom(persona.desired_outcomes || ["save time with AI"]);
  const objection = pickRandom(persona.objections || ["I'll figure it out myself"]);

  const brief = {
    product_id: product.id,
    persona_id: persona.id,
    job_type: jobType,
    knowledge_tier: knowledgeTier,
    funnel_stage: stage,
    hook,
    cta,
    status: "review",
    platform: platforms,
    ai_generated: true,
    human_reviewed: false,
    script: buildScript({ product, persona, stage, jobType, hook, cta, painPoint, desiredOutcome, objection, ugc, knowledgeRule }),
    content_body: buildCaption({ product, stage, hook, cta, persona }),
  };

  return brief;
}

function buildScript({ product, persona, stage, jobType, hook, cta, painPoint, desiredOutcome, objection, ugc, knowledgeRule }) {
  const isVideo = ["short_form_video", "tiktok_hook", "ad_video_ugc", "reel", "youtube_short"].includes(jobType);
  const isThread = jobType === "twitter_thread";

  if (isThread) {
    return [
      `1/ ${hook}`,
      ``,
      `2/ The problem: ${painPoint}`,
      ``,
      `3/ Most people try to ${objection.toLowerCase()} — here's why that doesn't work.`,
      ``,
      `4/ The shift: ${desiredOutcome}`,
      ``,
      `5/ ${product.name} is built around this exact outcome.`,
      product.price_usd > 0 ? `$${product.price_usd} — link in bio.` : `Free — link in bio.`,
      ``,
      `[Knowledge discipline: ${knowledgeRule}]`,
    ].join("\n");
  }

  if (isVideo) {
    return [
      `HOOK (0–3s):`,
      `"${hook}"`,
      ``,
      `PROBLEM (3–8s):`,
      `"${painPoint}"`,
      ``,
      ugc?.agitation ? `AGITATION (8–15s):\n"${ugc.agitation}"\n` : "",
      `SOLUTION REVEAL (${ugc?.agitation ? "15" : "8"}–25s):`,
      ugc?.solution_reveal
        ? `"${ugc.solution_reveal}"`
        : `"${product.name} gives you ${desiredOutcome}. Here's exactly how."`,
      ``,
      ugc?.social_proof ? `SOCIAL PROOF (25–30s):\n"${ugc.social_proof}"\n` : "",
      `CTA:`,
      `"${cta}"`,
      ``,
      `VISUAL: ${ugc?.visual_style || (stage === "conversion" ? "UGC talking head, authentic" : "demo/screen-record with voiceover")}`,
      ``,
      `[Knowledge discipline: ${knowledgeRule}]`,
    ].filter(Boolean).join("\n");
  }

  // Generic (carousel, static, email)
  return [
    `HEADLINE: ${hook}`,
    ``,
    `BODY: ${ugc?.problem_statement || painPoint}`,
    ``,
    `SOLUTION: ${ugc?.solution_reveal || `${product.name} — ${product.tagline}`}`,
    ``,
    `CTA: ${cta}`,
    ``,
    `[Knowledge discipline: ${knowledgeRule}]`,
  ].join("\n");
}

function buildCaption({ product, stage, hook, cta, persona }) {
  const hashtags = stage === "awareness"
    ? "#AItools #AIautomation #artificialintelligence #contentcreator #solopreneur"
    : stage === "conversion"
    ? "#AIcourse #learnAI #onlinebusiness #digitalproducts"
    : "#AIstrategy #automation #productivity #AIworkflow";

  return [
    hook,
    "",
    `↓`,
    "",
    product.price_usd > 0
      ? `${product.name} — ${product.tagline}`
      : `Free resource → ${product.tagline}`,
    "",
    cta,
    "",
    hashtags,
  ].join("\n");
}

// ─── Output Formatter ─────────────────────────────────────────────────────────

function printBrief(brief, product, persona, index) {
  const divider = "─".repeat(60);
  console.log(`\n${divider}`);
  console.log(`BRIEF #${index + 1} — ${brief.job_type.toUpperCase()} | ${brief.platform.join("/")} | ${brief.funnel_stage.toUpperCase()}`);
  console.log(divider);
  console.log(`Product:   ${product.name} ($${product.price_usd} | ${product.tier} tier)`);
  console.log(`Persona:   ${persona.name} (${persona.level})`);
  console.log(`Knowledge: ${brief.knowledge_tier}`);
  console.log(`Goal:      Drive ${brief.funnel_stage} — ${brief.funnel_stage === "awareness" ? "saves + follows" : brief.funnel_stage === "consideration" ? "profile visits + clicks" : "purchases / applications"}`);
  console.log(`\nHOOK:\n${brief.hook}`);
  console.log(`\nSCRIPT / COPY:\n${brief.script}`);
  console.log(`\nCAPTION:\n${brief.content_body}`);
  console.log(`\nCTA: ${brief.cta}`);
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🎬 Content Brief Generator");
  console.log(`   Filters: product=${PRODUCT_SLUG || "all"} persona=${PERSONA_LEVEL || "all"} funnel=${FUNNEL_STAGE || "mixed"} type=${JOB_TYPE || "mixed"} count=${COUNT}`);
  if (DRY_RUN) console.log("   DRY RUN — briefs will print but NOT save to Supabase");
  console.log("");

  const [products, personas] = await Promise.all([fetchProducts(), fetchPersonas()]);

  if (!products.length) { console.error("❌ No products found with those filters"); process.exit(1); }
  if (!personas.length) { console.error("❌ No personas found with those filters"); process.exit(1); }

  const productIds = products.map(p => p.id);
  const [funnels, ugcTemplates] = await Promise.all([
    fetchFunnels(productIds),
    fetchUGCTemplates(productIds),
  ]);

  const briefs = [];
  for (let i = 0; i < COUNT; i++) {
    const product = pickRandom(products);
    const persona = pickRandom(personas);
    const brief = generateBrief(product, persona, funnels, ugcTemplates, i);
    briefs.push({ brief, product, persona });
    printBrief(brief, product, persona, i);
  }

  if (!DRY_RUN) {
    const { error } = await db.from("dp_content_machine_jobs").insert(briefs.map(b => b.brief));
    if (error) {
      console.error("\n❌ Failed to save briefs:", error.message);
    } else {
      console.log(`\n✓ ${COUNT} briefs saved to dp_content_machine_jobs (status: review)`);
    }
  }

  // Summary
  const byStage = briefs.reduce((acc, b) => {
    acc[b.brief.funnel_stage] = (acc[b.brief.funnel_stage] || 0) + 1;
    return acc;
  }, {});

  console.log("\n📊 Summary:");
  Object.entries(byStage).forEach(([stage, n]) => {
    const goal = stage === "awareness" ? "saves + follows"
      : stage === "consideration" ? "clicks + profile visits"
      : stage === "conversion" ? "purchases / applications"
      : "retention + completion";
    console.log(`   ${stage}: ${n} brief(s) → goal: ${goal}`);
  });

  console.log("\n🚀 Next steps:");
  console.log("   Review briefs in Supabase: SELECT * FROM dp_content_machine_jobs WHERE status = 'review';");
  console.log("   Approve: UPDATE dp_content_machine_jobs SET status = 'approved' WHERE id = '...';");
  console.log("   Scale winners with: /meta-ads → mcp__meta-ads-enhanced__create_full_campaign");
}

main().catch(err => {
  console.error("❌ Fatal:", err.message);
  process.exit(1);
});
