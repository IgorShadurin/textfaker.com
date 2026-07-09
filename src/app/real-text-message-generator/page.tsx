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
  title: "Real Text Message Generator (Realistic, Not Real) | TextFaker",
  description:
    "Looking for a real text message generator? Learn why realistic mockups are the safe choice and how to create authentic-looking messages with TextFaker.",
  keywords: [
    "real text message generator",
    "realistic text generator",
    "authentic text mockup",
    "real text message mockup",
    "text message realism",
  ],
  openGraph: {
    title: "Real Text Message Generator (Realistic, Not Real)",
    description:
      "Create realistic text message mockups that look real but do not send anything.",
    url: "https://textfaker.com/real-text-message-generator",
    type: "article",
  },
  twitter: {
    title: "Real Text Message Generator (Realistic, Not Real)",
    description: "Realistic mockups without sending any real messages.",
    site: "@Web3Igor",
    creator: "@Web3Igor",
  },
  alternates: {
    canonical: "https://textfaker.com/real-text-message-generator",
  },
};

export default function RealTextMessageGeneratorPage() {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-12">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Real Text Message Generator
              </h1>
              <div className="mt-4 rounded-xl border bg-muted/60 p-4 flex gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5" />
                <p className="text-base md:text-lg text-muted-foreground">
                  When people search for a "real text message generator," they
                  usually want realistic-looking messages for content or
                  mockups. TextFaker creates authentic visuals, but it does not
                  send real messages or contact anyone.
                </p>
              </div>
              <div className="mt-6">
                <Button asChild>
                  <Link href="/" className="inline-flex items-center gap-2">
                    Create a realistic mockup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Use the generator on the main page for a clean, realistic
                  result you can export.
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
                  <CardTitle>Realistic vs real</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Realistic means it looks authentic.</p>
                  <p>Real means it was actually sent.</p>
                  <p>TextFaker focuses on realistic visuals only.</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Why mockups are safer</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>No real recipients or privacy concerns.</p>
                  <p>Clear disclosure in content and demos.</p>
                  <p>Fast creation without external tools.</p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">Tips for realistic mockups</h2>
              <p className="text-muted-foreground">
                Realistic text message mockups rely on small details: short
                messages, natural pacing, and a consistent visual layout. Avoid
                using real names or copying private conversations. Instead,
                write a short exchange that communicates the purpose of the
                scene.
              </p>
              <p className="text-muted-foreground">
                For creators, the best approach is to build the thread in the
                TextFaker generator on the main page, set the time and device
                details, and export the final image.
              </p>
            </div>
          </Container>
        </Section>

        <Section className="bg-muted/50">
          <Container>
            <div className="max-w-4xl">
              <h2 className="text-2xl font-bold">Disclosure best practices</h2>
              <ul className="mt-4 space-y-2 text-muted-foreground">
                <li>Label the mockup as fictional or a reenactment.</li>
                <li>Keep names and avatars fictional.</li>
                <li>Avoid claims that a message was actually sent.</li>
                <li>Use a short caption to clarify the context.</li>
              </ul>
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <div className="max-w-4xl space-y-4">
              <h2 className="text-2xl font-bold">What people really need</h2>
              <p className="text-muted-foreground">
                Most users looking for a real text message generator want a
                credible image for a story, lesson, or demo. They are not
                looking to contact anyone. That is why a realistic mockup tool
                is the better choice: it gives you the visuals you need while
                avoiding privacy issues.
              </p>
              <p className="text-muted-foreground">
                If you need a different style, you can use the same generator
                and adjust tone, pacing, and visual details to match your
                scenario.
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
                  misleading content. Realistic mockups should be used only for
                  fiction, parody, education, or design demos.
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
                  Create a realistic mockup
                </h2>
                <p className="text-muted-foreground mt-2">
                  The TextFaker home page provides the generator so you can
                  produce a realistic text message image quickly and safely.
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
