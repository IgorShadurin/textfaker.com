import { PageLayout } from "@/components/page-layout";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import type { ToolDefinition } from "@/lib/tools";
import { getToolPreviewImageUrl, getToolUrl } from "@/lib/tools";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type ToolPageProps = {
  tool: ToolDefinition;
  children: ReactNode;
};

export function ToolPage({ tool, children }: ToolPageProps) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    url: getToolUrl(tool),
    description: tool.description,
    image: getToolPreviewImageUrl(tool),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web Browser",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: {
      "@type": "Organization",
      name: "TextFaker",
      url: "https://textfaker.com",
    },
  };

  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="pt-10 pb-8">
          <Container>
            <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(220px,320px)]">
              <div className="max-w-4xl">
                <Link
                  href="/tools"
                  className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Tools
                </Link>
                <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
                  {tool.name}
                </h1>
                <div className="mt-5 space-y-3 text-base leading-7 text-muted-foreground md:text-lg">
                  <p>{tool.intro[0]}</p>
                  <p>{tool.intro[1]}</p>
                </div>
              </div>

              {tool.previewImage ? (
                <figure className="justify-self-start md:justify-self-end">
                  <Image
                    src={tool.previewImage.src}
                    alt={tool.previewImage.alt}
                    width={tool.previewImage.width}
                    height={tool.previewImage.height}
                    priority
                    sizes="(min-width: 768px) 320px, 72vw"
                    className="aspect-square w-full max-w-72 rounded-lg border bg-muted object-cover shadow-sm md:max-w-80"
                  />
                </figure>
              ) : null}
            </div>
          </Container>
        </Section>

        <Section className="pt-0">
          <Container>{children}</Container>
        </Section>

        {tool.sampleResultImage ? (
          <Section className="pt-0">
            <Container>
              <section className="max-w-5xl overflow-hidden rounded-lg border bg-background">
                <div className="grid gap-0 md:grid-cols-[minmax(0,0.85fr)_minmax(280px,1.15fr)]">
                  <div className="p-5 md:p-6">
                    <h2 className="text-2xl font-semibold">
                      Sample result preview
                    </h2>
                    <p className="mt-3 leading-7 text-muted-foreground">
                      A generated preview of the kind of metadata result this
                      tool is designed to surface: coordinate formats, altitude
                      when available, and map actions in one place.
                    </p>
                  </div>
                  <Image
                    src={tool.sampleResultImage.src}
                    alt={tool.sampleResultImage.alt}
                    width={tool.sampleResultImage.width}
                    height={tool.sampleResultImage.height}
                    sizes="(min-width: 1024px) 560px, 100vw"
                    className="aspect-video h-full w-full object-cover"
                  />
                </div>
              </section>
            </Container>
          </Section>
        ) : null}

        <Section className="pt-0">
          <Container>
            <details
              open
              className="max-w-5xl rounded-lg border bg-muted/30 p-4 md:p-6"
            >
              <summary className="cursor-pointer text-xl font-semibold">
                {tool.helperTitle}
              </summary>
              <div className="mt-6 space-y-8">
                {tool.helperSections.map((section) => (
                  <section key={section.title} className="space-y-3">
                    <h2 className="text-2xl font-semibold">{section.title}</h2>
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

                <details className="rounded-md border bg-background/60">
                  <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                    References
                  </summary>
                  <ul className="divide-y border-t text-sm">
                    {tool.references.map((reference) => (
                      <li key={reference.url} className="relative">
                        <a
                          href={reference.url}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          aria-describedby={`reference-${
                            tool.slug
                          }-${reference.label
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")}`}
                          className="group block px-3 py-2 font-normal text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline"
                        >
                          {reference.label}
                          <span
                            id={`reference-${tool.slug}-${reference.label
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "-")}`}
                            className="pointer-events-none absolute left-3 right-3 top-full z-10 mt-1 hidden rounded-md border bg-popover px-3 py-2 text-xs leading-5 text-popover-foreground shadow-md group-hover:block group-focus-visible:block"
                          >
                            {reference.description}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            </details>

            {tool.comparisons.length > 0 ? (
              <div className="mt-5 max-w-5xl rounded-lg border bg-background p-4 md:p-5">
                <h2 className="text-xl font-semibold">Compare {tool.name}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Review this tool beside related online utilities, dedicated
                  apps, and adjacent workflows.
                </p>
                <Link
                  href={`/tools/${tool.slug}/comparison`}
                  className="mt-3 inline-flex text-sm font-medium underline underline-offset-4 hover:text-foreground/80"
                >
                  Compare {tool.name} with other tools
                </Link>
              </div>
            ) : null}

            {tool.openSourceAlternatives.length > 0 ? (
              <div className="mt-5 max-w-5xl rounded-lg border bg-background p-4 md:p-5">
                <h2 className="text-xl font-semibold">
                  Open Source Alternatives
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Compare this focused browser workflow with proprietary
                  software and online tools that solve similar jobs.
                </p>
                <Link
                  href={`/tools/${tool.slug}/open-source-alternatives`}
                  className="mt-3 inline-flex text-sm font-medium underline underline-offset-4 hover:text-foreground/80"
                >
                  View {tool.name} open source alternatives
                </Link>
              </div>
            ) : null}
          </Container>
        </Section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </main>
    </PageLayout>
  );
}
