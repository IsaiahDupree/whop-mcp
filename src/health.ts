/**
 * Health Check Module
 * Provides /api/health endpoint for monitoring server status
 */

import { createWhopClient } from "./client.js";

export interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  server: {
    version: string;
    uptime: number;
  };
  whop_api: {
    status: "connected" | "disconnected";
    latency_ms?: number;
  };
  supabase: {
    status: "connected" | "disconnected" | "not_configured";
    latency_ms?: number;
  };
}

/**
 * Check Whop API connectivity by attempting to verify the API key
 */
export async function checkWhopConnectivity(
  client: ReturnType<typeof createWhopClient>
): Promise<{ status: "connected" | "disconnected"; latency_ms?: number }> {
  const startTime = Date.now();
  try {
    // Simple request to verify authentication
    const response = await fetch("https://api.whop.com/api/v5/members?limit=1", {
      headers: {
        Authorization: `Bearer ${process.env.WHOP_API_KEY || ""}`,
      },
    });

    const latency = Date.now() - startTime;

    if (response.ok || response.status === 401) {
      // 401 means auth failed but API is reachable
      // 200 means we got data
      return { status: "connected", latency_ms: latency };
    }

    return { status: "disconnected", latency_ms: latency };
  } catch {
    const latency = Date.now() - startTime;
    return { status: "disconnected", latency_ms: latency };
  }
}

/**
 * Check Supabase connectivity
 */
export async function checkSupabaseConnectivity(): Promise<{
  status: "connected" | "disconnected" | "not_configured";
  latency_ms?: number;
}> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return { status: "not_configured" };
  }

  const startTime = Date.now();
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        apikey: supabaseKey,
      },
    });

    const latency = Date.now() - startTime;

    if (response.ok || response.status === 401) {
      // 401 means auth failed but Supabase is reachable
      return { status: "connected", latency_ms: latency };
    }

    return { status: "disconnected", latency_ms: latency };
  } catch {
    const latency = Date.now() - startTime;
    return { status: "disconnected", latency_ms: latency };
  }
}

/**
 * Get overall health status
 */
export async function getHealthStatus(
  client: ReturnType<typeof createWhopClient>,
  serverStartTime: number
): Promise<HealthStatus> {
  const [whopHealth, supabaseHealth] = await Promise.all([
    checkWhopConnectivity(client),
    checkSupabaseConnectivity(),
  ]);

  // Determine overall status
  let status: "healthy" | "degraded" | "unhealthy" = "healthy";

  if (whopHealth.status === "disconnected") {
    status = "unhealthy";
  } else if (supabaseHealth.status === "disconnected") {
    status = "degraded";
  }

  return {
    status,
    timestamp: new Date().toISOString(),
    server: {
      version: "1.0.0",
      uptime: Date.now() - serverStartTime,
    },
    whop_api: whopHealth,
    supabase: supabaseHealth,
  };
}
