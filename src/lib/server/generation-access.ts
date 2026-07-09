import { GenerationActorType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  TEXT_MESSAGE_GENERATOR_TOOL_SLUG,
  isToolAccessSlug,
} from "@/lib/tools";

export const ANONYMOUS_COOKIE_NAME = "textfaker_anon_id";
export const ANONYMOUS_FREE_GENERATION_LIMIT = 1;
export const USER_FREE_GENERATION_LIMIT = 1;

export type GenerationAccess = "allowed" | "needs_login" | "needs_payment";

export interface GenerationAccessSnapshot {
  access: GenerationAccess;
  toolSlug: string;
  isAuthenticated: boolean;
  anonymousGenerationCount: number;
  userGenerationCount: number;
  anonymousToolUseCount: number;
  userToolUseCount: number;
  hasLifetimeAccess: boolean;
  anonymousFreeLimit: number;
  userFreeLimit: number;
}

function assertKnownToolSlug(toolSlug: string) {
  if (!isToolAccessSlug(toolSlug)) {
    throw new Error(`Unknown tool slug: ${toolSlug}`);
  }
}

function buildSnapshot(input: {
  toolSlug: string;
  isAuthenticated: boolean;
  anonymousToolUseCount: number;
  userToolUseCount: number;
  hasLifetimeAccess: boolean;
}): GenerationAccessSnapshot {
  const {
    toolSlug,
    isAuthenticated,
    anonymousToolUseCount,
    userToolUseCount,
    hasLifetimeAccess,
  } = input;

  if (!isAuthenticated) {
    return {
      access:
        anonymousToolUseCount < ANONYMOUS_FREE_GENERATION_LIMIT
          ? "allowed"
          : "needs_login",
      toolSlug,
      isAuthenticated,
      anonymousGenerationCount: anonymousToolUseCount,
      userGenerationCount: userToolUseCount,
      anonymousToolUseCount,
      userToolUseCount,
      hasLifetimeAccess,
      anonymousFreeLimit: ANONYMOUS_FREE_GENERATION_LIMIT,
      userFreeLimit: USER_FREE_GENERATION_LIMIT,
    };
  }

  if (hasLifetimeAccess) {
    return {
      access: "allowed",
      toolSlug,
      isAuthenticated,
      anonymousGenerationCount: anonymousToolUseCount,
      userGenerationCount: userToolUseCount,
      anonymousToolUseCount,
      userToolUseCount,
      hasLifetimeAccess,
      anonymousFreeLimit: ANONYMOUS_FREE_GENERATION_LIMIT,
      userFreeLimit: USER_FREE_GENERATION_LIMIT,
    };
  }

  return {
    access:
      userToolUseCount < USER_FREE_GENERATION_LIMIT
        ? "allowed"
        : "needs_payment",
    toolSlug,
    isAuthenticated,
    anonymousGenerationCount: anonymousToolUseCount,
    userGenerationCount: userToolUseCount,
    anonymousToolUseCount,
    userToolUseCount,
    hasLifetimeAccess,
    anonymousFreeLimit: ANONYMOUS_FREE_GENERATION_LIMIT,
    userFreeLimit: USER_FREE_GENERATION_LIMIT,
  };
}

export async function ensureAnonymousVisitor(cookieId: string) {
  return prisma.anonymousVisitor.upsert({
    where: { cookieId },
    update: {
      updatedAt: new Date(),
    },
    create: {
      cookieId,
    },
    select: {
      id: true,
      generationCount: true,
    },
  });
}

async function ensureAnonymousToolUsage(input: {
  anonymousVisitorId: string;
  toolSlug: string;
}) {
  return prisma.anonymousToolUsage.upsert({
    where: {
      anonymousVisitorId_toolSlug: {
        anonymousVisitorId: input.anonymousVisitorId,
        toolSlug: input.toolSlug,
      },
    },
    update: {
      updatedAt: new Date(),
    },
    create: {
      anonymousVisitorId: input.anonymousVisitorId,
      toolSlug: input.toolSlug,
    },
    select: {
      id: true,
      useCount: true,
    },
  });
}

async function ensureUserToolUsage(input: {
  userId: string;
  toolSlug: string;
}) {
  return prisma.userToolUsage.upsert({
    where: {
      userId_toolSlug: {
        userId: input.userId,
        toolSlug: input.toolSlug,
      },
    },
    update: {
      updatedAt: new Date(),
    },
    create: {
      userId: input.userId,
      toolSlug: input.toolSlug,
    },
    select: {
      id: true,
      useCount: true,
    },
  });
}

export async function getToolAccessSnapshot(input: {
  userId: string | null;
  anonymousCookieId: string;
  toolSlug: string;
}): Promise<GenerationAccessSnapshot> {
  assertKnownToolSlug(input.toolSlug);

  const anonymousVisitor = await ensureAnonymousVisitor(
    input.anonymousCookieId
  );

  const [anonymousToolUsage, user] = await Promise.all([
    ensureAnonymousToolUsage({
      anonymousVisitorId: anonymousVisitor.id,
      toolSlug: input.toolSlug,
    }),
    input.userId
      ? prisma.user.findUnique({
          where: { id: input.userId },
          select: {
            hasLifetimeAccess: true,
            toolUsages: {
              where: { toolSlug: input.toolSlug },
              select: { useCount: true },
              take: 1,
            },
          },
        })
      : Promise.resolve(null),
  ]);

  return buildSnapshot({
    toolSlug: input.toolSlug,
    isAuthenticated: Boolean(input.userId),
    anonymousToolUseCount: anonymousToolUsage.useCount,
    userToolUseCount: user?.toolUsages[0]?.useCount ?? 0,
    hasLifetimeAccess: user?.hasLifetimeAccess ?? false,
  });
}

