import { PlannedEmailStatus, PlannedEmailType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { renderEmailTemplate } from "@/lib/server/email-templates";
import {
  getResendClient,
  getResendFromEmail,
  getResendReplyToEmail,
} from "@/lib/server/resend";

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DEFAULT_BATCH_LIMIT = 50;
const MAX_BATCH_LIMIT = 200;
const WELCOME_TEMPLATE_NAME = "welcome";
const FOLLOW_UP_24H_TEMPLATE_NAME = "follow-up-24h";

function resolveDisplayName(name: string | null | undefined): string {
  const trimmed = name?.trim() ?? "";
  return trimmed || "there";
}

async function sendPlainTextEmail(input: {
  to: string;
  subject: string;
  text: string;
}) {
  const resend = getResendClient();
  const from = getResendFromEmail();
  const replyTo = getResendReplyToEmail();

  const { error } = await resend.emails.send({
    from,
    to: [input.to],
    subject: input.subject,
    text: input.text,
    replyTo: replyTo ? [replyTo] : undefined,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function sendUserWelcomeEmail(input: {
  email: string | null | undefined;
  name: string | null | undefined;
}) {
  const to = input.email?.trim() ?? "";
  if (!to) {
    return;
  }

  const template = await renderEmailTemplate({
    name: WELCOME_TEMPLATE_NAME,
    variables: {
      name: resolveDisplayName(input.name),
    },
  });

  await sendPlainTextEmail({
    to,
    subject: template.subject,
    text: template.body,
  });
}

export async function queueUser24HourFollowUpEmail(input: {
  userId: string;
  email: string | null | undefined;
  name: string | null | undefined;
}) {
  const to = input.email?.trim() ?? "";
  if (!to) {
    return;
  }

  const template = await renderEmailTemplate({
    name: FOLLOW_UP_24H_TEMPLATE_NAME,
    variables: {
      name: resolveDisplayName(input.name),
    },
  });

  const scheduledFor = new Date(Date.now() + DAY_IN_MS);

  await prisma.plannedEmail.create({
    data: {
      userId: input.userId,
      type: PlannedEmailType.FOLLOW_UP_24H,
      status: PlannedEmailStatus.PENDING,
      toEmail: to,
      subject: template.subject,
      textBody: template.body,
      scheduledFor,
    },
  });
}

export function resolveEmailBatchLimit(rawValue: string | null): number {
  if (!rawValue) {
    return DEFAULT_BATCH_LIMIT;
  }

  const numericValue = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return DEFAULT_BATCH_LIMIT;
  }

  return Math.min(numericValue, MAX_BATCH_LIMIT);
}

export async function processDuePlannedEmails(limit = DEFAULT_BATCH_LIMIT) {
  // Fail fast before claiming queue rows if email transport is misconfigured.
  getResendClient();
  getResendFromEmail();

  const effectiveLimit = Math.min(Math.max(limit, 1), MAX_BATCH_LIMIT);
  const now = new Date();
  const dueEmails = await prisma.plannedEmail.findMany({
    where: {
      status: PlannedEmailStatus.PENDING,
      scheduledFor: {
        lte: now,
      },
    },
    orderBy: {
      scheduledFor: "asc",
    },
    take: effectiveLimit,
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const plannedEmail of dueEmails) {
    const claim = await prisma.plannedEmail.updateMany({
      where: {
        id: plannedEmail.id,
        status: PlannedEmailStatus.PENDING,
      },
      data: {
        status: PlannedEmailStatus.PROCESSING,
        attempts: {
          increment: 1,
        },
        processedAt: new Date(),
      },
    });

    if (claim.count === 0) {
      skipped += 1;
      continue;
    }

    try {
      await sendPlainTextEmail({
        to: plannedEmail.toEmail,
        subject: plannedEmail.subject,
        text: plannedEmail.textBody,
      });

      await prisma.plannedEmail.update({
        where: { id: plannedEmail.id },
        data: {
          status: PlannedEmailStatus.SENT,
          sentAt: new Date(),
          processedAt: new Date(),
          lastError: null,
        },
      });
      sent += 1;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      await prisma.plannedEmail.update({
        where: { id: plannedEmail.id },
        data: {
          status: PlannedEmailStatus.FAILED,
          processedAt: new Date(),
          lastError: reason.slice(0, 2000),
        },
      });
      failed += 1;
    }
  }

  return {
    fetched: dueEmails.length,
    sent,
    failed,
    skipped,
    limit: effectiveLimit,
    processedAt: new Date().toISOString(),
  };
}
