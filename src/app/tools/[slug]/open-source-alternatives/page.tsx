import { ToolOpenSourceAlternativeIndex } from "@/components/tools/tool-open-source-alternative-index";
import {
  getToolBySlug,
  getToolOpenSourceAlternativeIndexUrl,
  tools,
} from "@/lib/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return tools
    .filter((tool) => tool.openSourceAlternatives.length > 0)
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
      title: "Open Source Alternatives Not Found",
    };
  }

  const title = `${tool.name} Open Source Alternatives`;
  const description = `${tool.name} open source alternatives for comparing this browser-based workflow with proprietary GPS and metadata tools.`;
  const url = getToolOpenSourceAlternativeIndexUrl(tool);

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

export default async function ToolOpenSourceAlternativeIndexPage({
  params,
}: PageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool || tool.openSourceAlternatives.length === 0) {
    notFound();
  }

  return <ToolOpenSourceAlternativeIndex tool={tool} />;
}
