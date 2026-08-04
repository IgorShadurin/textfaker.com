import "dotenv/config";

import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";

import { prisma } from "../src/lib/prisma";
import {
  ensureEmailContact,
  normalizeEmailAddress,
  syncUserEmailContacts,
} from "../src/lib/server/email-contacts";
import { sendPostalMarketingEmail } from "../src/lib/server/postal";

const DEFAULT_DELAY_MS = 10_000;
const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 60_000;
const DEFAULT_MAX_RECIPIENTS = 100;
const ABSOLUTE_MAX_RECIPIENTS = 1_000;
const CAMPAIGN_TEMPLATES = {
  "product-update-2026-08": {
    subject: "Ready to create something new with TextFaker?",
    text: `Hi,

We’ve made a few updates to TextFaker. If you have an idea for a new image or message mockup, now is a good time to try it.

Create a new image: https://textfaker.com

Thanks,
The TextFaker team`,
  },
} as const;

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${name} requires a value.`);
  }
  return value;
}

function positiveInteger(
  value: string | undefined,
  fallback: number,
  min: number,
  max: number,
  name: string
): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
  return parsed;
}

function decodeText(args: string[]): string {
  const plain = option(args, "--text");
  const base64 = option(args, "--text-base64");
  if (Boolean(plain) === Boolean(base64)) {
    throw new Error("Pass exactly one of --text or --text-base64.");
  }
  const text = base64
    ? Buffer.from(base64, "base64").toString("utf8")
    : plain || "";
  if (!text.trim()) throw new Error("Email text cannot be empty.");
  if (text.length > 50_000) throw new Error("Email text is too long.");
  return text.trim();
}

function campaignKey(value: string | undefined): string {
  const normalized = value?.trim().toLowerCase() || "";
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(normalized)) {
    throw new Error(
      "--campaign-id must contain 3-64 lowercase letters, numbers, dots, underscores, or hyphens."
    );
  }
  return normalized;
}

function optionalDate(value: string | undefined, name: string) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${name} must be a valid ISO date.`);
  }
  return parsed;
}

