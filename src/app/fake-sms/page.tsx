import { Metadata } from "next";
import Link from "next/link";
import { PageLayout } from "@/components/page-layout";
import { Section } from "@/components/ui/section";
import { Container } from "@/components/ui/container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Fake SMS Generator Guide (Realistic SMS Mockups) | TextFaker",
  description:
    "Create realistic fake SMS mockups for content, education, and demos. Learn SMS vs iMessage differences and best practices for authentic styling.",
  keywords: [
    "fake sms",
    "sms generator",
    "sms mockup",
    "android text style",
    "sms conversation",
  ],
  openGraph: {
    title: "Fake SMS Generator Guide",
    description:
      "Learn how to create realistic fake SMS mockups and when SMS styling matters.",
    url: "https://textfaker.com/fake-sms",
    type: "article",
  },
  twitter: {
    title: "Fake SMS Generator Guide",
    description:
      "Create realistic SMS mockups and learn how SMS differs from iMessage styling.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-sms",
  },
};

export default function FakeSmsPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake SMS
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  Fake SMS mockups are useful when a story or demo needs classic
                  text messaging instead of iMessage-style bubbles. This guide
                  explains how SMS differs from iMessage and how to keep SMS
                  mockups realistic.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create an SMS-style mockup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Build your conversation on the TextFaker home page, then
                  export the screenshot for your project.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>SMS vs iMessage</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>SMS feels simpler with fewer visual indicators.</p>
                  <p>Read receipts and typing indicators are often absent.</p>
                  <p>Messages are shorter and more utilitarian.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>When SMS matters</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Android-style conversations in product demos.</p>
                  <p>Educational examples about SMS scams or alerts.</p>
                  <p>Storytelling that relies on a classic SMS look.</p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">
                Tips for authentic SMS styling
              </h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Keep messages short and practical.</li>
                <li>Use fewer emojis or reactions than iMessage flows.</li>
                <li>
                  Avoid overly polished punctuation if the tone is casual.
                </li>
                <li>Use realistic timing and small pauses between replies.</li>
                <li>Focus on clarity and purpose within the conversation.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">How TextFaker helps</h2>
              <p className="text-muted-foreground">
                TextFaker gives you control over names, avatars, time, and
                message direction so you can create a realistic SMS-style
                conversation without sending anything. This keeps your workflow
                fast and your mockup ethical.
              </p>
              <p className="text-muted-foreground">
                If you need a more iOS-focused look, you can switch to iMessage
                styling and adjust the writing style to match your scenario.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">SMS writing style examples</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Reminder: "Running 5 minutes late. See you soon."</li>
                <li>Alert: "Your code is 492180. Do not share it."</li>
                <li>Check-in: "Are we still meeting at 3?"</li>
                <li>Confirm: "Yep, I am on my way."</li>
              </ul>
              <p className="text-muted-foreground mt-4">
                These short lines feel more like SMS than iMessage. Keep the
                tone simple and focused to match the classic SMS look.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <Alert className="max-w-4xl">
              <AlertTitle>Safety and ethical use</AlertTitle>
              <AlertDescription>
                <p>
                  Do not use TextFaker for harmful actions, harassment, or
                  deception. Fake SMS messages should be used only for mockups,
                  parody, or education.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">
                  Build your SMS mockup now
                </h2>
                <p className="text-muted-foreground mt-2">
                  The generator on the home page is the fastest way to build and
                  export a realistic SMS mockup.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Go to TextFaker
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-3xl">
              <h2 className="text-2xl font-bold">Related pages</h2>
              <div className="mt-4 flex flex-col gap-2">
                <Link className="underline" href="/sms-simulator">
                  SMS Simulator
                </Link>
                <Link className="underline" href="/imessage-generator">
                  iMessage Generator
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
