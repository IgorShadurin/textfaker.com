import { registrationMilestoneMessage } from "./registration-counter";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID?.trim() ?? "";
const TELEGRAM_REGISTRATION_NOTIFICATIONS_ENABLED =
  process.env.TELEGRAM_REGISTRATION_NOTIFICATIONS_ENABLED !== "false";

const SITE_LABEL = "textfaker.com";
const TELEGRAM_MESSAGE_MAX_LENGTH = 4000;

function limitTelegramTextLength(value: string): string {
  if (value.length <= TELEGRAM_MESSAGE_MAX_LENGTH) {
    return value;
  }

  return `${value.slice(0, TELEGRAM_MESSAGE_MAX_LENGTH - 3)}...`;
}

async function sendTelegramMessage(input: {
  text: string;
  disableNotification?: boolean;
  errorLabel: string;
}) {
  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: limitTelegramTextLength(input.text),
        disable_notification: input.disableNotification ?? false,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[${input.errorLabel}] Failed to send notification`, {
      status: response.status,
      errorBody,
    });
  }
}

export async function sendTelegramNewUserRegistrationNotification(input: {
  dailyRegistrationCount?: number | null;
  userId: string;
  email: string | null | undefined;
  name: string | null | undefined;
}) {
  if (!TELEGRAM_REGISTRATION_NOTIFICATIONS_ENABLED) {
    return;
  }

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return;
  }

  const individualMessage = [
    `[${SITE_LABEL}] 👤 New User Registration`,
    "",
    `🆔 User ID: ${input.userId}`,
    `📧 Email: ${input.email ?? "unknown"}`,
    `🙍 Name: ${input.name ?? "unknown"}`,
    `🕒 Timestamp: ${new Date().toISOString()}`,
  ].join("\n");

  const message = process.env.TELEGRAM_REGISTRATION_NOTIFICATION_MODE === "daily_10"
    ? registrationMilestoneMessage(SITE_LABEL, input.dailyRegistrationCount ?? null)
    : individualMessage;
  if (!message) return;

  try {
    await sendTelegramMessage({
      text: message,
      disableNotification: false,
      errorLabel: "telegram-registration",
    });
  } catch (error) {
    console.error(
      "[telegram-registration] Error while sending notification",
      error
    );
  }
}

export async function sendTelegramInboundEmailNotification(input: {
  serviceLabel: string;
  emailId: string;
  from: string;
  to: string[];
  subject: string | null | undefined;
  textSnippet: string;
  createdAt: string | null | undefined;
}) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return;
  }

  const message = [
    `[${SITE_LABEL}] 📩 Inbound Email`,
    "",
    `🛠️ Service: ${input.serviceLabel}`,
    `🆔 Resend Email ID: ${input.emailId}`,
    `📧 From: ${input.from || "unknown"}`,
    `📬 To: ${input.to.join(", ") || "unknown"}`,
    `📝 Subject: ${input.subject?.trim() || "(no subject)"}`,
    `🕒 Received At: ${input.createdAt ?? new Date().toISOString()}`,
    "",
    "Snippet:",
    input.textSnippet || "(empty body)",
  ].join("\n");

  try {
    await sendTelegramMessage({
      text: message,
      disableNotification: false,
      errorLabel: "telegram-inbound-email",
    });
  } catch (error) {
    console.error(
      "[telegram-inbound-email] Error while sending notification",
      error
    );
  }
}
