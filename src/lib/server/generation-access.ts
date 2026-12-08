import { createHash } from "node:crypto";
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

export async function getToolAccessSnapshot(input: {
  userId: string | null;
  anonymousCookieId: string;
  toolSlug: string;
}): Promise<GenerationAccessSnapshot> {
  assertKnownToolSlug(input.toolSlug);

  const anonymousVisitor = await ensureAnonymousVisitor(
    input.anonymousCookieId,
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

type ToolUse = {
  userId: string | null;
  anonymousCookieId: string;
  toolSlug: string;
  exportId?: string;
};

export async function consumeToolUse(input: ToolUse) {
  const { toolSlug, userId, anonymousCookieId } = input;
  assertKnownToolSlug(toolSlug);
  const exportKey = input.exportId
    ? createHash("sha256")
        .update(
          JSON.stringify([
            userId ? "user" : "guest",
            userId || anonymousCookieId,
            toolSlug,
            input.exportId,
          ]),
        )
        .digest("hex")
    : null;
  return prisma.$transaction(async (tx) => {
    const visitor = await tx.anonymousVisitor.upsert({
      where: { cookieId: anonymousCookieId },
      create: { cookieId: anonymousCookieId },
      update: { updatedAt: new Date() },
      select: { id: true },
    });
    const owner = userId
      ? await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { hasLifetimeAccess: true },
        })
      : null;
    const usage = userId
      ? await tx.userToolUsage.upsert({
          where: { userId_toolSlug: { userId, toolSlug } },
          update: {},
          create: { userId, toolSlug },
        })
      : await tx.anonymousToolUsage.upsert({
          where: {
            anonymousVisitorId_toolSlug: {
              anonymousVisitorId: visitor.id,
              toolSlug,
            },
          },
          update: {},
          create: { anonymousVisitorId: visitor.id, toolSlug },
        });
    const snapshotAt = (count: number) =>
      buildSnapshot({
        toolSlug,
        isAuthenticated: Boolean(userId),
        anonymousToolUseCount: userId ? 0 : count,
        userToolUseCount: userId ? count : 0,
        hasLifetimeAccess: owner?.hasLifetimeAccess ?? false,
      });
    const snapshot = snapshotAt(usage.useCount);
    if (
      exportKey &&
      (await tx.generationEvent.findUnique({
        where: { exportKey },
        select: { id: true },
      }))
    )
      return { authorized: true, snapshot };
    if (snapshot.access !== "allowed") return { authorized: false, snapshot };
    const increment = { increment: 1 };
    if (userId) {
      await tx.userToolUsage.update({
        where: { id: usage.id },
        data: { useCount: increment },
      });
      if (toolSlug === TEXT_MESSAGE_GENERATOR_TOOL_SLUG)
        await tx.user.update({
          where: { id: userId },
          data: { generationCount: increment },
        });
    } else {
      await tx.anonymousToolUsage.update({
        where: { id: usage.id },
        data: { useCount: increment },
      });
      if (toolSlug === TEXT_MESSAGE_GENERATOR_TOOL_SLUG)
        await tx.anonymousVisitor.update({
          where: { id: visitor.id },
          data: { generationCount: increment },
        });
    }
    await tx.generationEvent.create({
      data: {
        actorType: userId
          ? GenerationActorType.USER
          : GenerationActorType.ANONYMOUS,
        toolSlug,
        userId,
        anonymousVisitorId: userId ? null : visitor.id,
        totalCountAfter: usage.useCount + 1,
        exportKey,
      },
    });
    return { authorized: true, snapshot: snapshotAt(usage.useCount + 1) };
  });
}
export async function recordToolUse(input: ToolUse) {
  return (await consumeToolUse(input)).snapshot;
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
