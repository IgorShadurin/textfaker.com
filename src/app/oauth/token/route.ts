import { exchange, fields, json } from "@/lib/mcp/oauth";
export async function POST(request: Request) {
  const tokens = await exchange(await fields(request));
  return tokens ? json(tokens) : json({ error: "invalid_grant" }, 400);
}
