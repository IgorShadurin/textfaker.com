import { NextRequest, NextResponse } from "next/server";

/**
 * API Route to send Telegram notifications
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, timestamp, userAgent } = body;

    // Get IP address from request headers
    const ipAddress = getClientIP(request);

    // TODO: Add your Telegram notification code here
    // Replace this section with the code you'll provide
    const telegramResult = await sendTelegramMessage({
      message,
      timestamp,
      userAgent,
      ipAddress,
    });

    return NextResponse.json({ success: true, result: telegramResult });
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
 * Function to send message to Telegram
 * TODO: Replace with your actual Telegram implementation
 */
async function sendTelegramMessage({
  message,
  timestamp,
  userAgent,
  ipAddress,
}: {
  message: string;
  timestamp: string;
  userAgent: string;
  ipAddress: string;
}) {
  // Placeholder - replace with your Telegram code
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    throw new Error("Telegram credentials not configured");
  }

  const fullMessage = `${message}\n\n🕐 Time: ${timestamp}\n🌐 IP Address: ${ipAddress}\n🖥️ User Agent: ${userAgent}`;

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
        text: fullMessage,
        parse_mode: "HTML",
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.status}`);
  }

  return await response.json();
}
