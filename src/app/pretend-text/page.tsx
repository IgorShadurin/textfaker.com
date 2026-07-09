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
  title: "Pretend Text Conversations for Stories and Mockups | TextFaker",
  description:
    "Create pretend text conversations for storytelling, parody, or education. Learn dialogue templates and how to make mockups feel natural.",
  keywords: [
    "pretend text",
    "fictional conversation",
    "story dialogue",
    "roleplay messages",
    "fake text story",
  ],
  openGraph: {
    title: "Pretend Text Conversations for Stories and Mockups",
    description:
      "Build pretend text conversations with realistic pacing and clear disclosure.",
    url: "https://textfaker.com/pretend-text",
    type: "article",
  },
  twitter: {
    title: "Pretend Text Conversations",
    description:
      "Use pretend text for storytelling, parody, and creative mockups.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/pretend-text",
  },
};

export default function PretendTextPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Pretend Text
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  Pretend text conversations are fictional message threads used
                  for storytelling, parody, or education. They help creators
                  show character dynamics quickly without revealing real
                  conversations.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create a pretend text mockup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  The TextFaker home page lets you turn a story beat into a
                  realistic screenshot in minutes.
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
                  <CardTitle>Storytelling</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Use text threads to reveal a plot twist, a secret, or a
                  decision point in a story.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Parody and satire</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Build humorous conversations that exaggerate a situation
                  without referencing real people.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Education</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Create examples that teach safe messaging habits or critical
                  thinking.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">
                Dialogue templates to start
              </h2>
              <p className="text-muted-foreground">
                If you are not sure how to begin, start with a simple template.
                Keep the exchange short and purposeful so the reader immediately
                understands the context.
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>Meet-cute: two strangers accidentally swap bags.</li>
                <li>Customer support: a polite issue that gets resolved.</li>
                <li>Product review: a friend recommends a new app.</li>
                <li>Lesson moment: someone teaches a safety tip.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">How to keep it natural</h2>
              <div className="grid gap-6 md:grid-cols-2 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Write like people speak</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Use short phrases, quick confirmations, and reactions that
                    feel natural in a text conversation.
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Show the purpose</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    Every message should move the story forward or clarify a
                    point.
                  </CardContent>
                </Card>
              </div>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Build a distinct voice</h2>
              <p className="text-muted-foreground">
                Each character should sound slightly different. One might use
                short replies, another might use complete sentences. These small
                choices make the exchange feel believable without needing a lot
                of text.
              </p>
              <p className="text-muted-foreground">
                When you create the mockup in TextFaker, keep the dialogue tight
                and focused. A few well-written lines are often more effective
                than a long thread.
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
                  real people. Pretend text conversations should be clearly
                  framed as fictional or educational content.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Turn ideas into mockups</h2>
                <p className="text-muted-foreground mt-2">
                  The TextFaker generator gives you a clean canvas for pretend
                  text conversations, with realistic layout and easy export.
                </p>
              </div>
              <Button asChild>
                <Link href="/" className="inline-flex items-center gap-2">
                  Create a mockup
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
                <Link className="underline" href="/fake-text-message">
                  Fake Text Message
                </Link>
                <Link
                  className="underline"
                  href="/how-to-make-fake-text-messages"
                >
                  How to Make Fake Text Messages
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
