import { z } from "zod";
import type { WhopClient } from "../client.js";
import type {
  WhopMessage,
  WhopChatChannel,
  WhopDmChannel,
  WhopNotificationPayload,
} from "../types.js";
import type { PaginatedResponse } from "../client.js";

// ─── Chat Messages ────────────────────────────────────────────────────────

export const ListMessagesSchema = z.object({
  channel_id: z.string().describe("Channel ID to list messages from"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const SendMessageSchema = z.object({
  channel_id: z.string().describe("Channel ID to send to"),
  content: z.string().min(1).describe("Message content (supports Markdown)"),
  replying_to_message_id: z
    .string()
    .optional()
    .describe("Message ID to reply to"),
  auto_detect_links: z.boolean().default(true),
});

export const UpdateMessageSchema = z.object({
  id: z.string().describe("Message ID"),
  content: z.string().min(1).describe("New message content"),
});

export const DeleteMessageSchema = z.object({
  id: z.string().describe("Message ID to delete"),
});

// ─── Chat Channels ───────────────────────────────────────────────────────

export const ListChatChannelsSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetChatChannelSchema = z.object({
  id: z.string().describe("Channel ID"),
});

// ─── DM Channels ─────────────────────────────────────────────────────────

export const CreateDmChannelSchema = z.object({
  user_ids: z
    .array(z.string())
    .min(1)
    .max(10)
    .describe("User IDs to include in the DM"),
});

export const SendDmSchema = z.object({
  user_id: z.string().describe("User ID to DM"),
  content: z.string().min(1).describe("Message content (supports Markdown)"),
});

// ─── Notifications ───────────────────────────────────────────────────────

export const SendNotificationSchema = z.object({
  title: z.string().min(1).describe("Notification title"),
  content: z.string().min(1).describe("Notification body"),
  subtitle: z.string().optional().describe("Optional subtitle"),
  company_id: z
    .string()
    .optional()
    .describe("Broadcast to all members of this company"),
  experience_id: z
    .string()
    .optional()
    .describe("Broadcast to members of this experience"),
  user_ids: z
    .array(z.string())
    .optional()
    .describe("Target specific user IDs (overrides company/experience if set)"),
  rest_path: z
    .string()
    .optional()
    .describe("Deep link path within the Whop app"),
  icon_user_id: z.string().optional().describe("User ID for notification icon"),
});

// ─── Handlers ─────────────────────────────────────────────────────────────

export async function listMessages(
  client: WhopClient,
  input: z.infer<typeof ListMessagesSchema>
) {
  return client.get<PaginatedResponse<WhopMessage>>("/messages", {
    channel_id: input.channel_id,
    page: input.page,
    per: input.per,
  });
}

export async function sendMessage(
  client: WhopClient,
  input: z.infer<typeof SendMessageSchema>
) {
  return client.post<WhopMessage>("/messages", input);
}

export async function updateMessage(
  client: WhopClient,
  input: z.infer<typeof UpdateMessageSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopMessage>(`/messages/${id}`, body);
}

export async function deleteMessage(
  client: WhopClient,
  input: z.infer<typeof DeleteMessageSchema>
) {
  return client.delete<{ deleted: boolean }>(`/messages/${input.id}`);
}

export async function listChatChannels(
  client: WhopClient,
  input: z.infer<typeof ListChatChannelsSchema>
) {
  return client.get<PaginatedResponse<WhopChatChannel>>("/chat-channels", {
    page: input.page,
    per: input.per,
    ...(input.product_id ? { product_id: input.product_id } : {}),
  });
}

export async function getChatChannel(
  client: WhopClient,
  input: z.infer<typeof GetChatChannelSchema>
) {
  return client.get<WhopChatChannel>(`/chat-channels/${input.id}`);
}

export async function createDmChannel(
  client: WhopClient,
  input: z.infer<typeof CreateDmChannelSchema>
) {
  return client.post<WhopDmChannel>("/dm-channels", {
    participant_ids: input.user_ids,
  });
}

export async function sendDm(
  client: WhopClient,
  input: z.infer<typeof SendDmSchema>
) {
  // Find or create DM channel then send
  const channel = await client.post<WhopDmChannel>("/dm-channels", {
    participant_ids: [input.user_id],
  });
  return client.post<WhopMessage>("/messages", {
    channel_id: channel.id,
    content: input.content,
  });
}

export async function sendNotification(
  client: WhopClient,
  input: z.infer<typeof SendNotificationSchema>
) {
  if (!input.company_id && !input.experience_id && !input.user_ids?.length) {
    throw new Error(
      "At least one of company_id, experience_id, or user_ids is required"
    );
  }

  const payload: WhopNotificationPayload = {
    title: input.title,
    content: input.content,
    subtitle: input.subtitle,
    company_id: input.company_id,
    experience_id: input.experience_id,
    user_ids: input.user_ids,
    rest_path: input.rest_path,
    icon_user_id: input.icon_user_id,
  };

  return client.post<{ sent: boolean }>("/notifications", payload);
}
