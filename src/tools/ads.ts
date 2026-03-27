/**
 * Whop Ads Tools
 * Ad campaign, ad group, and ad management for Whop's advertising platform
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopAdCampaign, WhopAdGroup, WhopAd } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

// Ad Campaigns
export const ListAdCampaignsSchema = z.object({
  company_id: z.string().optional().describe("Filter by company ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetAdCampaignSchema = z.object({
  campaign_id: z.string().describe("Ad campaign ID"),
});

export const CreateAdCampaignSchema = z.object({
  name: z.string().describe("Campaign name"),
  company_id: z.string().describe("Company ID running the campaign"),
  budget: z.number().optional().describe("Daily budget in cents"),
  objective: z.string().optional().describe("Campaign objective (e.g. conversions, awareness)"),
});

export const UpdateAdCampaignSchema = z.object({
  campaign_id: z.string().describe("Ad campaign ID"),
  name: z.string().optional().describe("Campaign name"),
  budget: z.number().optional().describe("Daily budget in cents"),
});

export const PauseAdCampaignSchema = z.object({
  campaign_id: z.string().describe("Ad campaign ID to pause"),
});

export const UnpauseAdCampaignSchema = z.object({
  campaign_id: z.string().describe("Ad campaign ID to unpause"),
});

// Ad Groups
export const ListAdGroupsSchema = z.object({
  campaign_id: z.string().optional().describe("Filter by campaign ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetAdGroupSchema = z.object({
  ad_group_id: z.string().describe("Ad group ID"),
});

export const CreateAdGroupSchema = z.object({
  campaign_id: z.string().describe("Parent campaign ID"),
  name: z.string().describe("Ad group name"),
  targeting: z.record(z.unknown()).optional().describe("Targeting config object"),
});

export const UpdateAdGroupSchema = z.object({
  ad_group_id: z.string().describe("Ad group ID"),
  name: z.string().optional().describe("Ad group name"),
  targeting: z.record(z.unknown()).optional().describe("Targeting config object"),
});

export const DeleteAdGroupSchema = z.object({
  ad_group_id: z.string().describe("Ad group ID"),
});

// Ads
export const ListAdsSchema = z.object({
  ad_group_id: z.string().optional().describe("Filter by ad group ID"),
  campaign_id: z.string().optional().describe("Filter by campaign ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetAdSchema = z.object({
  ad_id: z.string().describe("Ad ID"),
});

export const CreateAdSchema = z.object({
  ad_group_id: z.string().describe("Parent ad group ID"),
  name: z.string().describe("Ad name"),
  headline: z.string().optional().describe("Ad headline text"),
  body: z.string().optional().describe("Ad body/description text"),
  image_url: z.string().optional().describe("Ad image URL"),
  destination_url: z.string().optional().describe("Click-through destination URL"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listAdCampaigns(
  client: WhopClient,
  input: z.infer<typeof ListAdCampaignsSchema>
) {
  return client.get<{ data: WhopAdCampaign[]; pagination: { current_page: number; total_count: number; total_page: number; next_page: number | null } }>("/ad_campaigns", {
    company_id: input.company_id,
    page: input.page,
    per: input.per,
  });
}

export async function getAdCampaign(
  client: WhopClient,
  input: z.infer<typeof GetAdCampaignSchema>
) {
  return client.get<WhopAdCampaign>(`/ad_campaigns/${input.campaign_id}`);
}

export async function createAdCampaign(
  client: WhopClient,
  input: z.infer<typeof CreateAdCampaignSchema>
) {
  return client.post<WhopAdCampaign>("/ad_campaigns", input);
}

export async function updateAdCampaign(
  client: WhopClient,
  input: z.infer<typeof UpdateAdCampaignSchema>
) {
  const { campaign_id, ...body } = input;
  return client.patch<WhopAdCampaign>(`/ad_campaigns/${campaign_id}`, body);
}

export async function pauseAdCampaign(
  client: WhopClient,
  input: z.infer<typeof PauseAdCampaignSchema>
) {
  return client.post<WhopAdCampaign>(`/ad_campaigns/${input.campaign_id}/pause`);
}

export async function unpauseAdCampaign(
  client: WhopClient,
  input: z.infer<typeof UnpauseAdCampaignSchema>
) {
  return client.post<WhopAdCampaign>(`/ad_campaigns/${input.campaign_id}/unpause`);
}

export async function listAdGroups(
  client: WhopClient,
  input: z.infer<typeof ListAdGroupsSchema>
) {
  return client.get<{ data: WhopAdGroup[]; pagination: { current_page: number; total_count: number; total_page: number; next_page: number | null } }>("/ad_groups", {
    campaign_id: input.campaign_id,
    page: input.page,
    per: input.per,
  });
}

export async function getAdGroup(
  client: WhopClient,
  input: z.infer<typeof GetAdGroupSchema>
) {
  return client.get<WhopAdGroup>(`/ad_groups/${input.ad_group_id}`);
}

export async function createAdGroup(
  client: WhopClient,
  input: z.infer<typeof CreateAdGroupSchema>
) {
  return client.post<WhopAdGroup>("/ad_groups", input);
}

export async function updateAdGroup(
  client: WhopClient,
  input: z.infer<typeof UpdateAdGroupSchema>
) {
  const { ad_group_id, ...body } = input;
  return client.patch<WhopAdGroup>(`/ad_groups/${ad_group_id}`, body);
}

export async function deleteAdGroup(
  client: WhopClient,
  input: z.infer<typeof DeleteAdGroupSchema>
) {
  return client.delete<{ success: boolean }>(`/ad_groups/${input.ad_group_id}`);
}

export async function listAds(
  client: WhopClient,
  input: z.infer<typeof ListAdsSchema>
) {
  return client.get<{ data: WhopAd[]; pagination: { current_page: number; total_count: number; total_page: number; next_page: number | null } }>("/ads", {
    ad_group_id: input.ad_group_id,
    campaign_id: input.campaign_id,
    page: input.page,
    per: input.per,
  });
}

export async function getAd(
  client: WhopClient,
  input: z.infer<typeof GetAdSchema>
) {
  return client.get<WhopAd>(`/ads/${input.ad_id}`);
}

export async function createAd(
  client: WhopClient,
  input: z.infer<typeof CreateAdSchema>
) {
  return client.post<WhopAd>("/ads", input);
}
