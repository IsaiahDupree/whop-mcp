/**
 * Whop API Client
 * Low-level HTTP client with retry logic, rate limit handling, and typed errors
 */

import {
  parseWhopError,
  WhopNetworkError,
  WhopRateLimitError,
} from "./errors.js";

export interface WhopClientConfig {
  apiKey: string;
  baseUrl?: string;
  maxRetries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
}

export interface PaginationParams {
  page?: number;
  per?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    current_page: number;
    total_count: number;
    total_page: number;
    next_page: number | null;
  };
}

export type RequestOptions = {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  retryCount?: number;
};

export const WHOP_BASE_URL = "https://api.whop.com/api/v2";

export class WhopClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly timeoutMs: number;

  constructor(config: WhopClientConfig) {
    if (!config.apiKey) {
      throw new Error(
        "WHOP_API_KEY is required. Set it in your environment variables."
      );
    }
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl ?? WHOP_BASE_URL;
    this.maxRetries = config.maxRetries ?? 3;
    this.retryDelayMs = config.retryDelayMs ?? 1000;
    this.timeoutMs = config.timeoutMs ?? 30000;
  }

  private buildUrl(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null>
  ): string {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const {
      params,
      body,
      method = body ? "POST" : "GET",
      retryCount = 0,
    } = options;

    const url = this.buildUrl(path, params);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof Error && err.name === "AbortError") {
        throw new WhopNetworkError(
          `Request timed out after ${this.timeoutMs}ms`,
          err
        );
      }
      throw new WhopNetworkError(
        err instanceof Error ? err.message : String(err),
        err
      );
    } finally {
      clearTimeout(timeout);
    }

    // Handle rate limits with retry
    if (response.status === 429 && retryCount < this.maxRetries) {
      const retryAfter = response.headers.get("retry-after");
      const delayMs = retryAfter
        ? parseInt(retryAfter, 10) * 1000
        : this.retryDelayMs * Math.pow(2, retryCount);

      await sleep(delayMs);
      return this.request<T>(path, { ...options, retryCount: retryCount + 1 });
    }

    // Retry on 5xx with exponential backoff
    if (response.status >= 500 && retryCount < this.maxRetries) {
      const delayMs = this.retryDelayMs * Math.pow(2, retryCount);
      await sleep(delayMs);
      return this.request<T>(path, { ...options, retryCount: retryCount + 1 });
    }

    // Parse response body
    let responseBody: unknown;
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      try {
        responseBody = await response.json();
      } catch {
        responseBody = null;
      }
    } else {
      responseBody = await response.text().catch(() => null);
    }

    if (!response.ok) {
      throw parseWhopError(response.status, responseBody, response.headers);
    }

    return responseBody as T;
  }

  // Convenience methods
  async get<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null>
  ): Promise<T> {
    return this.request<T>(path, { method: "GET", params });
  }

  async post<T>(path: string, body?: unknown, params?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    return this.request<T>(path, { method: "POST", body, params });
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: "PATCH", body });
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }

  /**
   * Auto-paginate through all pages of a paginated endpoint
   */
  async *paginate<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null>,
    maxPages = 100
  ): AsyncGenerator<T[]> {
    let page = 1;
    let pagesLoaded = 0;

    while (pagesLoaded < maxPages) {
      const response = await this.get<PaginatedResponse<T>>(path, {
        ...params,
        page,
        per: 50,
      });

      if (!response.data || response.data.length === 0) break;

      yield response.data;
      pagesLoaded++;

      if (response.pagination.next_page === null) break;
      page = response.pagination.next_page;
    }
  }

  /**
   * Collect all pages into a flat array
   */
  async paginateAll<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null>,
    maxPages = 100
  ): Promise<T[]> {
    const results: T[] = [];
    for await (const page of this.paginate<T>(path, params, maxPages)) {
      results.push(...page);
    }
    return results;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create a WhopClient from environment variables
 */
export function createWhopClient(overrides?: Partial<WhopClientConfig>): WhopClient {
  const apiKey = overrides?.apiKey ?? process.env.WHOP_API_KEY;
  if (!apiKey) {
    throw new Error(
      "WHOP_API_KEY environment variable is required.\n" +
        "Set it via: export WHOP_API_KEY=your_api_key_here\n" +
        "Or pass it directly: createWhopClient({ apiKey: '...' })"
    );
  }
  return new WhopClient({ apiKey, ...overrides });
}
