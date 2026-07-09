import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  ANONYMOUS_COOKIE_NAME,
  recordGeneration,
} from "@/lib/server/generation-access";
import { resolveAnonymousCookieId } from "@/lib/server/anonymous-cookie";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const resolvedCookie = resolveAnonymousCookieId(request);
    const snapshot = await recordGeneration({
      userId: session?.user?.id ?? null,
      anonymousCookieId: resolvedCookie.cookieId,
    });

    const response = NextResponse.json({
      success: true,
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
    console.error("Failed to record generation:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to record generation",
      },
      { status: 500 }
    );
  }
}