function deliveryId(campaign: string, contactId: string): string {
  const digest = createHash("sha256")
    .update(`${campaign}\0${contactId}`)
    .digest("hex");
  return `campaign:${digest}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

function sleep(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function claimDelivery(input: {
  providerEventId: string;
  recipient: string;
  campaign: string;
  retryFailed: boolean;
}) {
  if (input.retryFailed) {
    const retried = await prisma.emailDeliveryEvent.updateMany({
      where: {
        providerEventId: input.providerEventId,
        eventType: "CampaignFailed",
      },
      data: { eventType: "CampaignSending", details: input.campaign },
    });
    if (retried.count === 1) return true;
  }

  try {
    await prisma.emailDeliveryEvent.create({
      data: {
        provider: "postal-campaign",
        providerEventId: input.providerEventId,
        eventType: "CampaignSending",
        recipient: input.recipient,
        details: input.campaign,
      },
    });
    return true;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return false;
    }
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const sendAll = args.includes("--all");
  const to = option(args, "--to");
  if (sendAll === Boolean(to)) {
    throw new Error("Pass exactly one of --all or --to EMAIL.");
  }

  const templateName = option(args, "--template")?.trim();
  const template = templateName
    ? CAMPAIGN_TEMPLATES[templateName as keyof typeof CAMPAIGN_TEMPLATES]
    : undefined;
  if (templateName && !template) {
    throw new Error(`Unknown campaign template: ${templateName}.`);
  }
  if (
    template &&
    (args.includes("--subject") ||
      args.includes("--text") ||
      args.includes("--text-base64"))
  ) {
    throw new Error(
      "Do not combine --template with --subject, --text, or --text-base64."
    );
  }

  const subject = template?.subject || option(args, "--subject")?.trim() || "";
  if (!subject || subject.length > 200) {
    throw new Error(
      "--subject is required and must be at most 200 characters."
    );
  }
  const text = template?.text || decodeText(args);
  const campaign = campaignKey(option(args, "--campaign-id") || templateName);
  const dryRun = args.includes("--dry-run");
  if (!dryRun && !args.includes("--confirm-send")) {
    throw new Error("Refusing to send without --confirm-send.");
  }

  const delayMs = positiveInteger(
    option(args, "--delay-ms") || process.env.MARKETING_SEND_DELAY_MS,
    DEFAULT_DELAY_MS,
    MIN_DELAY_MS,
    MAX_DELAY_MS,
    "send delay"
  );
  const maxRecipients = positiveInteger(
    process.env.MARKETING_MAX_RECIPIENTS_PER_RUN,
    DEFAULT_MAX_RECIPIENTS,
    1,
    ABSOLUTE_MAX_RECIPIENTS,
    "MARKETING_MAX_RECIPIENTS_PER_RUN"
  );
  const batchSize = positiveInteger(
    option(args, "--batch-size"),
    maxRecipients,
    1,
    maxRecipients,
    "--batch-size"
  );
  const audience = process.env.EMAIL_AUDIENCE?.trim() || "textfaker";
  const userCreatedBefore = optionalDate(
    option(args, "--user-created-before"),
    "--user-created-before"
  );

  if (sendAll) {
    const sync = await syncUserEmailContacts();
    console.log(
      `[marketing] contact-sync scanned=${sync.scanned} created=${sync.created} updated=${sync.updated} skipped=${sync.skipped}`
    );
  }

  const contacts = to
    ? [
        await ensureEmailContact({
          email: normalizeEmailAddress(to) || "",
          subscribedOnCreate: true,
          consentSource: "manual-marketing-test",
        }),
      ]
    : await prisma.emailContact.findMany({
        where: {
          audience,
          marketingSubscribed: true,
          suppressedAt: null,
          ...(userCreatedBefore
            ? {
                OR: [
                  {
                    user: {
                      is: { createdAt: { lte: userCreatedBefore } },
                    },
                  },
                  {
                    userId: null,
                    createdAt: { lte: userCreatedBefore },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });

  const eligible = contacts.filter(
    (contact) => contact.marketingSubscribed && !contact.suppressedAt
  );
  if (eligible.length === 0) {
    console.log("[marketing] no subscribed, non-suppressed recipients found");
    return;
  }

  const retryFailed = args.includes("--retry-failed");
  const deliveryIds = eligible.map((contact) =>
    deliveryId(campaign, contact.id)
  );
  const existingDeliveries = await prisma.emailDeliveryEvent.findMany({
    where: {
      provider: "postal-campaign",
      providerEventId: { in: deliveryIds },
    },
    select: { providerEventId: true, eventType: true },
  });
  const deliveryById = new Map(
    existingDeliveries.map((delivery) => [
      delivery.providerEventId,
      delivery.eventType,
    ])
  );
  const remaining = eligible.filter((contact) => {
    const eventType = deliveryById.get(deliveryId(campaign, contact.id));
    return !eventType || (retryFailed && eventType === "CampaignFailed");
  });
  const selected = remaining.slice(0, sendAll ? batchSize : 1);

  console.log(
    `[marketing] campaign=${campaign} eligible=${
      eligible.length
    } alreadyProcessed=${eligible.length - remaining.length} selected=${
      selected.length
    } remainingAfterBatch=${
      remaining.length - selected.length
    } delayMs=${delayMs} dryRun=${dryRun}`
  );
  if (selected.length === 0) {
    console.log(`[marketing] campaign=${campaign} is complete`);
    return;
  }
  if (dryRun) return;

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (let index = 0; index < selected.length; index += 1) {
    const contact = selected[index];
    const providerEventId = deliveryId(campaign, contact.id);
    const claimed = await claimDelivery({
      providerEventId,
      recipient: contact.email,
      campaign,
      retryFailed,
    });
    if (!claimed) {
      skipped += 1;
      console.log(
        `[marketing] ${index + 1}/${
          selected.length
        } skipped duplicate ${maskEmail(contact.email)}`
      );
      continue;
    }

    try {
      const result = await sendPostalMarketingEmail({
        to: contact.email,
        subject,
        text,
        userId: contact.userId || undefined,
        name: contact.name,
        replyTo: process.env.POSTAL_REPLY_TO_EMAIL?.trim() || undefined,
      });
      if (result.skipped) {
        skipped += 1;
        await prisma.emailDeliveryEvent.update({
          where: { providerEventId },
          data: {
            eventType: "CampaignSkipped",
            details: `${campaign}:${result.reason}`.slice(0, 512),
          },
        });
      } else {
        sent += 1;
        await prisma.emailDeliveryEvent.update({
          where: { providerEventId },
          data: {
            eventType: "CampaignSent",
            messageId: result.id,
            details: campaign,
          },
        });
      }
      console.log(
        `[marketing] ${index + 1}/${selected.length} ${
          result.skipped ? "skipped" : "sent"
        } ${maskEmail(contact.email)}`
      );
    } catch (error) {
      failed += 1;
      const reason = error instanceof Error ? error.message : String(error);
      await prisma.emailDeliveryEvent.update({
        where: { providerEventId },
        data: {
          eventType: "CampaignFailed",
          details: `${campaign}:${reason}`.slice(0, 512),
        },
      });
      console.error(
        `[marketing] ${index + 1}/${selected.length} failed ${maskEmail(
          contact.email
        )}: ${reason}`
      );
    }

    if (index < selected.length - 1) await sleep(delayMs);
  }

  console.log(
    `[marketing] complete campaign=${campaign} sent=${sent} skipped=${skipped} failed=${failed}`
  );
  if (failed > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("[marketing] aborted", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
