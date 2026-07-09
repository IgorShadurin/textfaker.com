import { Resend } from "resend";

let resendClient: Resend | null = null;

export class ResendConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResendConfigurationError";
  }
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";

  if (!apiKey) {
    throw new ResendConfigurationError("RESEND_API_KEY is not configured");
  }

  resendClient ??= new Resend(apiKey);
  return resendClient;
}

export function getResendFromEmail(): string {
  const from = process.env.RESEND_FROM_EMAIL?.trim() ?? "";

  if (!from) {
    throw new ResendConfigurationError("RESEND_FROM_EMAIL is not configured");
  }

  return from;
}

export function getResendReplyToEmail(): string | undefined {
  const value = process.env.RESEND_REPLY_TO_EMAIL?.trim() ?? "";
  return value || undefined;
}
