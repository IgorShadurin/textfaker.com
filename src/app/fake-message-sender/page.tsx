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
  title: "Fake Message Sender: What It Means and Safe Alternatives | TextFaker",
  description:
    "Looking for a fake message sender? Learn why mockup generators are safer, how to simulate sending for content, and how to keep it ethical.",
  keywords: [
    "fake message sender",
    "fake message app",
    "message simulator",
    "text sender mockup",
    "fake message generator",
  ],
  openGraph: {
    title: "Fake Message Sender: What It Means and Safe Alternatives",
    description:
      "A practical guide to fake message senders, why mockups are safer, and how to simulate realistic sending without deception.",
    url: "https://textfaker.com/fake-message-sender",
    type: "article",
  },
  twitter: {
    title: "Fake Message Sender: What It Means and Safe Alternatives",
    description:
      "Use a message mockup instead of sending anything real. Learn how to simulate sending safely.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-message-sender",
  },
};

export default function FakeMessageSenderPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake Message Sender
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  People often search for a "fake message sender," but most of
                  the time they actually need a realistic mockup. A safe
                  approach is to generate a convincing screenshot that looks
                  like a message conversation without sending anything to a real
                  number.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create a safe message mockup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  The TextFaker generator on the main page provides realistic
                  visuals without any real sending.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Myth: it sends real messages
              </h2>
              <p className="text-muted-foreground">
                A fake message sender should never contact real people or
                devices. That crosses ethical and legal boundaries and can lead
                to harassment or misinformation. Instead, a mockup generator
                like TextFaker gives you a realistic screenshot that is safe for
                content, education, and demonstrations.
              </p>
              <p className="text-muted-foreground">
                If your goal is to show a realistic chat flow, you can simulate
                the experience by controlling timing, tone, and message length
                inside a generator without sending anything.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Safe alternatives that look real
              </h2>
              <p className="text-muted-foreground">
                If you need the look of a sent message, a mockup generator is
                the right tool. It gives you the same visual impact without
                contacting anyone. You can also build multiple variations to
                test different story beats or teaching moments.
              </p>
              <p className="text-muted-foreground">
                For example, create two versions of a conversation: one that
                shows a positive response, and one that shows a cautionary
                response. This approach is common in training and content
                creation.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Simulated sending</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Use alternating bubbles, short bursts, and pauses to mimic the
                  rhythm of a real conversation.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Natural writing</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Keep messages short, use casual punctuation, and include
                  realistic acknowledgments.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Context cues</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Add a believable name, time, and status to match your story.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Pacing tips for realism</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Break long responses into two or three messages.</li>
                <li>Use occasional typos or quick corrections if it fits.</li>
                <li>Alternate message lengths to keep the rhythm natural.</li>
                <li>Keep the conversation focused on one clear topic.</li>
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
                  Do not use TextFaker for harmful actions, impersonation, or
                  misleading communication. This tool is for mockups and
                  fictional content only.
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
                  Why the main page matters
                </h2>
                <p className="text-muted-foreground mt-2">
                  TextFaker lets you simulate a conversation visually without
                  sending anything. Build the mockup on the home page and export
                  a clean screenshot.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Open the generator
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
                <Link className="underline" href="/fake-text-generator">
                  Fake Text Generator
                </Link>
                <Link className="underline" href="/sms-simulator">
                  SMS Simulator
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
