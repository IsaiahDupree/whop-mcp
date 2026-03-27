import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopStatMetric, WhopStatResult } from "../types.js";

export const DescribeStatsSchema = z.object({}).describe(
  "Lists all available metrics and their descriptions"
);

export const GetMetricStatsSchema = z.object({
  metric: z.string().describe("Metric name (from describe_stats)"),
  start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
    .describe("Start date (YYYY-MM-DD)"),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
    .describe("End date (YYYY-MM-DD)"),
  period: z
    .enum(["day", "week", "month"])
    .default("day")
    .describe("Aggregation period"),
});

export const GetRawStatsSchema = z.object({
  metric: z.string().describe("Metric name"),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const QuerySqlStatsSchema = z.object({
  sql: z
    .string()
    .min(10)
    .describe(
      "SQL query to run against Whop stats data. SELECT only — no mutations."
    ),
});

export async function describeStats(client: WhopClient) {
  return client.get<{ metrics: WhopStatMetric[] }>("/stats/describe");
}

export async function getMetricStats(
  client: WhopClient,
  input: z.infer<typeof GetMetricStatsSchema>
) {
  return client.get<WhopStatResult>("/stats/metric", {
    metric: input.metric,
    start_date: input.start_date,
    end_date: input.end_date,
    period: input.period,
  });
}

export async function getRawStats(
  client: WhopClient,
  input: z.infer<typeof GetRawStatsSchema>
) {
  return client.get<WhopStatResult>("/stats/raw", {
    metric: input.metric,
    start_date: input.start_date,
    end_date: input.end_date,
  });
}

export async function querySqlStats(
  client: WhopClient,
  input: z.infer<typeof QuerySqlStatsSchema>
) {
  const sql = input.sql.trim().toUpperCase();
  if (
    sql.includes("DROP") ||
    sql.includes("DELETE") ||
    sql.includes("UPDATE") ||
    sql.includes("INSERT") ||
    sql.includes("CREATE") ||
    sql.includes("ALTER")
  ) {
    throw new Error("Only SELECT queries are allowed in stats SQL");
  }
  return client.post<unknown>("/stats/sql", { sql: input.sql });
}
