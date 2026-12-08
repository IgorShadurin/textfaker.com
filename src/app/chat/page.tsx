import { PageLayout } from "@/components/page-layout";
import { AccountAccess } from "./access";
import { LIFETIME_EXPORT_PRICE_DISPLAY } from "@/lib/pricing-constants";
export const metadata = {
  title: "Conversation editor for ChatGPT and Claude | TextFaker",
  description:
    "Create a fictional conversation, edit each message by hand, and export a PNG directly from a compatible chat client.",
  alternates: { canonical: "https://textfaker.com/chat" },
};
export default function ChatPage() {
  return (
    <PageLayout>
      <main className="mx-auto w-full max-w-3xl space-y-8 px-6 py-14">
        <h1 className="text-4xl font-semibold">
          Conversation editor for ChatGPT and Claude
        </h1>
        <p>
          Ask for a fictional conversation in any language. Edit the contact,
          message text, direction and timestamps in the preview, then save the
          screenshot as a PNG.
        </p>
        <a
          className="inline-block rounded-lg bg-primary px-4 py-2 text-primary-foreground"
          href="/conversation-widget/index.html"
        >
          Open the editor
        </a>
        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Connect your chat</h2>
          <p>
            Add a custom MCP connection in ChatGPT or Claude using the address
            below. Choose OAuth with automatic client registration and approve
            access in TextFaker.
          </p>
          <code className="break-all">https://textfaker.com/mcp</code>
          <p>
            Try “Make an editable mock chat with Alex about meeting for coffee.”
          </p>
        </section>
        <video aria-label="Editing and exporting a fictional conversation" controls playsInline preload="none" className="w-full rounded-lg" src="/conversation-walkthrough.mp4" />
        <section id="access" className="space-y-3">
          <h2 className="text-2xl font-semibold">Export allowance</h2>
          <p>
            The website and chat share one guest export and one additional
            export after sign-in. A one-time{" "}
            {LIFETIME_EXPORT_PRICE_DISPLAY} purchase unlocks unlimited
            exports for your account. To apply an account to an existing guest
            connection, choose Manage connection in the editor.
          </p>
          <AccountAccess />
        </section>
        <p className="text-sm">
          The chat supplies your draft to TextFaker. Manual edits and PNG
          rendering happen in the editor. TextFaker stores connection and usage
          records.{" "}
          <a className="underline" href="/privacy">
            Privacy policy
          </a>
        </p>
      </main>
    </PageLayout>
  );
}
