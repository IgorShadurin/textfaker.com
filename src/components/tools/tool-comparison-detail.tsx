import { PageLayout } from "@/components/page-layout";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { ToolDecisionTable } from "@/components/tools/tool-decision-table";
import type { ToolComparison, ToolDefinition } from "@/lib/tools";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";

type ToolComparisonDetailProps = {
  comparison: ToolComparison;
  tool: ToolDefinition;
};

export function ToolComparisonDetail({
  comparison,
  tool,
}: ToolComparisonDetailProps) {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="py-12 md:py-16">
          <Container>
            <article className="max-w-5xl">
              <Link
                href={`/tools/${tool.slug}/comparison`}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                {tool.name} comparisons
              </Link>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{comparison.category}</Badge>
                <span className="text-sm text-muted-foreground">
                  {comparison.competitorType}
                </span>
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">
                {tool.name} vs {comparison.competitorName}
              </h1>

              <div className="mt-6 space-y-4 text-lg leading-8 text-muted-foreground">
                <p>
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    {tool.name}
                  </Link>{" "}
                  is the baseline in this comparison: {tool.cardDescription}
                </p>
                <p>{comparison.shortDescription}</p>
              </div>

              {comparison.detailImage ? (
                <figure className="mt-8 overflow-hidden rounded-lg border bg-muted/30">
                  <Image
                    src={comparison.detailImage.src}
                    alt={comparison.detailImage.alt}
                    width={comparison.detailImage.width}
                    height={comparison.detailImage.height}
                    sizes="(min-width: 1024px) 960px, 100vw"
                    className="aspect-video w-full object-cover"
                  />
                </figure>
              ) : null}

              <section className="mt-10 rounded-lg border bg-muted/30 p-5 md:p-6">
                <h2 className="text-2xl font-semibold">Quick verdict</h2>
                <p className="mt-3 leading-7 text-muted-foreground">
                  {comparison.conclusion}
                </p>
              </section>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <section className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    How {tool.name} fits
                  </h2>
                  <p className="mt-3 leading-7 text-muted-foreground">
                    {comparison.ourSummary}
                  </p>
                </section>

                <section className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    How {comparison.competitorName} fits
                  </h2>
                  <p className="mt-3 leading-7 text-muted-foreground">
                    {comparison.competitorSummary}
                  </p>
                </section>
              </div>

              <section className="mt-10">
                <h2 className="text-2xl font-semibold">
                  Side-by-side comparison
                </h2>
                <ToolDecisionTable
                  comparedName={comparison.competitorName}
                  comparedTypeLabel="Competitor workflow"
                  rows={comparison.comparisonRows}
                  toolName={tool.name}
                />
              </section>

              <section className="mt-10 grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    Use {tool.name} when
                  </h2>
                  <Checklist items={comparison.ourBestFor} />
                </div>
                <div className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    Use {comparison.competitorName} when
                  </h2>
                  <Checklist items={comparison.competitorBestFor} />
                </div>
              </section>

              <section className="mt-10 space-y-8">
                <h2 className="text-2xl font-semibold">Detailed comparison</h2>
                {comparison.analysisSections.map((section) => (
                  <section key={section.title} className="space-y-3">
                    <h3 className="text-xl font-semibold">{section.title}</h3>
                    {section.paragraphs.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="leading-7 text-muted-foreground"
                      >
                        {paragraph}
                      </p>
                    ))}
                    {section.bullets ? (
                      <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                        {section.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}
              </section>

              <section className="mt-10 rounded-lg border bg-background p-5">
                <h2 className="text-2xl font-semibold">Research notes</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
                  {comparison.researchNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </section>

              <details className="mt-10 rounded-lg border bg-muted/30 p-5">
                <summary className="cursor-pointer text-2xl font-semibold">
                  Official source
                </summary>
                <div className="mt-3">
                  <p className="leading-7 text-muted-foreground">
                    The only outbound competitor link on this page is placed
                    here for source checking after the comparison.
                  </p>
                  <a
                    href={comparison.competitorUrl}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 hover:text-foreground/80"
                  >
                    Official {comparison.competitorName} source
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </details>
            </article>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}

function Checklist({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
