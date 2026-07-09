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
  title: "Fake Text Message iPad Mockups (Tablet Layout Tips) | TextFaker",
  description:
    "Create realistic fake text message iPad mockups with layout and cropping tips. Learn how to frame tablet screenshots for presentations and demos.",
  keywords: [
    "fake text message ipad",
    "iPad message mockup",
    "tablet text conversation",
    "iPad text screenshot",
    "iPad messaging mockup",
  ],
  openGraph: {
    title: "Fake Text Message iPad Mockups",
    description:
      "Learn how to create and crop iPad-style text message mockups for presentations and demos.",
    url: "https://textfaker.com/fake-text-message-ipad",
    type: "article",
  },
  twitter: {
    title: "Fake Text Message iPad Mockups",
    description:
      "Layout and cropping tips for iPad-style text message mockups.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-text-message-ipad",
  },
};

export default function FakeTextMessageIpadPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake Text Message iPad
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  iPad mockups need a slightly different approach than phone
                  screenshots. The larger canvas changes spacing, framing, and
                  how much context you can show. This guide explains how to
                  create realistic iPad-style message mockups with TextFaker.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create an iPad-style mockup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Start on the main page, then use these tips to frame the final
                  screenshot for tablets.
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
                  <CardTitle>iPad vs iPhone layout</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>iPad screens show more whitespace and vertical space.</p>
                  <p>
                    Message bubbles can feel smaller relative to the screen.
                  </p>
                  <p>Framing matters more than on a phone.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Best use cases</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Product demos in slide decks.</p>
                  <p>Training materials and tutorials.</p>
                  <p>Classroom presentations on large displays.</p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Framing and cropping tips</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Keep the status bar visible so the device feels real.</li>
                <li>Center the conversation to avoid excessive empty space.</li>
                <li>
                  Use a moderate crop to focus on the key message exchange.
                </li>
                <li>Split long conversations into two separate screenshots.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Make the text readable</h2>
              <p className="text-muted-foreground">
                On larger displays, clarity is more important than density. Use
                fewer lines and avoid tiny text that becomes hard to read when
                projected. A clean, short exchange often communicates more than
                a long thread.
              </p>
              <p className="text-muted-foreground">
                TextFaker exports high-resolution PNGs so you can crop and scale
                for iPad slides without losing sharpness.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">
                Presentation-friendly layout
              </h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Leave space around the conversation for captions.</li>
                <li>Use high-contrast backgrounds for projector clarity.</li>
                <li>Keep the key message in the top half of the frame.</li>
                <li>Use one mockup per slide to reduce visual clutter.</li>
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
                  iPad mockups should be used for education, demos, or fictional
                  content with clear disclosure.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Build an iPad mockup now</h2>
                <p className="text-muted-foreground mt-2">
                  Create your conversation on the main page, then frame it for
                  tablet layouts with the tips above.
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
