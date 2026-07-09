import { ToolComparisonIndex } from "@/components/tools/tool-comparison-index";
import { getToolBySlug, getToolComparisonIndexUrl, tools } from "@/lib/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return tools
    .filter((tool) => tool.comparisons.length > 0)
    .map((tool) => ({
      slug: tool.slug,
    }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    return {
      title: "Tool Comparisons Not Found",
    };
  }

  const title = `${tool.name} Comparisons`;
  const description = `${tool.name} comparisons for choosing between this browser tool and related GPS, metadata viewer, and geotagging workflows.`;
  const url = getToolComparisonIndexUrl(tool);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "TextFaker",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ToolComparisonIndexPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool || tool.comparisons.length === 0) {
    notFound();
  }

  return <ToolComparisonIndex tool={tool} />;
}
