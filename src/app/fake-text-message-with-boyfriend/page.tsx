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
  title: "Fake Text Message With Boyfriend (Fictional Examples) | TextFaker",
  description:
    "Create a fake text message with boyfriend scenarios for storytelling or parody. Learn respectful, consent-focused guidelines and example frameworks.",
  keywords: [
    "fake text message with boyfriend",
    "relationship text mockup",
    "couple conversation",
    "romantic text template",
    "fake relationship texts",
  ],
  openGraph: {
    title: "Fake Text Message With Boyfriend",
    description:
      "Fictional boyfriend text message mockups for storytelling and parody, with ethical guidelines.",
    url: "https://textfaker.com/fake-text-message-with-boyfriend",
    type: "article",
  },
  twitter: {
    title: "Fake Text Message With Boyfriend",
    description:
      "Respectful, fictional boyfriend text mockups for storytelling.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/fake-text-message-with-boyfriend",
  },
};

export default function FakeTextMessageWithBoyfriendPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Fake Text Message With Boyfriend
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  Fictional "boyfriend" text conversations can be useful for
                  storytelling, parody, or educational scenarios. The key is to
                  keep it respectful, avoid real names, and clearly label the
                  conversation as a mockup.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create a fictional conversation
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  The TextFaker generator on the home page helps you build a
                  safe, clearly fictional message mockup.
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
                  Use a fictional couple to illustrate a plot point or character
                  dynamic.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Parody</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Build a playful scenario that exaggerates a typical texting
                  moment.
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Education</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Demonstrate healthy communication or consent examples without
                  using real conversations.
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Respectful guidelines</h2>
              <p className="text-muted-foreground">
                Keep all names fictional and avoid using any identifying
                details. The conversation should be clearly framed as a mockup
                or parody, especially if it appears in public content. If you
                are writing about sensitive topics, focus on empathy and
                constructive language.
              </p>
              <p className="text-muted-foreground">
                A healthy example often includes clear boundaries, kind tone,
                and mutual respect. Those details make the mockup more credible
                and more useful for audiences.
              </p>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Do and do not</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Do use fictional names and neutral avatars.</li>
                <li>Do keep the tone respectful and clear.</li>
                <li>Do label the content as a mockup or parody.</li>
                <li>Do not imitate real conversations or private details.</li>
                <li>Do not use the mockup to accuse or embarrass anyone.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Example frameworks</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>
                  Planning: "Are we still on for tonight?" and a short plan.
                </li>
                <li>Support: a quick check-in and a caring response.</li>
                <li>Boundaries: a polite request and a respectful reply.</li>
                <li>Light humor: a playful exchange that ends positively.</li>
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
                  Do not use TextFaker for harmful actions, harassment, or to
                  impersonate real people. Keep boyfriend-themed mockups
                  fictional, respectful, and clearly labeled.
                </p>
              </AlertDescription>
            </Alert>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold">Create a safe mockup</h2>
                <p className="text-muted-foreground mt-2">
                  The main page provides the generator so you can build a
                  fictional conversation quickly and export it in high quality.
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
                <Link className="underline" href="/pretend-text">
                  Pretend Text
                </Link>
                <Link className="underline" href="/fake-text-message">
                  Fake Text Message
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
