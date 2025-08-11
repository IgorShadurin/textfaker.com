import { NextRequest, NextResponse } from "next/server";

/**
 * API Route to send Telegram notifications
 */
export async function POST(request: NextRequest) {
  try {
    const { email, message = "", type = "contact" } = await request.json();

    const timestamp = new Date().toISOString();
    const userAgent = request.headers.get("user-agent") || "Unknown";
    const ipAddress = getClientIP(request);

    let text: string;
    if (type === "download") {
      text = "📥 Download event from textfaker.com";
    } else {
      text = `📬 New contact message from textfaker.com\nEmail: ${email}\nMessage: ${message}`;
      if (message.includes("?")) {
        text += "\n\n❓ This is a question.";
      }
    }

    const fullMessage = `${text}\n\n🕐 Time: ${timestamp}\n🌐 IP Address: ${ipAddress}\n🖥️ User Agent: ${userAgent}`;

    const telegramResult = await sendTelegramMessage({
      text: fullMessage,
      disableNotification: type === "download",
    });

    return NextResponse.json({ success: true, result: telegramResult });
  } catch (error) {
    console.error("Telegram notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notification" },
      { status: 500 },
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
 * Function to send message to Telegram
 * TODO: Replace with your actual Telegram implementation
 */
async function sendTelegramMessage({
  text,
  disableNotification = false,
}: {
  text: string;
  disableNotification?: boolean;
}) {
  // Placeholder - replace with your Telegram code
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    throw new Error("Telegram credentials not configured");
  }

  // TODO: Add your specific Telegram API call here
  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_notification: disableNotification,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.status}`);
  }

  return await response.json();
}
