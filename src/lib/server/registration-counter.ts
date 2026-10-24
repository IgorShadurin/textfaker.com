import { prisma } from "@/lib/prisma";

export function registrationDay(date: Date): string {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function registrationMilestoneMessage(site: string, count: number | null): string | null {
  if (count === null || count < 10 || count % 10 !== 0) return null;
  return `[${site}] 👤 ${count} Users Registered`;
}

/** Insert first to acquire SQLite's write lock before counting. No network I/O
 * inside the transaction. IDs survive account deletion and suppress retries. */
export async function recordRegistration(userId: string): Promise<number | null> {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true } });
    if (!user) return null;
    const day = registrationDay(user.createdAt);
    return await prisma.$transaction(async (tx) => {
      await tx.registrationNotificationEvent.create({ data: { userId, day } });
      return tx.registrationNotificationEvent.count({ where: { day } });
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return null;
    // Notification bookkeeping must never prevent sign-in.
    console.error("[telegram-registration] counter failed");
    return null;
  }
}
