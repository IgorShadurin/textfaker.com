import { issuer, resource, scope, json } from "@/lib/mcp/oauth";
export function GET() {
  return json({
    resource,
    resource_name: "TextFaker",
    authorization_servers: [issuer],
    scopes_supported: [scope],
    bearer_methods_supported: ["header"],
  });
}
