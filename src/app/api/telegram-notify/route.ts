import { NextRequest, NextResponse } from "next/server";

const DOWNLOAD_NOTIFICATIONS_ENABLED = isDownloadNotificationEnabled();

/**
 * API Route to send Telegram notifications
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type } = body as { type: "download" | "contact" };

    // Get IP address from request headers
    const ipAddress = getClientIP(request);

    if (type === "download") {
      if (!DOWNLOAD_NOTIFICATIONS_ENABLED) {
        return NextResponse.json({
          success: true,
          result: "Download notifications disabled",
        });
      }

      const { userAgent } = body as {
        userAgent: string;
      };

      const result = await sendDownloadNotification({
        timestamp: new Date().toISOString(),
        userAgent: sanitizeUserAgent(userAgent),
        ipAddress,
      });
      return NextResponse.json({ success: true, result });
    }

    if (type === "contact") {
      const { message, email, userAgent } = body as {
        message: string;
        email?: string;
        userAgent?: string;
      };

      // Validate message length 3..2000
      if (!message || message.length < 3 || message.length > 2000) {
        return NextResponse.json(
          { success: false, error: "Invalid message length" },
          { status: 400 }
        );
      }

      const result = await sendContactNotification({
        message,
        email: email || "",
        userAgent: sanitizeUserAgent(userAgent || ""),
        ipAddress,
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json({ success: true, result });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported notification type" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Telegram notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notification" },
      { status: 500 }
    );
  }
}

/**
 * Get client IP address from request headers
 */
function getClientIP(request: NextRequest): string {
  // Check various headers for IP address (in order of preference)
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIP = request.headers.get("x-real-ip");
  const cfConnectingIP = request.headers.get("cf-connecting-ip");

  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, get the first one
    return forwardedFor.split(",")[0].trim();
  }

  if (realIP) {
    return realIP;
  }

  if (cfConnectingIP) {
    return cfConnectingIP;
  }

  // Fallback if no IP found in headers
  return "Unknown";
}

/**
 * Sanitize and cap user agent length to 300 characters
 */
function sanitizeUserAgent(userAgent?: string): string {
  if (!userAgent) return "Unknown";
  const trimmed = userAgent.trim();
  return trimmed.length > 300 ? trimmed.slice(0, 300) : trimmed;
}

function isDownloadNotificationEnabled(): boolean {
  const value = process.env.TELEGRAM_NOTIFY_ON_DOWNLOAD;
  if (!value) return false;
  return ["true", "1", "yes"].includes(value.trim().toLowerCase());
}

/**
 * Send download notification (silent)
 */
async function sendDownloadNotification({
  timestamp,
  userAgent,
  ipAddress,
}: {
  timestamp: string;
  userAgent: string;
  ipAddress: string;
}) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    throw new Error("Telegram credentials not configured");
  }

  const text = [
    "textfaker.com",
    "📥 New image downloaded",
    `🕐 Time: ${timestamp}`,
    `🌐 IP: ${ipAddress}`,
    `🖥️ Browser: ${userAgent}`,
  ].join("\n");

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_notification: true,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.status}`);
  }
  return await response.json();
}

/**
 * Send contact form notification (with sound)
 */
async function sendContactNotification({
  message,
  email,
  userAgent,
  ipAddress,
  timestamp,
}: {
  message: string;
  email: string;
  userAgent: string;
  ipAddress: string;
  timestamp: string;
}) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    throw new Error("Telegram credentials not configured");
  }

  const text = [
    "textfaker.com",
    "✉️ New contact form submission",
    email ? `📧 Email: ${email}` : undefined,
    `📝 Message:\n${message}`,
    `🕐 Time: ${timestamp}`,
    `🌐 IP: ${ipAddress}`,
    `🖥️ Browser: ${userAgent}`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_notification: false,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.status}`);
  }
  return await response.json();
}
