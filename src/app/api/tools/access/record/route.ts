import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  ANONYMOUS_COOKIE_NAME,
  consumeToolUse,
} from "@/lib/server/generation-access";
import { resolveAnonymousCookieId } from "@/lib/server/anonymous-cookie";
import { isToolAccessSlug } from "@/lib/tools";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

async function readToolSlug(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    toolSlug?: unknown;
  } | null;

  return typeof body?.toolSlug === "string" ? body.toolSlug.trim() : "";
}

export async function POST(request: NextRequest) {
  try {
    const toolSlug = await readToolSlug(request);

    if (!isToolAccessSlug(toolSlug)) {
      return NextResponse.json(
        { success: false, error: "Unknown tool slug" },
        { status: 400 },
      );
    }

    const session = await auth();
    const resolvedCookie = resolveAnonymousCookieId(request);
    const exportId = request.headers.get("idempotency-key") ?? undefined;
    if (exportId && !/^[a-f0-9]{64}$/.test(exportId))
      return NextResponse.json({ error: "Invalid export ID" }, { status: 400 });
    const { snapshot, authorized } = await consumeToolUse({
      userId: session?.user?.id ?? null,
      anonymousCookieId: resolvedCookie.cookieId,
      toolSlug,
      exportId,
    });

    const response = NextResponse.json({
      success: true,
      authorized,
      ...snapshot,
    });

    if (resolvedCookie.shouldSetCookie) {
      response.cookies.set(ANONYMOUS_COOKIE_NAME, resolvedCookie.cookieId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_IN_SECONDS,
      });
    }

    return response;
  } catch (error) {
    console.error("Failed to record tool use:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to record tool use",
      },
      { status: 500 },
    );
  }
}
