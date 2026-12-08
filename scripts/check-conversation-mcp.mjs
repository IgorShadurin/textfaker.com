import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
const base = process.argv[2] || "http://localhost:3461";
const metadata = await (
  await fetch(base + "/.well-known/oauth-authorization-server")
).json();
assert.equal(metadata.issuer, base);
const cb = "https://claude.ai/api/mcp/auth_callback";
const dcr = await (
  await fetch(base + "/oauth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ redirect_uris: [cb] }),
  })
).json();
const v = randomBytes(32).toString("base64url");
const q = new URLSearchParams({
  client_id: dcr.client_id,
  redirect_uri: cb,
  state: "smoke",
  resource: base + "/mcp",
  response_type: "code",
  scope: "conversation.export",
  code_challenge_method: "S256",
  code_challenge: createHash("sha256").update(v).digest("base64url"),
});
const consent = await fetch(base + "/oauth/authorize?" + q);
const cookie = consent.headers
  .getSetCookie()
  .find((s) => s.startsWith("textfaker_anon_id="))
  .split(";")[0];
assert.match(await consent.text(), /Allow connection/);
const allow = await fetch(base + "/oauth/authorize?" + q, {
  method: "POST",
  headers: { cookie, origin: base },
  body: new URLSearchParams({ choice: "allow" }),
  redirect: "manual",
});
assert.equal(allow.status, 303);
const token = await (
  await fetch(base + "/oauth/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: dcr.client_id,
      redirect_uri: cb,
      grant_type: "authorization_code",
      code: new URL(allow.headers.get("location")).searchParams.get("code"),
      code_verifier: v,
    }),
  })
).json();
assert.ok(token.access_token);
async function rpc(method, params) {
  const r = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      authorization: "Bearer " + token.access_token,
      "content-type": "application/json",
      accept: "text/event-stream, application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  assert.equal(r.status, 200);
  const msg = await r.json();
  assert.ok(!msg.error, JSON.stringify(msg.error));
  return msg.result;
}
await rpc("initialize", {
  protocolVersion: "2025-11-25",
  capabilities: {},
  clientInfo: { name: "qa", version: "1" },
});
const tools = await rpc("tools/list", {});
assert.equal(tools.tools.length, 3);
const call = (name, args = {}) => rpc("tools/call", { name, arguments: args });
for (const text of [
  "Наше лето",
  "Best friends",
  "مرحبا بالعالم",
  "ありがとう",
  "👩‍👩‍👧",
]) {
  const result = await call("open_conversation_editor", {
    recipient: "Alex",
    messages: [{ text, direction: "received" }],
  });
  assert.equal(result.structuredContent.messages[0].text, text);
}
const html = await rpc("resources/read", {
  uri: "ui://textfaker/conversation-v1.html",
});
assert.ok(html.contents[0].text.includes('data-site="' + base + '"'));
const exp = { exportId: "1".repeat(64) };
assert.equal(
  (await call("save_conversation_image", exp)).structuredContent.authorized,
  true,
);
assert.equal(
  (await call("save_conversation_image", exp)).structuredContent.authorized,
  true,
);
assert.equal(
  (
    await (
      await fetch(base + "/api/tools/access/status", {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ toolSlug: "fake-text-message" }),
      })
    ).json()
  ).access,
  "needs_login",
);
assert.equal(
  (await call("save_conversation_image", { exportId: "2".repeat(64) }))
    .structuredContent.authorized,
  false,
);
await fetch(base + "/oauth/revoke", {
  method: "POST",
  body: new URLSearchParams({
    client_id: dcr.client_id,
    token: token.refresh_token,
  }),
});
assert.equal(
  (
    await fetch(base + "/mcp", {
      method: "POST",
      headers: { authorization: "Bearer " + token.access_token },
    })
  ).status,
  401,
);
console.log(
  "PASS: HTTP discovery, consent, OAuth PKCE, MCP initialize/list/read/call, 5 languages, shared quota, retry and revocation.",
);
