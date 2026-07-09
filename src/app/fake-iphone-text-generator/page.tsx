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
  title: "Fake iPhone Text Generator (iOS-Style Mockups) | TextFaker",
  description:
    "Create realistic iPhone-style text message mockups with TextFaker. Learn the best practices for iOS visuals and clean exports.",
  keywords: [
    "fake iphone text generator",
    "iPhone text mockup",
    "iPhone message generator",
    "iOS text generator",
    "iphone text screenshot",
  ],
  openGraph: {
    title: "Fake iPhone Text Generator",
    description:
      "Build realistic iPhone-style text message mockups with TextFaker and export crisp screenshots.",
    url: "https://textfaker.com/fake-iphone-text-generator",
    type: "article",
  },
  twitter: {
    title: "Fake iPhone Text Generator",
    description:
      "A practical guide to iPhone-style text message mockups and iOS visuals.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-iphone-text-generator",
  },
};

export default function FakeIphoneTextGeneratorPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake iPhone Text Generator
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  An iPhone-style text generator helps you create realistic iOS
                  message screenshots for content, education, or design mockups.
                  TextFaker focuses on the clean, minimal iPhone look that
                  viewers recognize instantly.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Launch the generator
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  The home page lets you build and export an iPhone-style
                  conversation in minutes.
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
                  <CardTitle>Why iPhone styling matters</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  The iOS look is instantly recognizable. Consistent spacing and
                  bubble colors make the mockup feel authentic.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Best use cases</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Short-form video overlays, product demos, onboarding flows,
                  and classroom examples.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Time savings</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  A generator avoids manual editing and gives you consistent
                  output at high resolution.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                iPhone-style best practices
              </h2>
              <p className="text-muted-foreground">
                Keep the conversation short and realistic. iPhone messages often
                appear in small bursts rather than long paragraphs. Use natural
                phrasing, a few emojis if the tone fits, and avoid overly formal
                language. The goal is to look like a real iOS thread without
                mimicking a real person.
              </p>
              <p className="text-muted-foreground">
                Visual consistency is key. Match the time and battery to your
                scene, keep the avatar simple, and avoid excessive punctuation
                unless the story demands it.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Common mistakes to avoid</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Long paragraphs that feel copied from an email.</li>
                <li>Inconsistent bubble direction between messages.</li>
                <li>Random time or battery values that break the story.</li>
                <li>Using real names or identifiable details.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">
                Export tips for social media
              </h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Export at full resolution for crisp readability.</li>
                <li>Crop to 9:16 for short-form video overlays.</li>
                <li>
                  Keep the top status bar visible for instant recognition.
                </li>
                <li>Use two shorter screenshots for longer threads.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <Alert className="max-w-4xl">
              <AlertTitle>Safety and ethical use</AlertTitle>
              <AlertDescription>
                <p>
                  Do not use TextFaker for harmful actions or impersonation.
                  iPhone-style mockups should be clearly labeled as fictional or
                  educational content.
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
                  Create your iPhone mockup
                </h2>
                <p className="text-muted-foreground mt-2">
                  The TextFaker home page gives you the fastest path to a
                  realistic iPhone message screenshot that you can use
                  immediately.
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
                <Link className="underline" href="/imessage-generator">
                  iMessage Generator
                </Link>
                <Link className="underline" href="/fake-text-message-ipad">
                  Fake Text Message iPad
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
