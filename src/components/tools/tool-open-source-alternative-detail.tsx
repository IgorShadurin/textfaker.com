import { PageLayout } from "@/components/page-layout";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { ToolDecisionTable } from "@/components/tools/tool-decision-table";
import type { ToolDefinition, ToolOpenSourceAlternative } from "@/lib/tools";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";

type ToolOpenSourceAlternativeDetailProps = {
  alternative: ToolOpenSourceAlternative;
  tool: ToolDefinition;
};

export function ToolOpenSourceAlternativeDetail({
  alternative,
  tool,
}: ToolOpenSourceAlternativeDetailProps) {
  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="py-12 md:py-16">
          <Container>
            <article className="max-w-5xl">
              <Link
                href={`/tools/${tool.slug}/open-source-alternatives`}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                {tool.name} open source alternatives
              </Link>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Badge variant="outline">{alternative.category}</Badge>
                <span className="text-sm text-muted-foreground">
                  {alternative.proprietaryType}
                </span>
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">
                {alternative.primaryKeyword}
              </h1>

              <div className="mt-6 space-y-4 text-lg leading-8 text-muted-foreground">
                <p>
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    {tool.name}
                  </Link>{" "}
                  is a browser-based alternative for users who need this focused
                  result without installing a proprietary desktop app or
                  entering a larger hosted workflow.
                </p>
                <p>
                  This research compares that workflow with{" "}
                  {alternative.proprietaryName} while keeping the outbound
                  source link at the bottom after the analysis.
                </p>
              </div>

              {alternative.detailImage ? (
                <figure className="mt-8 overflow-hidden rounded-lg border bg-muted/30">
                  <Image
                    src={alternative.detailImage.src}
                    alt={alternative.detailImage.alt}
                    width={alternative.detailImage.width}
                    height={alternative.detailImage.height}
                    sizes="(min-width: 1024px) 960px, 100vw"
                    className="aspect-video w-full object-cover"
                  />
                </figure>
              ) : null}

              <div className="mt-10 grid gap-4 md:grid-cols-2">
                <section className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    Why {tool.name} fits
                  </h2>
                  <p className="mt-3 leading-7 text-muted-foreground">
                    {alternative.ourSummary}
                  </p>
                </section>

                <section className="rounded-lg border bg-background p-5">
                  <h2 className="text-2xl font-semibold">
                    What {alternative.proprietaryName} offers
                  </h2>
                  <p className="mt-3 leading-7 text-muted-foreground">
                    {alternative.proprietarySummary}
                  </p>
                </section>
              </div>

              <section className="mt-10">
                <h2 className="text-2xl font-semibold">
                  Open alternative signals
                </h2>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {alternative.alternativeSignals.map((signal) => (
                    <div
                      key={signal.label}
                      className="rounded-lg border bg-background p-4"
                    >
                      <h3 className="text-base font-semibold">
                        {signal.label}
                      </h3>
                      <div className="mt-3 grid gap-3 text-sm leading-6 md:grid-cols-2">
                        <p className="text-muted-foreground">
                          <span className="block font-medium text-foreground">
                            {tool.name}
                          </span>
                          {signal.ourValue}
                        </p>
                        <p className="text-muted-foreground">
                          <span className="block font-medium text-foreground">
                            {alternative.proprietaryName}
                          </span>
                          {signal.proprietaryValue}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="mt-10 overflow-hidden rounded-lg border">
                <h2 className="sr-only">Decision guide</h2>
                <div className="grid border-b bg-muted/40 px-4 py-3 text-sm font-semibold md:grid-cols-[1fr_1fr]">
                  <span>Use {tool.name} when</span>
                  <span>Use {alternative.proprietaryName} when</span>
                </div>
                <div className="grid gap-3 px-4 py-4 text-sm md:grid-cols-[1fr_1fr]">
                  <p className="text-muted-foreground">
                    {alternative.bestForOurTool}
                  </p>
                  <p className="text-muted-foreground">
                    {alternative.bestForProprietaryTool}
                  </p>
                </div>
              </section>

              <section className="mt-10">
                <h2 className="text-2xl font-semibold">
                  Side-by-side open source alternative comparison
                </h2>
                <ToolDecisionTable
                  comparedName={alternative.proprietaryName}
                  comparedTypeLabel="Proprietary workflow"
                  rows={alternative.comparisonRows}
                  toolName={tool.name}
                />
              </section>

              <section className="mt-10 space-y-8">
                <h2 className="text-2xl font-semibold">Detailed research</h2>
                {alternative.analysisSections.map((section) => (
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
                      <Checklist items={section.bullets} />
                    ) : null}
                  </section>
                ))}
              </section>

              <section className="mt-10 rounded-lg border bg-muted/30 p-5">
                <h2 className="text-2xl font-semibold">Research notes</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
                  {alternative.researchNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </section>

              <details className="mt-10 rounded-lg border bg-background p-5">
                <summary className="cursor-pointer text-2xl font-semibold">
                  Official source
                </summary>
                <div className="mt-3">
                  <p className="leading-7 text-muted-foreground">
                    The proprietary product link is included once here for
                    source checking after the alternative analysis.
                  </p>
                  <a
                    href={alternative.proprietaryUrl}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 hover:text-foreground/80"
                  >
                    Official {alternative.proprietaryName} source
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
    <ul className="list-none space-y-2 pl-0 text-muted-foreground">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
