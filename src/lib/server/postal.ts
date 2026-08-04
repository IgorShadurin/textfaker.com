import crypto from "node:crypto";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  ensureEmailContact,
  normalizeEmailAddress,
  suppressEmailAddress,
} from "@/lib/server/email-contacts";
import { renderEmailContent } from "@/lib/server/email-content";

type PostalEnvelope = {
  event?: string;
  uuid?: string;
  payload?: {
    message?: { id?: string | number; to?: string; tag?: string | null };
    original_message?: {
      id?: string | number;
      to?: string;
      tag?: string | null;
    };
    details?: string;
  };
};

function required(
  name:
    | "POSTAL_API_URL"
    | "POSTAL_API_KEY"
    | "POSTAL_FROM_EMAIL"
    | "EMAIL_PREFERENCES_URL"
) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function sendEndpoint() {
  const base = required("POSTAL_API_URL").replace(/\/$/, "");
  if (
    process.env.NODE_ENV === "production" &&
    new URL(base).protocol !== "https:"
  ) {
    throw new Error("POSTAL_API_URL must use HTTPS in production");
  }
  return base.endsWith("/api/v1/send/message")
    ? base
    : `${base}/api/v1/send/message`;
}

export function assertPostalConfigured() {
  required("POSTAL_API_URL");
  required("POSTAL_API_KEY");
  required("POSTAL_FROM_EMAIL");
  required("EMAIL_PREFERENCES_URL");
}

export async function sendPostalMarketingEmail(input: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  userId?: string;
  name?: string | null;
}) {
  assertPostalConfigured();
  const contact = await ensureEmailContact({
    email: input.to,
    userId: input.userId,
    name: input.name,
    subscribedOnCreate: true,
    consentSource: "user-registration",
  });
  if (contact.suppressedAt)
    return { skipped: true, reason: "suppressed" as const };
  if (!contact.marketingSubscribed)
    return { skipped: true, reason: "unsubscribed" as const };

  const content = renderEmailContent({
    text: input.text,
    preferenceToken: contact.preferenceToken,
    preferencesOrigin: required("EMAIL_PREFERENCES_URL"),
  });
  const response = await fetch(sendEndpoint(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Server-API-Key": required("POSTAL_API_KEY"),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      to: [input.to],
      from: required("POSTAL_FROM_EMAIL"),
      subject: input.subject,
      tag: "textfaker-marketing",
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      plain_body: content.text,
      html_body: content.html,
      headers: content.headers,
    }),
  });
  const raw = await response.text();
  let parsed: {
    status?: string;
    data?: { message_id?: string; message?: string };
  } | null = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  if (
    !response.ok ||
    parsed?.status !== "success" ||
    !parsed.data?.message_id
  ) {
    throw new Error(
      `Postal send failed: ${
        parsed?.data?.message || raw || response.status
      }`.slice(0, 2000)
    );
  }
  return { skipped: false, id: parsed.data.message_id };
}

function webhookPublicKey(): string {
  const value = process.env.POSTAL_WEBHOOK_PUBLIC_KEY?.trim();
  if (!value) throw new Error("POSTAL_WEBHOOK_PUBLIC_KEY is not configured");
  if (value.includes("BEGIN PUBLIC KEY")) return value.replace(/\\n/g, "\n");
  return Buffer.from(value, "base64").toString("utf8");
}

export function verifyPostalWebhook(
  rawBody: string,
  headers: Headers
): PostalEnvelope | null {
  const signature = headers.get("x-postal-signature-256");
  if (!signature) return null;
  try {
    if (
      !crypto.verify(
        "RSA-SHA256",
        Buffer.from(rawBody),
        webhookPublicKey(),
        Buffer.from(signature, "base64")
      )
    )
      return null;
    return JSON.parse(rawBody) as PostalEnvelope;
  } catch {
    return null;
  }
}

export async function recordPostalWebhook(envelope: PostalEnvelope) {
  const eventType = envelope.event?.trim() || "Unknown";
  const providerEventId = envelope.uuid?.trim();
  if (!providerEventId) return { handled: false };
  const message =
    eventType === "MessageBounced"
      ? envelope.payload?.original_message
      : envelope.payload?.message;
  const messageTag = message?.tag?.trim() || "";
  const expectedTagPrefix = `${
    process.env.EMAIL_AUDIENCE?.trim() || "textfaker"
  }-`;
  if (!messageTag.startsWith(expectedTagPrefix)) {
    return { handled: false, ignored: true };
  }
  const rawRecipient = message?.to;
  const recipient = normalizeEmailAddress(rawRecipient);
  const rawMessageId = message?.id;
  const details = envelope.payload?.details?.trim().slice(0, 512) || null;
  let duplicate = false;
  try {
    await prisma.emailDeliveryEvent.create({
      data: {
        provider: "postal",
        providerEventId,
        eventType: eventType.slice(0, 64),
        recipient,
        messageId:
          rawMessageId == null ? null : String(rawMessageId).slice(0, 191),
        details,
      },
    });
  } catch (error) {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    )
      throw error;
    duplicate = true;
  }
  if (
    recipient &&
    ["MessageBounced", "MessageDeliveryFailed"].includes(eventType)
  ) {
    await suppressEmailAddress({
      email: recipient,
      reason: eventType,
      details,
    });
  }
  return { handled: true, duplicate };
}
