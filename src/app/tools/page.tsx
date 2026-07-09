import { PageLayout } from "@/components/page-layout";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { tools } from "@/lib/tools";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";

const TOOLS_PER_PAGE = 27;

export const metadata: Metadata = {
  title: "Tools | TextFaker",
  description:
    "Browse TextFaker tools for photo metadata, message creation, and practical browser utilities.",
  alternates: {
    canonical: "https://textfaker.com/tools",
  },
  openGraph: {
    title: "Tools",
    description:
      "Browse TextFaker tools for photo metadata, message creation, and practical browser utilities.",
    url: "https://textfaker.com/tools",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tools",
    description:
      "Browse TextFaker tools for photo metadata, message creation, and practical browser utilities.",
  },
};

type ToolsPageProps = {
  searchParams?: Promise<{
    page?: string | string[];
  }>;
};

function parsePageNumber(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const pageNumber = Number.parseInt(rawValue ?? "1", 10);
  return Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1;
}

function getPageHref(page: number) {
  return page <= 1 ? "/tools" : `/tools?page=${page}`;
}

function getVisiblePages(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);
  for (let page = currentPage - 2; page <= currentPage + 2; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }
  return Array.from(pages).sort((left, right) => left - right);
}

function ToolsPagination({
  currentPage,
  totalPages,
}: {
  currentPage: number;
  totalPages: number;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const visiblePages = getVisiblePages(currentPage, totalPages);
  return (
    <nav
      aria-label="Tools pagination"
      className="flex flex-wrap items-center gap-2"
    >
      {currentPage > 1 ? (
        <Link
          href={getPageHref(currentPage - 1)}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium text-muted-foreground opacity-60">
          <ChevronLeft className="h-4 w-4" />
          Previous
        </span>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {visiblePages.map((page, index) => {
          const previousPage = visiblePages[index - 1] ?? 0;
          const shouldShowGap = previousPage > 0 && page - previousPage > 1;

          return (
            <div key={page} className="flex items-center gap-2">
              {shouldShowGap ? (
                <span className="px-1 text-sm text-muted-foreground">...</span>
              ) : null}
              <Link
                href={getPageHref(page)}
                aria-current={page === currentPage ? "page" : undefined}
                className={
                  page === currentPage
                    ? "inline-flex h-10 min-w-10 items-center justify-center rounded-md border bg-foreground px-3 text-sm font-semibold text-background"
                    : "inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent"
                }
              >
                {page}
              </Link>
            </div>
          );
        })}
      </div>

      {currentPage < totalPages ? (
        <Link
          href={getPageHref(currentPage + 1)}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium text-muted-foreground opacity-60">
          Next
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}

export default async function ToolsPage({ searchParams }: ToolsPageProps) {
  const params = await searchParams;
  const totalPages = Math.ceil(tools.length / TOOLS_PER_PAGE);
  const requestedPage = parsePageNumber(params?.page);
  const currentPage = Math.min(requestedPage, totalPages);
  const startIndex = (currentPage - 1) * TOOLS_PER_PAGE;
  const visibleTools = tools.slice(startIndex, startIndex + TOOLS_PER_PAGE);
  const startItem = startIndex + 1;
  const endItem = Math.min(startIndex + visibleTools.length, tools.length);

  return (
    <PageLayout>
      <main className="flex-1">
        <Section className="py-12 md:py-16">
          <Container>
            <div className="max-w-3xl">
              <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                Tools
              </h1>
              <p className="mt-4 text-lg leading-7 text-muted-foreground">
                Practical browser tools from TextFaker. Each tool has its own
                reusable page at /tools/[tool-name].
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {startItem}-{endItem} of {tools.length} tools
              </p>
              <ToolsPagination
                currentPage={currentPage}
                totalPages={totalPages}
              />
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visibleTools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="group rounded-lg border bg-background p-5 transition-colors hover:bg-accent"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <h2 className="text-lg font-semibold">{tool.name}</h2>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {tool.cardDescription}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
                    Open tool
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-10 flex justify-center">
              <ToolsPagination
                currentPage={currentPage}
                totalPages={totalPages}
              />
            </div>
          </Container>
        </Section>
      </main>
    </PageLayout>
  );
}
