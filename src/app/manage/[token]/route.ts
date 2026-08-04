import { NextRequest } from "next/server";

import {
  findEmailContact,
  setMarketingSubscription,
} from "@/lib/server/email-contacts";
import { renderPreferencesPage } from "@/lib/server/email-preferences-page";

type Params = { token: string };

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<Params> }
) {
  const { token } = await params;
  const contact = await findEmailContact(token);
  return renderPreferencesPage(
    contact
      ? {
          token,
          email: contact.email,
          subscribed: contact.marketingSubscribed,
          suppressed: Boolean(contact.suppressedAt),
        }
      : { token, message: "not_found" }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<Params> }
) {
  const { token } = await params;
  const form = await request.formData();
  const result = await setMarketingSubscription(
    token,
    form.get("subscribed") === "true"
  );
  if (result.status === "not_found")
    return renderPreferencesPage({ token, message: "not_found" });
  return renderPreferencesPage({
    token,
    email: result.contact.email,
    subscribed: result.contact.marketingSubscribed,
    suppressed: Boolean(result.contact.suppressedAt),
    message: result.status === "suppressed" ? "suppressed" : "saved",
  });
}
