import { json, registerClient, scope } from "@/lib/mcp/oauth";
export async function POST(request: Request) {
  const body = await request.text();
  const input =
    body.length < 10000
      ? await Promise.resolve()
          .then(() => JSON.parse(body))
          .catch(() => null)
      : null;
  const client_id = registerClient(input?.redirect_uris);
  if (!client_id) return json({ error: "invalid_redirect_uri" }, 400);
  return json(
    {
      client_id,
      redirect_uris: input.redirect_uris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      scope,
    },
    201,
  );
}
