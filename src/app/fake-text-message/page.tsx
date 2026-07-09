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
  title: "Fake Text Message: Meaning, Uses, and Best Practices | TextFaker",
  description:
    "Understand what a fake text message is, how creators use it for mockups and content, and how to make it realistic without misleading anyone.",
  keywords: [
    "fake text message",
    "text message mockup",
    "fake conversation",
    "message screenshot generator",
    "fake text message examples",
  ],
  openGraph: {
    title: "Fake Text Message: Meaning, Uses, and Best Practices",
    description:
      "A clear, practical explanation of fake text messages, their common use cases, and how to keep them ethical.",
    url: "https://textfaker.com/fake-text-message",
    type: "article",
  },
  twitter: {
    title: "Fake Text Message: Meaning, Uses, and Best Practices",
    description:
      "Learn how fake text messages are used in content and mockups, and how to keep them responsible.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-text-message",
  },
};

export default function FakeTextMessagePage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake Text Message
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  A fake text message is a realistic-looking message mockup used
                  for storytelling, education, or design demos. It is not meant
                  to be a real message from a real person. The best fake text
                  messages are clear about context and never used to mislead.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Build a fake text message
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Use the TextFaker generator on the home page to create a clean
                  mockup that matches your scenario.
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
                  <CardTitle>Content creation</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Create believable chat screenshots for skits, short videos, or
                  visual storytelling.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Education</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Demonstrate safe messaging habits, phishing examples, or
                  classroom discussions without exposing real conversations.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Product demos</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Show how a UI might look in a messaging flow or onboarding
                  experience.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">What it is (and is not)</h2>
              <p className="text-muted-foreground">
                A fake text message is a designed image meant to simulate a
                conversation. It is not a real sent message, and it does not
                connect to any phone number or carrier. The purpose is visual
                clarity, not deception. When used responsibly, fake text
                messages help communicate a story or explain a concept in a
                friendly, familiar format.
              </p>
              <p className="text-muted-foreground">
                If your goal is to show a concept quickly, using a generator is
                faster than manually editing screenshots. TextFaker provides
                ready-to-use layouts so you can focus on writing the message
                content.
              </p>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">
                Anatomy of a believable mockup
              </h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>
                  Natural pacing: short messages with natural pauses, not walls
                  of text.
                </li>
                <li>
                  Context cues: names, time, and battery level that fit the
                  story.
                </li>
                <li>
                  Style consistency: all messages follow the same bubble type
                  and spacing.
                </li>
                <li>
                  Disclosure: a visible note in the caption or overlay when used
                  in public content.
                </li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Quality signals viewers notice
              </h2>
              <p className="text-muted-foreground">
                The most realistic fake text messages feel natural at a glance.
                That happens when the conversation is concise, the tone matches
                the scenario, and the visual details are consistent from top to
                bottom. A strong mockup also gives the viewer a reason to care:
                it answers a question, reveals a story beat, or demonstrates a
                product idea.
              </p>
              <p className="text-muted-foreground">
                If you are unsure, test the screenshot by showing it to someone
                who has no context. If they understand the message in a few
                seconds, the mockup is doing its job.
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
                  Do not use TextFaker for harmful actions, impersonation, or
                  misinformation. Fake text messages should be clearly labeled
                  as mockups or fictional conversations.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Start with TextFaker</h2>
                <p className="text-muted-foreground mt-2">
                  The main page includes the generator so you can build a clean
                  fake text message in minutes, then export it for your project.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Go to the generator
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
                Explore more guides focused on generators and styles.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link className="underline" href="/fake-text-generator">
                  Fake Text Generator
                </Link>
                <Link className="underline" href="/real-text-message-generator">
                  Real Text Message Generator
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
