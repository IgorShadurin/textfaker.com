import { recordRegistration } from "@/lib/server/registration-counter";
import type { Adapter } from "next-auth/adapters";
import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";

import { prisma } from "@/lib/prisma";
import {
  queueUser24HourFollowUpEmail,
  sendUserWelcomeEmail,
} from "@/lib/server/email-workflows";
import { ensureEmailContact } from "@/lib/server/email-contacts";
import { sendTelegramNewUserRegistrationNotification } from "@/lib/server/telegram-notifications";

const isProduction = process.env.NODE_ENV === "production";

function normalizeSiteUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return null;
  }
}

const inferredAuthUrl =
  normalizeSiteUrl(process.env.NEXTAUTH_URL ?? "") ??
  normalizeSiteUrl(process.env.AUTH_URL ?? "") ??
  normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL ?? "");

if (inferredAuthUrl) {
  process.env.NEXTAUTH_URL ??= inferredAuthUrl;
  process.env.AUTH_URL ??= inferredAuthUrl;
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  secret: process.env.AUTH_SECRET,
  useSecureCookies: isProduction,
  session: {
    strategy: "database",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID ?? "textfaker-dev-google-id",
      clientSecret:
        process.env.AUTH_GOOGLE_SECRET ?? "textfaker-dev-google-secret",
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        if (typeof user.hasLifetimeAccess === "boolean") {
          session.user.hasLifetimeAccess = user.hasLifetimeAccess;
        } else {
          const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { hasLifetimeAccess: true },
          });
          session.user.hasLifetimeAccess = dbUser?.hasLifetimeAccess ?? false;
        }
      }

      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) {
        return;
      }

      if (user.email) {
        await ensureEmailContact({
          email: user.email,
          userId: user.id,
          name: user.name,
          subscribedOnCreate: true,
          consentSource: "user-registration",
        }).catch((error) => {
          console.error("[auth] Failed to create email contact", error);
        });
      }

      const dailyRegistrationCount = await recordRegistration(user.id);
      await sendTelegramNewUserRegistrationNotification({
        dailyRegistrationCount,
        userId: user.id,
        email: user.email,
        name: user.name,
      });

      const [welcomeResult, followUpResult] = await Promise.allSettled([
        sendUserWelcomeEmail({
          userId: user.id,
          email: user.email,
          name: user.name,
        }),
        queueUser24HourFollowUpEmail({
          userId: user.id,
          email: user.email,
          name: user.name,
        }),
      ]);

      if (welcomeResult.status === "rejected") {
        console.error(
          "[auth] Failed to send welcome email",
          welcomeResult.reason
        );
      }

      if (followUpResult.status === "rejected") {
        console.error(
          "[auth] Failed to queue 24h follow-up email",
          followUpResult.reason
        );
      }
    },
  },
};

export function auth() {
  return getServerSession(authOptions);
}
