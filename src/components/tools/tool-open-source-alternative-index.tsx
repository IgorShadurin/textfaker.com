import { PageLayout } from "@/components/page-layout";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import type { ToolDefinition } from "@/lib/tools";
import Link from "next/link";
import { ArrowRight, Code2 } from "lucide-react";

type ToolOpenSourceAlternativeIndexProps = {
  tool: ToolDefinition;
};

export function ToolOpenSourceAlternativeIndex({
  tool,
}: ToolOpenSourceAlternativeIndexProps) {
  const alternativesByCategory = tool.openSourceAlternatives.reduce<
    Record<string, typeof tool.openSourceAlternatives>
  >((groups, alternative) => {
    const category = alternative.category ?? "Proprietary alternatives";
    groups[category] = groups[category] ?? [];
    groups[category].push(alternative);
    return groups;
  }, {});
  const categories = Object.keys(alternativesByCategory);

  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="py-12 md:py-16">
          <Container>
            <div className="max-w-3xl">
              <Link
                href={`/tools/${tool.slug}`}
                className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {tool.name}
              </Link>
              <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
                {tool.name} Open Source Alternatives
              </h1>
              <p className="mt-5 text-lg leading-7 text-muted-foreground">
                {tool.name} open source alternatives compare this browser-based,
                open-source-powered workflow with proprietary photo GPS, EXIF,
                metadata, and geotagging tools.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {categories.map((category) => (
                  <span
                    key={category}
                    className="rounded-md border bg-muted/30 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {category}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-10 space-y-10">
              {categories.map((category) => (
                <section key={category}>
                  <h2 className="text-2xl font-semibold">{category}</h2>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {alternativesByCategory[category].map((alternative) => (
                      <Link
                        key={alternative.slug}
                        href={`/tools/${tool.slug}/open-source-alternatives/${alternative.slug}`}
                        className="group rounded-lg border bg-background p-5 transition-colors hover:bg-accent"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted/50">
                            <Code2 className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold">
                              {tool.name} alternative to{" "}
                              {alternative.proprietaryName}
                            </h3>
                            {alternative.proprietaryType ? (
                              <p className="mt-1 text-xs font-medium text-muted-foreground">
                                {alternative.proprietaryType}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-muted-foreground">
                          {alternative.shortDescription}
                        </p>
                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
                          Read research
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
