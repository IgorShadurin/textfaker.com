import { NextRequest, NextResponse } from "next/server";

import { extractLatestEmailReply } from "@/lib/server/email-reply-parser";
import { getResendClient } from "@/lib/server/resend";
import { sendTelegramInboundEmailNotification } from "@/lib/server/telegram-notifications";

type ResendEmailReceivedEvent = {
  type: "email.received";
  data?: {
    email_id?: string;
    from?: string;
    to?: string[];
    subject?: string;
    created_at?: string;
    text?: string;
    html?: string;
  };
};

type ResendReceivedEmail = {
  from?: string;
  to?: string[];
  subject?: string;
  text?: string | null;
  html?: string | null;
  created_at?: string;
  raw?: {
    download_url?: string | null;
    expires_at?: string | null;
  } | null;
};

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|blockquote|h[1-6])>/gi, "\n")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ");
}

function toSnippet(input: {
  text?: string | null;
  html?: string | null;
}): string {
  const rawBody = input.text?.trim()
    ? input.text
    : input.html?.trim()
    ? stripHtml(input.html)
    : "";
  const latestReply = extractLatestEmailReply(rawBody || "");
  return normalizeWhitespace(latestReply).slice(0, 900);
}

function decodeQuotedPrintable(input: string): string {
  const softLineBreaksRemoved = input.replace(/=\r?\n/g, "");
  const bytes: number[] = [];

  for (let i = 0; i < softLineBreaksRemoved.length; i += 1) {
    const char = softLineBreaksRemoved[i];
    const maybeHex = softLineBreaksRemoved.slice(i + 1, i + 3);

    if (char === "=" && /^[0-9A-Fa-f]{2}$/.test(maybeHex)) {
      bytes.push(Number.parseInt(maybeHex, 16));
      i += 2;
      continue;
    }

    bytes.push(char.charCodeAt(0));
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(
    Uint8Array.from(bytes)
  );
}

function decodeBodyByTransferEncoding(
  body: string,
  transferEncoding: string
): string {
  const encoding = transferEncoding.trim().toLowerCase();

  if (encoding.includes("quoted-printable")) {
    return decodeQuotedPrintable(body);
  }

  if (encoding.includes("base64")) {
    try {
      const compact = body.replace(/\s+/g, "");
      return Buffer.from(compact, "base64").toString("utf8");
    } catch {
      return body;
    }
  }

  return body;
}

function extractRawMimeBodies(rawMime: string): {
  text: string | null;
  html: string | null;
} {
  const normalized = rawMime.replace(/\r\n/g, "\n");
  const plainParts: string[] = [];
  const htmlParts: string[] = [];

  const partRegex =
    /Content-Type:\s*(text\/plain|text\/html)[^\n]*\n([\s\S]*?)\n\n([\s\S]*?)(?=\n--[^\n]+|$)/gi;

  let match: RegExpExecArray | null = partRegex.exec(normalized);
  while (match) {
    const contentType = match[1].toLowerCase();
    const headersBlock = match[2];
    const bodyBlock = match[3];
    const transferEncoding =
      headersBlock.match(/Content-Transfer-Encoding:\s*([^\n]+)/i)?.[1] ??
      "7bit";
    const decodedBody = decodeBodyByTransferEncoding(
      bodyBlock,
      transferEncoding
    ).trim();

    if (decodedBody) {
      if (contentType === "text/plain") {
        plainParts.push(decodedBody);
      } else {
        htmlParts.push(decodedBody);
      }
    }

    match = partRegex.exec(normalized);
  }

  if (plainParts.length === 0 && htmlParts.length === 0) {
    const separatorIndex = normalized.indexOf("\n\n");
    if (separatorIndex !== -1) {
      const topHeaders = normalized.slice(0, separatorIndex);
      const topBody = normalized.slice(separatorIndex + 2);
      const topContentType = topHeaders
        .match(/Content-Type:\s*([^\n;]+)/i)?.[1]
        ?.toLowerCase();

      if (topContentType === "text/plain" || topContentType === "text/html") {
        const transferEncoding =
          topHeaders.match(/Content-Transfer-Encoding:\s*([^\n]+)/i)?.[1] ??
          "7bit";
        const decodedTopBody = decodeBodyByTransferEncoding(
          topBody,
          transferEncoding
        ).trim();

        if (decodedTopBody) {
          if (topContentType === "text/plain") {
            plainParts.push(decodedTopBody);
          } else {
            htmlParts.push(decodedTopBody);
          }
        }
      }
    }
  }

  return {
    text: plainParts.join("\n\n").trim() || null,
    html: htmlParts.join("\n\n").trim() || null,
  };
}

async function readRawMimeBodies(downloadUrl: string): Promise<{
  text: string | null;
  html: string | null;
} | null> {
  try {
    const response = await fetch(downloadUrl, { cache: "no-store" });
    if (!response.ok) {
      return null;
    }

    const rawMime = await response.text();
    return extractRawMimeBodies(rawMime);
  } catch {
    return null;
  }
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

async function fetchReceivedEmailWithRetry(input: {
  emailId: string;
  resend: ReturnType<typeof getResendClient>;
}): Promise<{
  email: ResendReceivedEmail | null;
  errorMessage: string | null;
}> {
  const retryDelaysMs = [0, 500, 1200];
  let lastErrorMessage: string | null = null;

  for (const delayMs of retryDelaysMs) {
    if (delayMs > 0) {
      await sleep(delayMs);
    }

    const { data, error } = await input.resend.emails.receiving.get(
      input.emailId
    );
    if (data) {
      return {
        email: data as ResendReceivedEmail,
        errorMessage: null,
      };
    }

    lastErrorMessage = error?.message ?? "No data returned";
  }

  return {
    email: null,
    errorMessage: lastErrorMessage,
  };
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim() ?? "";
  if (!webhookSecret) {
    return NextResponse.json(
      {
        success: false,
        error: "RESEND_WEBHOOK_SECRET is not configured",
      },
      { status: 500 }
    );
  }

  const payload = await request.text();
  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      {
        success: false,
        error: "Missing webhook signature headers",
      },
      { status: 400 }
    );
  }

  const resend = getResendClient();

  let event: ResendEmailReceivedEvent;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: svixId,
        timestamp: svixTimestamp,
        signature: svixSignature,
      },
      webhookSecret,
    }) as ResendEmailReceivedEvent;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid webhook signature",
        details: String(error),
      },
      { status: 400 }
    );
  }

  if (event.type !== "email.received") {
    return NextResponse.json({ success: true, ignored: true });
  }

  const emailId = event.data?.email_id?.trim() ?? "";
  if (!emailId) {
    return NextResponse.json(
      { success: false, error: "Missing email_id in payload" },
      { status: 400 }
    );
  }

  const fetchResult = await fetchReceivedEmailWithRetry({
    emailId,
    resend,
  });

  if (!fetchResult.email) {
    console.error(
      "[resend-webhook] Failed to retrieve inbound email body from Resend API",
      {
        emailId,
        details: fetchResult.errorMessage,
      }
    );
  }

  const receivedEmail = fetchResult.email;

  const recipients = Array.isArray(receivedEmail?.to) ? receivedEmail.to : [];
  const fallbackRecipients = Array.isArray(event.data?.to) ? event.data.to : [];
  const rawDownloadUrl = receivedEmail?.raw?.download_url?.trim() ?? "";

  const apiSnippet = toSnippet({
    text: receivedEmail?.text ?? event.data?.text ?? null,
    html: receivedEmail?.html ?? event.data?.html ?? null,
  });

  let rawMimeSnippet = "";
  if (!apiSnippet && rawDownloadUrl) {
    const rawBodies = await readRawMimeBodies(rawDownloadUrl);
    rawMimeSnippet = toSnippet({
      text: rawBodies?.text ?? null,
      html: rawBodies?.html ?? null,
    });
  }

  await sendTelegramInboundEmailNotification({
    serviceLabel: "Resend inbound (custom receiving domain)",
    emailId,
    from: receivedEmail?.from || event.data?.from || "unknown",
    to: recipients.length > 0 ? recipients : fallbackRecipients,
    subject: receivedEmail?.subject || event.data?.subject,
    textSnippet: apiSnippet || rawMimeSnippet,
    createdAt: receivedEmail?.created_at || event.data?.created_at,
  });

  if (!apiSnippet && !rawMimeSnippet) {
    console.warn(
      "[resend-webhook] Inbound email body is empty after API and raw MIME parsing",
      {
        emailId,
        hasRawDownloadUrl: Boolean(rawDownloadUrl),
      }
    );
  }

  return NextResponse.json({
    success: true,
    enriched: Boolean(receivedEmail),
    warning:
      receivedEmail && (apiSnippet || rawMimeSnippet)
        ? undefined
        : fetchResult.errorMessage ?? "Resend email body not available yet",
  });
}
