import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const issuer = new URL(
  process.env.NEXTAUTH_URL || "https://textfaker.com",
).origin;
export const resource = issuer + "/mcp";
export const scope = "conversation.export";
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");

// Registration is limited to the two clients the product supports. Public client
// IDs bind the exact registered callback set; PKCE authenticates the exchange.
function permittedCallback(raw: string) {
  try {
    const url = new URL(raw);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hash
    )
      return false;
    if (url.search) return false;
    return (
      (url.hostname === "chatgpt.com" &&
        (url.pathname === "/connector_platform_oauth_redirect" ||
          /^\/connector\/oauth\/[A-Za-z0-9_-]+$/.test(url.pathname))) ||
      (url.hostname === "claude.ai" &&
        url.pathname === "/api/mcp/auth_callback") ||
      raw === "https://platform.openai.com/apps-manage/oauth"
    );
  } catch {
    return false;
  }
}

export function registerClient(redirects: unknown) {
  if (
    !Array.isArray(redirects) ||
    !redirects.length ||
    redirects.length > 8 ||
    redirects.some(
      (uri) =>
        typeof uri !== "string" || uri.length > 512 || !permittedCallback(uri),
    )
  )
    return null;
  return "tf_" + Buffer.from(JSON.stringify(redirects)).toString("base64url");
}

export function authorization(params: URLSearchParams) {
  const clientId = params.get("client_id") || "";
  const redirectUri = params.get("redirect_uri") || "";
  const challenge = params.get("code_challenge") || "";
  if (clientId.length > 6000 || !clientId.startsWith("tf_")) return null;
  try {
    const redirects = JSON.parse(
      Buffer.from(clientId.slice(3), "base64url").toString(),
    );
    if (
      registerClient(redirects) !== clientId ||
      !redirects.includes(redirectUri)
    )
      return null;
  } catch {
    return null;
  }
  if (
    params.get("response_type") !== "code" ||
    params.get("code_challenge_method") !== "S256" ||
    !/^[\w-]{43}$/.test(challenge) ||
    (params.has("resource") && params.get("resource") !== resource) ||
    (params.get("scope") && params.get("scope") !== scope)
  )
    return null;
  return { clientId, redirectUri, challenge };
}

export async function issueCode(
  request: NonNullable<ReturnType<typeof authorization>>,
  anonymousCookieId: string,
  userId: string | null,
) {
  const code = secret();
  const expires = new Date(Date.now() + 300_000);
  await prisma.$transaction([
    prisma.mcpGrant.deleteMany({ where: { expires: { lt: new Date() } } }),
    prisma.mcpGrant.create({
      data: {
        ...request,
        anonymousCookieId,
        userId,
        codeHash: hash(code),
        accessExpires: expires,
        expires,
      },
    }),
  ]);
  return code;
}

export async function exchange(params: URLSearchParams) {
  const clientId = params.get("client_id");
  if (
    !clientId ||
    (params.has("resource") && params.get("resource") !== resource)
  )
    return null;
  const type = params.get("grant_type");
  const expires = { gt: new Date() };
  let where;
  if (type === "authorization_code") {
    const verifier = params.get("code_verifier") || "";
    if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || !params.get("code"))
      return null;
    where = {
      clientId,
      expires,
      codeHash: hash(params.get("code")!),
      challenge: hash(verifier),
      redirectUri: params.get("redirect_uri") || "",
    };
  } else if (type === "refresh_token" && params.get("refresh_token")) {
    where = {
      clientId,
      expires,
      refreshHash: hash(params.get("refresh_token")!),
    };
  } else return null;
  const access = secret(),
    refresh = secret();
  const changed = await prisma.mcpGrant.updateMany({
    where,
    data: {
      codeHash: null,
      accessHash: hash(access),
      refreshHash: hash(refresh),
      accessExpires: new Date(Date.now() + 3600_000),
      expires: new Date(Date.now() + 30 * 86400_000),
    },
  });
  return changed.count === 1
    ? {
        access_token: access,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: refresh,
        scope,
      }
    : null;
}

export function getGrant(header: string | null) {
  const token = /^Bearer ([\w-]{43})$/i.exec(header || "")?.[1];
  if (!token) return null;
  return prisma.mcpGrant.findFirst({
    where: { accessHash: hash(token), accessExpires: { gt: new Date() } },
    select: { id: true, userId: true, anonymousCookieId: true },
  });
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
export async function fields(request: Request) {
  const body = await request.text();
  return new URLSearchParams(body.length < 16000 ? body : "");
}
