import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { ANONYMOUS_COOKIE_NAME } from "@/lib/server/generation-access";
import { consentPage, escapeHtml } from "@/lib/mcp/consent-page";
import { issuer, json } from "@/lib/mcp/oauth";
import { prisma } from "@/lib/prisma";

async function owned(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const cookie = request.cookies.get(ANONYMOUS_COOKIE_NAME)?.value;
  const userId = (await auth())?.user?.id;
  if (!id || (!cookie && !userId)) return null;
  // A guest connection belongs to this browser. Once linked, require its owner.
  const grant = await prisma.mcpGrant.findFirst({
    where: {
      id,
      OR: [
        ...(cookie ? [{ anonymousCookieId: cookie, userId: null }] : []),
        ...(userId ? [{ userId }] : []),
      ],
    },
  });
  return grant && { grant, userId };
}
export async function GET(request: NextRequest) {
  const owner = await owned(request);
  if (!owner)
    return consentPage(
      "Connection unavailable",
      "<p>Open this page from the browser you connected, or sign in to its TextFaker account.</p>",
    );
  const login =
    "/api/auth/signin?callbackUrl=" +
    encodeURIComponent(
      issuer + request.nextUrl.pathname + request.nextUrl.search,
    );
  const link = owner.grant.userId
    ? "<p>Your TextFaker account is connected. <a href='/chat#access'>Manage export access</a></p>"
    : owner.userId
      ? '<button name="action" value="link">Use my signed-in account</button>'
      : '<p><a href="' + escapeHtml(login) + '">Sign in with Google</a></p>';
  return consentPage(
    "Manage connection",
    `<p>Connected to ${escapeHtml(new URL(owner.grant.redirectUri).hostname)}.</p><form method="post">${link} <button name="action" value="revoke">Disconnect</button></form>`,
  );
}
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== issuer)
    return json({ error: "invalid_request" }, 403);
  const owner = await owned(request);
  if (!owner) return json({ error: "unknown_connection" }, 404);
  const action = (await request.formData()).get("action");
  const where = {
    id: owner.grant.id,
    userId: owner.grant.userId,
    anonymousCookieId: owner.grant.anonymousCookieId,
  };
  if (action === "revoke") {
    await prisma.mcpGrant.deleteMany({ where });
    return consentPage("Disconnected", "<p>You can close this tab.</p>");
  }
  if (action !== "link" || !owner.userId || owner.grant.userId)
    return json({ error: "invalid_request" }, 400);
  await prisma.mcpGrant.updateMany({ where, data: { userId: owner.userId } });
  return NextResponse.redirect(
    issuer + request.nextUrl.pathname + request.nextUrl.search,
    303,
  );
}
