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
  title: "SMS Simulator for Realistic Text Mockups | TextFaker",
  description:
    "Use an SMS simulator to create realistic text message mockups for training, content, and UI demos. Includes a checklist and formatting tips.",
  keywords: [
    "sms simulator",
    "sms simulation tool",
    "training mockup",
    "message testing",
    "sms mockup",
  ],
  openGraph: {
    title: "SMS Simulator for Realistic Text Mockups",
    description:
      "Create realistic SMS mockups for training, content, and demos with a simple simulator.",
    url: "https://textfaker.com/sms-simulator",
    type: "article",
  },
  twitter: {
    title: "SMS Simulator for Realistic Text Mockups",
    description:
      "A practical SMS simulator guide with formatting tips and a realism checklist.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/sms-simulator",
  },
};

export default function SmsSimulatorPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                SMS Simulator
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  An SMS simulator helps you build text message mockups without
                  sending anything real. It is useful for training, content
                  creation, and UX demos where realistic SMS visuals are needed.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Open the SMS mockup tool
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  TextFaker on the home page gives you a fast way to simulate a
                  believable SMS thread.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>UX teams</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Demonstrate SMS-based onboarding, alerts, or verification
                  flows.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Educators</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Teach safe messaging habits or phishing awareness with safe
                  examples.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Creators</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Build realistic SMS scenes for videos, stories, or parodies.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Believable SMS checklist</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Short messages with clear purpose.</li>
                <li>Natural pauses between replies.</li>
                <li>Minimal formatting and few emojis.</li>
                <li>Names and avatars that are fictional but consistent.</li>
                <li>Status bar details that match the scenario.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Formatting and export tips</h2>
              <p className="text-muted-foreground">
                For training decks, keep the conversation short and centered so
                it is readable on a projector. For social media, crop to the
                platform ratio and keep the key message visible. High-resolution
                exports are best for any scenario where viewers zoom in.
              </p>
              <p className="text-muted-foreground">
                If you need a more iOS-style presentation, switch to an
                iMessage-focused layout and adjust the copy length to match SMS
                pacing.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">
                Common SMS simulation scenarios
              </h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Verification flow: "Your code is 318902."</li>
                <li>Delivery update: "Your package is out for delivery."</li>
                <li>Appointment reminder: "See you tomorrow at 9am."</li>
                <li>Customer support follow-up: "We resolved your ticket."</li>
              </ul>
              <p className="text-muted-foreground mt-4">
                These examples show how short, clear lines feel like real SMS
                traffic while staying fictional and safe.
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
                  Do not use TextFaker for harmful actions or to impersonate
                  real people. SMS simulations should be used for mockups,
                  education, or fiction.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Simulate SMS in minutes</h2>
                <p className="text-muted-foreground mt-2">
                  The TextFaker home page provides the easiest way to build and
                  export a realistic SMS mockup.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Use TextFaker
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
                <Link className="underline" href="/fake-sms">
                  Fake SMS
                </Link>
                <Link className="underline" href="/fake-message-sender">
                  Fake Message Sender
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
