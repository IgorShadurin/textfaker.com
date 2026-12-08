import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { getGrant, issuer, scope } from "@/lib/mcp/oauth";
import {
  consumeToolUse,
  getGenerationAccessSnapshot,
} from "@/lib/server/generation-access";
import { TEXT_MESSAGE_GENERATOR_TOOL_SLUG } from "@/lib/tools";

export const runtime = "nodejs";
const uri = "ui://textfaker/conversation-v1.html";
const mimeType = "text/html;profile=mcp-app";
const title = "TextFaker";
const securitySchemes = [{ type: "oauth2", scopes: [scope] }];
const challenge = `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource/mcp", scope="${scope}"`;
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (
    origin &&
    ![
      issuer,
      "https://chatgpt.com",
      "https://claude.ai",
      "https://platform.openai.com",
    ].includes(origin)
  )
    return new Response(null, { status: 403 });
  const grant = await getGrant(request.headers.get("authorization"));
  if (!grant)
    return new Response(null, {
      status: 401,
      headers: { "WWW-Authenticate": challenge },
    });
  const server = new McpServer({
    name: "textfaker",
    version: "1.0.0",
    title,
    websiteUrl: issuer,
    icons: [{ src: issuer + "/bubbles-512.png", mimeType: "image/png" }],
  });
  server.registerResource(
    "Conversation editor",
    uri,
    { mimeType },
    async () => {
      const html = await readFile(
        join(process.cwd(), "public", "conversation-widget", "index.html"),
        "utf8",
      );
      return {
        contents: [
          {
            uri,
            mimeType,
            text: html.replace('data-site=""', 'data-site="' + issuer + '"'),
            _meta: {
              ui: {
                domain: issuer,
                prefersBorder: true,
                csp: {
                  resourceDomains: [issuer],
                  connectDomains: [issuer],
                },
              },
              "openai/widgetDomain": issuer,
              "openai/widgetCSP": {
                resource_domains: [issuer],
                connect_domains: [issuer],
                redirect_domains: [issuer],
              },
            },
          },
        ],
      };
    },
  );
  server.registerTool(
    "open_conversation_editor",
    {
      title: "Design a conversation screenshot",
      description:
        "Open a fictional conversation mockup for the user to edit by hand and export as a PNG. Keep supplied names and dialogue exactly as written. When drafting new dialogue, use the requested language, then the conversation language, with English as the fallback. This tool creates a preview only.",
      inputSchema: {
        recipient: z.string().min(1).max(64),
        messages: z
          .array(
            z.object({
              text: z.string().min(1).max(500),
              direction: z.enum(["sent", "received"]),
              timestamp: z.string().max(24).optional(),
            }),
          )
          .min(1)
          .max(24),
      },
      annotations,
      _meta: {
        securitySchemes,
        ui: { resourceUri: uri },
        "openai/outputTemplate": uri,
        "openai/widgetAccessible": true,
      },
    },
    async ({ recipient, messages }) => ({
      content: [
        {
          type: "text",
          text: "Your conversation preview is ready. Edit the bubbles in the widget, then save the PNG.",
        },
      ],
      structuredContent: { recipient, messages },
      _meta: { manageUrl: issuer + "/oauth/connections?id=" + grant.id },
    }),
  );
  const widgetMeta = {
    securitySchemes,
    ui: { visibility: ["app"] },
    "openai/visibility": "private",
    "openai/widgetAccessible": true,
  };
  server.registerTool(
    "conversation_access",
    {
      title: "Check save access",
      description: "Read the connected visitor’s current save status.",
      inputSchema: {},
      annotations,
      _meta: widgetMeta,
    },
    async () => {
      const snapshot = await getGenerationAccessSnapshot(grant);
      return {
        content: [{ type: "text", text: snapshot.access }],
        structuredContent: {
          access: snapshot.access,
          unlimited: snapshot.hasLifetimeAccess,
        },
      };
    },
  );
  server.registerTool(
    "save_conversation_image",
    {
      title: "Save conversation PNG",
      description:
        "Authorize a user-initiated PNG export, sharing the website allowance. Retrying the same export is safe.",
      inputSchema: { exportId: z.string().regex(/^[a-f0-9]{64}$/) },
      annotations: { ...annotations, readOnlyHint: false },
      _meta: widgetMeta,
    },
    async ({ exportId }) => {
      const result = await consumeToolUse({
        ...grant,
        exportId,
        toolSlug: TEXT_MESSAGE_GENERATOR_TOOL_SLUG,
      });
      return {
        content: [
          {
            type: "text",
            text: result.authorized
              ? "Save authorized"
              : result.snapshot.access,
          },
        ],
        structuredContent: {
          authorized: result.authorized,
          access: result.snapshot.access,
        },
      };
    },
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export function GET() {
  return new Response(null, {
    status: 405,
    headers: { Allow: "POST", "WWW-Authenticate": challenge },
  });
}
