import { ToolOpenSourceAlternativeDetail } from "@/components/tools/tool-open-source-alternative-detail";
import {
  getToolBySlug,
  getToolImageUrl,
  getToolOpenSourceAlternativeBySlug,
  getToolOpenSourceAlternativeUrl,
  tools,
} from "@/lib/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    alternativeSlug: string;
    slug: string;
  }>;
};

export function generateStaticParams() {
  return tools.flatMap((tool) =>
    tool.openSourceAlternatives.map((alternative) => ({
      slug: tool.slug,
      alternativeSlug: alternative.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { alternativeSlug, slug } = await params;
  const tool = getToolBySlug(slug);
  const alternative = tool
    ? getToolOpenSourceAlternativeBySlug(tool, alternativeSlug)
    : undefined;

  if (!tool || !alternative) {
    return {
      title: "Open Source Alternatives Not Found",
    };
  }

  const title = alternative.primaryKeyword;
  const description = `${alternative.primaryKeyword}: researched comparison of ${tool.name} and ${alternative.proprietaryName} for users who want a focused browser-based workflow.`;
  const url = getToolOpenSourceAlternativeUrl(tool, alternative);
  const imageUrl = getToolImageUrl(alternative.detailImage);
  const imageMetadata =
    imageUrl && alternative.detailImage
      ? [
          {
            url: imageUrl,
            width: alternative.detailImage.width,
            height: alternative.detailImage.height,
            alt: alternative.detailImage.alt,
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

export default async function ToolOpenSourceAlternativeDetailPage({
  params,
}: PageProps) {
  const { alternativeSlug, slug } = await params;
  const tool = getToolBySlug(slug);
  const alternative = tool
    ? getToolOpenSourceAlternativeBySlug(tool, alternativeSlug)
    : undefined;

  if (!tool || !alternative) {
    notFound();
  }

  return (
    <ToolOpenSourceAlternativeDetail tool={tool} alternative={alternative} />
  );
}
