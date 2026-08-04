import { NextRequest, NextResponse } from "next/server";

import { recordPostalWebhook, verifyPostalWebhook } from "@/lib/server/postal";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!process.env.POSTAL_WEBHOOK_PUBLIC_KEY?.trim()) {
    return NextResponse.json(
      { success: false, error: "Postal webhook public key is not configured" },
      { status: 500 }
    );
  }
  const rawBody = await request.text();
  const envelope = verifyPostalWebhook(rawBody, request.headers);
  if (!envelope)
    return NextResponse.json(
      { success: false, error: "Invalid Postal webhook signature" },
      { status: 403 }
    );
  const result = await recordPostalWebhook(envelope);
  return NextResponse.json({ success: true, ...result });
}
