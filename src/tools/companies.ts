/**
 * Whop Companies Tools
 * Company/community management — get, update, list companies
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopCompany } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListCompaniesSchema = z.object({
  page: z.number().optional().describe("Page number (default 1)"),
  per: z.number().optional().describe("Items per page (default 10, max 50)"),
});

export const GetCompanySchema = z.object({
  company_id: z.string().describe("Company ID"),
});

export const UpdateCompanySchema = z.object({
  company_id: z.string().describe("Company ID"),
  title: z.string().optional().describe("Company display name"),
  description: z.string().optional().describe("Company description"),
  image_url: z.string().optional().describe("Company logo/image URL"),
});

export const GetMyCompanySchema = z.object({});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listCompanies(
  client: WhopClient,
  input: z.infer<typeof ListCompaniesSchema>
) {
  return client.get<{ data: WhopCompany[] }>("/companies", {
    page: input.page,
    per: input.per,
  });
}

export async function getCompany(
  client: WhopClient,
  input: z.infer<typeof GetCompanySchema>
) {
  return client.get<WhopCompany>(`/companies/${input.company_id}`);
}

export async function updateCompany(
  client: WhopClient,
  input: z.infer<typeof UpdateCompanySchema>
) {
  const { company_id, ...body } = input;
  return client.patch<WhopCompany>(`/companies/${company_id}`, body);
}

export async function getMyCompany(
  client: WhopClient,
  _input: z.infer<typeof GetMyCompanySchema>
) {
  // Returns the company associated with the current API key
  return client.get<WhopCompany>("/companies/me");
}
