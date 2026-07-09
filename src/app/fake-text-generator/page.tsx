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
  title: "Fake Text Generator for Realistic Message Mockups | TextFaker",
  description:
    "Use TextFaker as your fake text generator to create realistic message mockups quickly. Learn features, exports, and best practices.",
  keywords: [
    "fake text generator",
    "fake message generator",
    "text generator tool",
    "message mockup tool",
    "fake text creator",
  ],
  openGraph: {
    title: "Fake Text Generator for Realistic Message Mockups",
    description:
      "Create realistic message mockups in minutes with TextFaker. Features, exports, and tips included.",
    url: "https://textfaker.com/fake-text-generator",
    type: "article",
  },
  twitter: {
    title: "Fake Text Generator for Realistic Message Mockups",
    description:
      "A creator-friendly fake text generator with realistic styling and fast exports.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-text-generator",
  },
};

export default function FakeTextGeneratorPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake Text Generator
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  TextFaker is a fake text generator that helps creators produce
                  realistic message mockups for videos, presentations, and
                  product demos. It is fast, browser-based, and designed for
                  non-technical users who want a clean result.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Use the generator
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  The home page is the workspace. Build your conversation there
                  and export a high-quality image.
                </p>
              </div>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Quick start in 3 steps</h2>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>1. Add names</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Enter the sender and recipient names, then choose an avatar
                    or upload a custom image.
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>2. Write messages</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Add alternating messages with natural pacing and short
                    lines.
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>3. Export</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Download a PNG and use it in your content or presentation.
                  </CardContent>
                </Card>
              </div>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Feature highlights</h2>
              <ul className="mt-4 grid gap-3 md:grid-cols-2 text-muted-foreground">
                <li>Custom names and avatars for each participant.</li>
                <li>Light and dark mode for different visuals.</li>
                <li>Time, battery, carrier, and signal customization.</li>
                <li>Left and right message bubbles for realistic flow.</li>
                <li>High-resolution PNG exports for crisp screenshots.</li>
                <li>Unlimited message length with realistic layout.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Who uses a fake text generator?
              </h2>
              <p className="text-muted-foreground">
                Creators use TextFaker to turn a storyline into a visual that
                feels familiar to viewers. Educators use it to show safe,
                fictional examples that teach media literacy. Product teams use
                it to mock up how a new feature would look in a conversation.
              </p>
              <p className="text-muted-foreground">
                In each case, the goal is the same: a clear, believable image
                that communicates the idea without exposing real messages.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Export and quality tips</h2>
              <p className="text-muted-foreground">
                For social media, export at the highest resolution and crop to
                the platform ratio. For presentations, keep the device frame
                visible so viewers instantly recognize the messaging context. If
                you are building a long conversation, split it into two
                screenshots to keep readability high.
              </p>
              <p className="text-muted-foreground">
                The generator is optimized for realistic iPhone-style messages.
                If you need a different feel, adjust the copy length and pacing
                to match how SMS conversations typically look.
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
                  Do not use TextFaker for harmful actions or impersonation.
                  Keep fake text messages clearly framed as mockups or fictional
                  conversations.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Build your mockup now</h2>
                <p className="text-muted-foreground mt-2">
                  The home page is the fastest place to create a fake text
                  message and export a crisp screenshot for your project.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Open TextFaker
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
                <Link
                  className="underline"
                  href="/how-to-make-fake-text-messages"
                >
                  How to Make Fake Text Messages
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
