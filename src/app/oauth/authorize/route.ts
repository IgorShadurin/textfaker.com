import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { ANONYMOUS_COOKIE_NAME } from "@/lib/server/generation-access";
import { resolveAnonymousCookieId } from "@/lib/server/anonymous-cookie";
import { authorization, issuer, issueCode, json } from "@/lib/mcp/oauth";
import { consentPage, escapeHtml } from "@/lib/mcp/consent-page";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const input = authorization(params);
  if (!input) return json({ error: "invalid_request" }, 400);
  const visitor = resolveAnonymousCookieId(request);
  const session = await auth();
  const login =
    "/api/auth/signin?callbackUrl=" +
    encodeURIComponent(issuer + "/oauth/authorize?" + params);
  const identity = session?.user?.id
    ? "your TextFaker account (" +
      escapeHtml(session.user.email || "signed in") +
      ")"
    : "this browser’s guest allowance";
  const response = consentPage(
    "Connect the conversation editor",
    `<p>Allow <strong>${escapeHtml(new URL(input.redirectUri).hostname)}</strong> to check and use ${identity} when you save a conversation image. TextFaker records export counts.</p><form method="post"><button name="choice" value="allow">Allow connection</button> <button name="choice" value="deny">Cancel</button></form>${session?.user?.id ? "" : '<p><a href="' + escapeHtml(login) + '">Sign in to use your TextFaker account</a></p>'}`,
  );
  if (visitor.shouldSetCookie)
    response.cookies.set(ANONYMOUS_COOKIE_NAME, visitor.cookieId, {
      httpOnly: true,
      sameSite: "lax",
      secure: issuer.startsWith("https:"),
      path: "/",
      maxAge: 31536000,
    });
  return response;
}

export async function POST(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const input = authorization(params);
  const cookie = request.cookies.get(ANONYMOUS_COOKIE_NAME)?.value;
  if (!input || !cookie || request.headers.get("origin") !== issuer)
    return json({ error: "invalid_request" }, 400);
  const dest = new URL(input.redirectUri);
  if ((await request.formData()).get("choice") === "allow") {
    dest.searchParams.set(
      "code",
      await issueCode(input, cookie, (await auth())?.user?.id ?? null),
    );
  } else dest.searchParams.set("error", "access_denied");
  dest.searchParams.set("iss", issuer);
  if (params.has("state")) dest.searchParams.set("state", params.get("state")!);
  return NextResponse.redirect(dest, {
    status: 303,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
