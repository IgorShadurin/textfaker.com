import { prisma } from "@/lib/prisma";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function audience(): string {
  return process.env.EMAIL_AUDIENCE?.trim() || "textfaker";
}

export function normalizeEmailAddress(value?: string | null): string | null {
  const email = value?.trim().toLowerCase() ?? "";
  return EMAIL_PATTERN.test(email) ? email : null;
}

export async function ensureEmailContact(input: {
  email: string;
  userId?: string | null;
  name?: string | null;
  subscribedOnCreate?: boolean;
  subscribedAt?: Date;
  consentSource?: string;
}) {
  const email = normalizeEmailAddress(input.email);
  if (!email) throw new Error("A valid email address is required.");
  const subscribed = input.subscribedOnCreate ?? true;
  const now = new Date();

  return prisma.emailContact.upsert({
    where: { audience_email: { audience: audience(), email } },
    update: {
      ...(input.userId ? { userId: input.userId } : {}),
      ...(input.name?.trim() ? { name: input.name.trim().slice(0, 191) } : {}),
    },
    create: {
      audience: audience(),
      email,
      userId: input.userId || null,
      name: input.name?.trim().slice(0, 191) || null,
      marketingSubscribed: subscribed,
      subscribedAt: subscribed ? input.subscribedAt ?? now : null,
      unsubscribedAt: subscribed ? null : now,
      consentSource: input.consentSource?.slice(0, 64) || null,
    },
  });
}

export async function syncUserEmailContacts() {
  const users = await prisma.user.findMany({
    where: { email: { not: null } },
    select: { id: true, email: true, name: true, createdAt: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const existingContacts = await prisma.emailContact.findMany({
    where: { audience: audience() },
    select: { email: true },
  });
  const existingEmails = new Set(
    existingContacts.map((contact) => contact.email)
  );

  let created = 0;
  let updated = 0;
  let skipped = 0;
  for (const user of users) {
    const email = normalizeEmailAddress(user.email);
    if (!email) {
      skipped += 1;
      continue;
    }

    await ensureEmailContact({
      email,
      userId: user.id,
      name: user.name,
      subscribedOnCreate: true,
      subscribedAt: user.createdAt,
      consentSource: "user-account-sync",
    });
    if (existingEmails.has(email)) updated += 1;
    else {
      existingEmails.add(email);
      created += 1;
    }
  }

  return { scanned: users.length, created, updated, skipped };
}

export async function findEmailContact(token: string) {
  if (!/^[a-f0-9-]{36}$/i.test(token.trim())) return null;
  return prisma.emailContact.findFirst({
    where: { audience: audience(), preferenceToken: token.trim() },
  });
}

export async function setMarketingSubscription(
  token: string,
  subscribed: boolean
) {
  const contact = await findEmailContact(token);
  if (!contact) return { status: "not_found" as const };
  if (subscribed && contact.suppressedAt)
    return { status: "suppressed" as const, contact };
  const now = new Date();
  const updated = await prisma.emailContact.update({
    where: { id: contact.id },
    data: {
      marketingSubscribed: subscribed,
      subscribedAt: subscribed
        ? contact.subscribedAt ?? now
        : contact.subscribedAt,
      unsubscribedAt: subscribed ? null : now,
      consentSource: subscribed ? "preferences-page" : "unsubscribe",
    },
  });
  return {
    status: subscribed ? ("subscribed" as const) : ("unsubscribed" as const),
    contact: updated,
  };
}

export async function suppressEmailAddress(input: {
  email: string;
  reason: string;
  details?: string | null;
}) {
  const contact = await ensureEmailContact({
    email: input.email,
    subscribedOnCreate: false,
    consentSource: "delivery-suppression",
  });
  const now = new Date();
  return prisma.emailContact.update({
    where: { id: contact.id },
    data: {
      marketingSubscribed: false,
      unsubscribedAt: contact.unsubscribedAt ?? now,
      suppressedAt: contact.suppressedAt ?? now,
      suppressionReason: input.reason.slice(0, 64),
      suppressionDetails: input.details?.trim().slice(0, 512) || null,
    },
  });
}
