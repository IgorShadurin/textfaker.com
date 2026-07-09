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
  title: "iMessage Generator for iOS-Style Mockups | TextFaker",
  description:
    "Create realistic iMessage-style conversations with TextFaker. Learn iOS message anatomy, blue bubble styling, and best practices.",
  keywords: [
    "imessage generator",
    "iMessage mockup",
    "iOS chat generator",
    "blue bubble generator",
    "iPhone message mockup",
  ],
  openGraph: {
    title: "iMessage Generator for iOS-Style Mockups",
    description:
      "Learn how to create realistic iMessage-style conversations for content, education, and demos.",
    url: "https://textfaker.com/imessage-generator",
    type: "article",
  },
  twitter: {
    title: "iMessage Generator for iOS-Style Mockups",
    description:
      "Create realistic iMessage-style conversations with clear, ethical mockups.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/imessage-generator",
  },
};

export default function IMessageGeneratorPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                iMessage Generator
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  An iMessage generator helps you create iOS-style message
                  mockups with blue and gray bubbles, timestamps, and a clean
                  Apple-like layout. TextFaker focuses on realistic visuals
                  while keeping everything ethical and easy to share.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Open the iMessage-style generator
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Build the conversation on the main page and export a
                  high-quality PNG.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">iMessage UI anatomy</h2>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Blue vs gray bubbles</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Blue indicates iMessage, gray indicates incoming messages.
                    Keep the alternation realistic for clarity.
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Status bar details</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Time, battery, and carrier should match your story scenario.
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Message spacing</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Short lines and modest spacing look most authentic.
                  </CardContent>
                </Card>
              </div>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Make it feel like iOS</h2>
              <p className="text-muted-foreground">
                Authentic iMessage mockups rely on simplicity. Keep messages
                concise, use natural phrasing, and avoid overly formal
                punctuation unless the story calls for it. Use quick back and
                forth lines to reflect how people actually text.
              </p>
              <p className="text-muted-foreground">
                For content creators, a short iMessage thread can add visual
                structure to a story without showing real private messages. For
                educators, iMessage-style mockups help demonstrate safety
                lessons without exposing real conversations.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">iMessage realism checklist</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Short messages with a few natural reactions.</li>
                <li>Consistent bubble color and spacing throughout.</li>
                <li>Time and battery set to a plausible context.</li>
                <li>Fictional names that fit the story or demo.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Scenario: Content creator</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Use a short exchange to set up a punchline or show a decision
                  point. Keep the names fictional and the context clear.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Scenario: Educator</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Create a safe example of a scam text or a polite conversation
                  about boundaries without showing real chats.
                </CardContent>
              </Card>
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
                  others. iMessage mockups should be used for fiction, parody,
                  or education with clear disclosure.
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
                  Create your iMessage mockup
                </h2>
                <p className="text-muted-foreground mt-2">
                  The main page gives you a fast iOS-style workspace with
                  adjustable details and export-ready images.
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
                <Link className="underline" href="/fake-iphone-text-generator">
                  Fake iPhone Text Generator
                </Link>
                <Link className="underline" href="/fake-sms">
                  Fake SMS
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
