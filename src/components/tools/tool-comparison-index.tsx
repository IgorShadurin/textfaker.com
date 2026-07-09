import { PageLayout } from "@/components/page-layout";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import type { ToolDefinition } from "@/lib/tools";
import Link from "next/link";
import { ArrowRight, Scale } from "lucide-react";

type ToolComparisonIndexProps = {
  tool: ToolDefinition;
};

export function ToolComparisonIndex({ tool }: ToolComparisonIndexProps) {
  const comparisonsByCategory = tool.comparisons.reduce<
    Record<string, typeof tool.comparisons>
  >((groups, comparison) => {
    groups[comparison.category] = groups[comparison.category] ?? [];
    groups[comparison.category].push(comparison);
    return groups;
  }, {});
  const categories = Object.keys(comparisonsByCategory);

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
                {tool.name} Comparisons
              </h1>
              <p className="mt-5 text-lg leading-7 text-muted-foreground">
                {tool.name} comparisons help you choose between a focused web
                tool and related photo metadata, EXIF, GPS viewer, and
                geotagging tools. The list is grouped by tool type so browser
                viewers, metadata editors, technical inspectors, and desktop
                catalog apps are not treated as the same kind of alternative.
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
                    {comparisonsByCategory[category].map((comparison) => (
                      <Link
                        key={comparison.slug}
                        href={`/tools/${tool.slug}/comparison/${comparison.slug}`}
                        className="group rounded-lg border bg-background p-5 transition-colors hover:bg-accent"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted/50">
                            <Scale className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold">
                              {tool.name} vs {comparison.competitorName}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-muted-foreground">
                              {comparison.competitorType}
                            </p>
                          </div>
                        </div>
                        <p className="mt-4 text-sm leading-6 text-muted-foreground">
                          {comparison.shortDescription}
                        </p>
                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
                          Read comparison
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
