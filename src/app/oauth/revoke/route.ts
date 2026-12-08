import { fields, hash, json } from "@/lib/mcp/oauth";
import { prisma } from "@/lib/prisma";
export async function POST(request: Request) {
  const params = await fields(request);
  const digest = hash(params.get("token") || "");
  await prisma.mcpGrant.deleteMany({
    where: {
      clientId: params.get("client_id") || "",
      OR: [{ refreshHash: digest }, { accessHash: digest }],
    },
  });
  return json({});
}
