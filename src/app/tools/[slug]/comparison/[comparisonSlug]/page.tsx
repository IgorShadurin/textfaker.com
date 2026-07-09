import { ToolComparisonDetail } from "@/components/tools/tool-comparison-detail";
import {
  getToolBySlug,
  getToolComparisonBySlug,
  getToolComparisonUrl,
  getToolImageUrl,
  tools,
} from "@/lib/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    comparisonSlug: string;
    slug: string;
  }>;
};

export function generateStaticParams() {
  return tools.flatMap((tool) =>
    tool.comparisons.map((comparison) => ({
      slug: tool.slug,
      comparisonSlug: comparison.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { comparisonSlug, slug } = await params;
  const tool = getToolBySlug(slug);
  const comparison = tool
    ? getToolComparisonBySlug(tool, comparisonSlug)
    : undefined;

  if (!tool || !comparison) {
    return {
      title: "Tool Comparison Not Found",
    };
  }

  const title = `${tool.name} vs ${comparison.competitorName}`;
  const description = `${tool.name} vs ${comparison.competitorName}: compare this focused browser GPS coordinate workflow with ${comparison.competitorName} for metadata and location tasks.`;
  const url = getToolComparisonUrl(tool, comparison);
  const imageUrl = getToolImageUrl(comparison.detailImage);
  const imageMetadata =
    imageUrl && comparison.detailImage
      ? [
          {
            url: imageUrl,
            width: comparison.detailImage.width,
            height: comparison.detailImage.height,
            alt: comparison.detailImage.alt,
          },
        ]
      : undefined;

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
      type: "article",
      siteName: "TextFaker",
      images: imageMetadata,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function ToolComparisonDetailPage({ params }: PageProps) {
  const { comparisonSlug, slug } = await params;
  const tool = getToolBySlug(slug);
  const comparison = tool
    ? getToolComparisonBySlug(tool, comparisonSlug)
    : undefined;

  if (!tool || !comparison) {
    notFound();
  }

  return <ToolComparisonDetail tool={tool} comparison={comparison} />;
}
