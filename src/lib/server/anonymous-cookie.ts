import { randomUUID } from "crypto";

import { NextRequest } from "next/server";

import { ANONYMOUS_COOKIE_NAME } from "@/lib/server/generation-access";

export function resolveAnonymousCookieId(request: NextRequest): {
  cookieId: string;
  shouldSetCookie: boolean;
} {
  const existing = request.cookies.get(ANONYMOUS_COOKIE_NAME)?.value?.trim();
  if (existing) {
    return {
      cookieId: existing,
      shouldSetCookie: false,
    };
  }

  return {
    cookieId: randomUUID(),
    shouldSetCookie: true,
  };
}