export async function recordToolUse(input: {
  userId: string | null;
  anonymousCookieId: string;
  toolSlug: string;
}): Promise<GenerationAccessSnapshot> {
  assertKnownToolSlug(input.toolSlug);

  if (input.userId) {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: {
        hasLifetimeAccess: true,
        toolUsages: {
          where: { toolSlug: input.toolSlug },
          select: { useCount: true },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error("Authenticated user is missing in database");
    }

    const currentUseCount = user.toolUsages[0]?.useCount ?? 0;

    if (
      !user.hasLifetimeAccess &&
      currentUseCount >= USER_FREE_GENERATION_LIMIT
    ) {
      return buildSnapshot({
        toolSlug: input.toolSlug,
        isAuthenticated: true,
        anonymousToolUseCount: 0,
        userToolUseCount: currentUseCount,
        hasLifetimeAccess: false,
      });
    }

    const updatedUserToolUsage = await prisma.$transaction(async (tx) => {
      const updated = await tx.userToolUsage.upsert({
        where: {
          userId_toolSlug: {
            userId: input.userId!,
            toolSlug: input.toolSlug,
          },
        },
        update: {
          useCount: {
            increment: 1,
          },
        },
        create: {
          userId: input.userId!,
          toolSlug: input.toolSlug,
          useCount: 1,
        },
        select: {
          useCount: true,
        },
      });

      if (input.toolSlug === TEXT_MESSAGE_GENERATOR_TOOL_SLUG) {
        await tx.user.update({
          where: { id: input.userId! },
          data: {
            generationCount: {
              increment: 1,
            },
          },
        });
      }

      await tx.generationEvent.create({
        data: {
          actorType: GenerationActorType.USER,
          toolSlug: input.toolSlug,
          userId: input.userId,
          totalCountAfter: updated.useCount,
        },
      });

      return updated;
    });

    return buildSnapshot({
      toolSlug: input.toolSlug,
      isAuthenticated: true,
      anonymousToolUseCount: 0,
      userToolUseCount: updatedUserToolUsage.useCount,
      hasLifetimeAccess: user.hasLifetimeAccess,
    });
  }

  const anonymousVisitor = await ensureAnonymousVisitor(
    input.anonymousCookieId
  );
  const anonymousToolUsage = await ensureAnonymousToolUsage({
    anonymousVisitorId: anonymousVisitor.id,
    toolSlug: input.toolSlug,
  });

  if (anonymousToolUsage.useCount >= ANONYMOUS_FREE_GENERATION_LIMIT) {
    return buildSnapshot({
      toolSlug: input.toolSlug,
      isAuthenticated: false,
      anonymousToolUseCount: anonymousToolUsage.useCount,
      userToolUseCount: 0,
      hasLifetimeAccess: false,
    });
  }

  const updatedAnonymousToolUsage = await prisma.$transaction(async (tx) => {
    const updated = await tx.anonymousToolUsage.update({
      where: {
        anonymousVisitorId_toolSlug: {
          anonymousVisitorId: anonymousVisitor.id,
          toolSlug: input.toolSlug,
        },
      },
      data: {
        useCount: {
          increment: 1,
        },
      },
      select: {
        useCount: true,
      },
    });

    if (input.toolSlug === TEXT_MESSAGE_GENERATOR_TOOL_SLUG) {
      await tx.anonymousVisitor.update({
        where: {
          id: anonymousVisitor.id,
        },
        data: {
          generationCount: {
            increment: 1,
          },
        },
      });
    }

    await tx.generationEvent.create({
      data: {
        actorType: GenerationActorType.ANONYMOUS,
        toolSlug: input.toolSlug,
        anonymousVisitorId: anonymousVisitor.id,
        totalCountAfter: updated.useCount,
      },
    });

    return updated;
  });

  return buildSnapshot({
    toolSlug: input.toolSlug,
    isAuthenticated: false,
    anonymousToolUseCount: updatedAnonymousToolUsage.useCount,
    userToolUseCount: 0,
    hasLifetimeAccess: false,
  });
}

export async function getGenerationAccessSnapshot(input: {
  userId: string | null;
  anonymousCookieId: string;
}): Promise<GenerationAccessSnapshot> {
  return getToolAccessSnapshot({
    ...input,
    toolSlug: TEXT_MESSAGE_GENERATOR_TOOL_SLUG,
  });
}

export async function recordGeneration(input: {
  userId: string | null;
  anonymousCookieId: string;
}): Promise<GenerationAccessSnapshot> {
  return recordToolUse({
    ...input,
    toolSlug: TEXT_MESSAGE_GENERATOR_TOOL_SLUG,
  });
}
