import { NextRequest, NextResponse } from "next/server";

import {
  processDuePlannedEmails,
  resolveEmailBatchLimit,
} from "@/lib/server/email-workflows";

const DEFAULT_BATCH_LIMIT = 50;

function isAuthorized(request: NextRequest): boolean {
  const expectedSecret = process.env.EMAIL_SCHEDULER_SECRET?.trim() ?? "";
  if (!expectedSecret) {
    return false;
  }

  const headerSecret = request.headers.get("x-email-job-secret")?.trim() ?? "";
  if (headerSecret && headerSecret === expectedSecret) {
    return true;
  }

  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return false;
  }

  const token = authHeader.slice("bearer ".length).trim();
  return token === expectedSecret;
}

async function handleRequest(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const queryLimit = request.nextUrl.searchParams.get("limit");
  const limit = resolveEmailBatchLimit(
    queryLimit ?? String(DEFAULT_BATCH_LIMIT)
  );
  const result = await processDuePlannedEmails(limit);

  return NextResponse.json({
    success: true,
    ...result,
  });
}

export async function GET(request: NextRequest) {
  try {
    return await handleRequest(request);
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process planned emails",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
