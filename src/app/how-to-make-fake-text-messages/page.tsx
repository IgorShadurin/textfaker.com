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
  title: "How to Make Fake Text Messages (Ethically) | TextFaker",
  description:
    "Learn how to make fake text messages that look realistic for creative content, education, and mockups. Follow a clear step-by-step guide and ethical best practices.",
  keywords: [
    "how to make fake text messages",
    "fake text message maker",
    "realistic text mockup",
    "text conversation generator",
    "fake text message tutorial",
  ],
  openGraph: {
    title: "How to Make Fake Text Messages (Ethically)",
    description:
      "A practical guide to creating realistic fake text messages for content creation, education, and design mockups.",
    url: "https://textfaker.com/how-to-make-fake-text-messages",
    type: "article",
  },
  twitter: {
    title: "How to Make Fake Text Messages (Ethically)",
    description:
      "Step-by-step guide to making realistic fake text messages for creative projects and mockups.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/how-to-make-fake-text-messages",
  },
};

export default function HowToMakeFakeTextMessagesPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <p className="text-sm font-semibold text-muted-foreground">
                Guide
              </p>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight mt-2">
                How to Make Fake Text Messages (Ethically)
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  If you need a realistic fake text message for a video,
                  classroom demo, or product mockup, the key is authenticity
                  without deception. This guide walks through the exact steps
                  creators use to make believable conversations while staying
                  transparent and responsible.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Open the TextFaker Generator
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-3">
                  Use the generator on the home page to apply the steps below
                  quickly and export a clean screenshot.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Step-by-step process</h2>
              <ol className="mt-4 list-decimal pl-6 space-y-3 text-muted-foreground">
                <li>
                  <span className="font-semibold text-foreground">
                    Define the purpose
                  </span>
                  . Decide whether this is for content, education, or a UX
                  mockup. The intent shapes tone and realism.
                </li>
                <li>
                  <span className="font-semibold text-foreground">
                    Pick the device style
                  </span>
                  . iPhone-style conversations use blue and gray bubbles, while
                  SMS-style threads usually appear neutral and simplified.
                </li>
                <li>
                  <span className="font-semibold text-foreground">
                    Create believable names and timing
                  </span>
                  . Use fictional names and realistic timestamps that match the
                  story.
                </li>
                <li>
                  <span className="font-semibold text-foreground">
                    Write the conversation
                  </span>
                  . Keep messages short, varied, and natural. Mix questions,
                  confirmations, and reactions.
                </li>
                <li>
                  <span className="font-semibold text-foreground">
                    Adjust visual details
                  </span>
                  . Set the battery level, carrier, and time to match the
                  scenario.
                </li>
                <li>
                  <span className="font-semibold text-foreground">
                    Export and review
                  </span>
                  . Export the image and check spacing, punctuation, and legible
                  text sizes for the final use case.
                </li>
              </ol>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">A fast workflow that works</h2>
              <p className="text-muted-foreground">
                If you are on a deadline, keep the workflow simple. Write a
                short script or outline, then convert each key beat into a
                message. Short bursts of text with a clear purpose are easier to
                read and feel more believable than long paragraphs.
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>Draft the exchange in plain text first.</li>
                <li>Split long replies into two messages.</li>
                <li>Use quick acknowledgments like "ok" or "got it."</li>
                <li>Limit each screenshot to one clear idea.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Realism checklist</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Use consistent message spacing and bubble widths.</p>
                  <p>Keep times believable and consistent within a thread.</p>
                  <p>Match the avatar to the name, even if it is fictional.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Disclosure tips</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Add a "mockup" or "parody" note in the caption.</p>
                  <p>Never present the conversation as a real private chat.</p>
                  <p>Use fictional names instead of real people.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Common mistakes</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Overly long messages that feel copied from a script.</p>
                  <p>Wrong time format or inconsistent device details.</p>
                  <p>Missing context for why the conversation exists.</p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Make it believable and useful
              </h2>
              <p className="text-muted-foreground">
                A realistic fake text message is not about tricking anyone. It
                is about providing a believable visual that helps a viewer
                understand a story, a lesson, or a UI concept. The most
                effective examples are short, context-rich, and framed as
                mockups or fictional conversations. If you are using the
                screenshot in a video, include a quick on-screen label that
                indicates it is a mockup.
              </p>
              <p className="text-muted-foreground">
                For creators, the fastest workflow is to build the conversation
                inside TextFaker on the main page, tweak the visual details to
                match the story, and export a high-resolution image. That keeps
                the process efficient while still giving you full control over
                realism.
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
                  Do not use TextFaker for harmful actions, deception, or
                  illegal activity. Fake text messages should be clearly framed
                  as mockups, parody, or educational examples.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">
                  Create your mockup on the main page
                </h2>
                <p className="text-muted-foreground mt-2">
                  The TextFaker generator on the home page lets you apply these
                  steps instantly with realistic iPhone-style bubbles, avatar
                  controls, and easy exports.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Try TextFaker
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
              <p className="text-muted-foreground mt-2">
                Continue learning with guides focused on specific styles and
                generators.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link className="underline" href="/fake-text-generator">
                  Fake Text Generator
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
