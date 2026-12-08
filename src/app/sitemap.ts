import { MetadataRoute } from "next";
import { tools } from "@/lib/tools";

/**
 * Generate sitemap for search engines
 * This helps search engines discover and index all pages
 * Includes all main pages and tool SEO page families
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://textfaker.com";
  const currentDate = new Date("2026-02-05");

  return [
    // Main pages
    {url: baseUrl + "/chat", changeFrequency: "monthly", priority: 0.8},
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/sizing`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...tools.map((tool) => ({
      url: `${baseUrl}/tools/${tool.slug}`,
      lastModified: currentDate,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...tools
      .filter((tool) => tool.comparisons.length > 0)
      .map((tool) => ({
        url: `${baseUrl}/tools/${tool.slug}/comparison`,
        lastModified: currentDate,
        changeFrequency: "monthly" as const,
        priority: 0.65,
      })),
    ...tools.flatMap((tool) =>
      tool.comparisons.map((comparison) => ({
        url: `${baseUrl}/tools/${tool.slug}/comparison/${comparison.slug}`,
        lastModified: currentDate,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }))
    ),
    ...tools
      .filter((tool) => tool.openSourceAlternatives.length > 0)
      .map((tool) => ({
        url: `${baseUrl}/tools/${tool.slug}/open-source-alternatives`,
        lastModified: currentDate,
        changeFrequency: "monthly" as const,
        priority: 0.65,
      })),
    ...tools.flatMap((tool) =>
      tool.openSourceAlternatives.map((alternative) => ({
        url: `${baseUrl}/tools/${tool.slug}/open-source-alternatives/${alternative.slug}`,
        lastModified: currentDate,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }))
    ),

    // Comparison pages for SEO - high priority for competitive terms
    {
      url: `${baseUrl}/textfaker-vs-postfully`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/textfaker-vs-ifaketextmessage`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.9,
    },

    // Keyword-targeted SEO pages
    {
      url: `${baseUrl}/how-to-make-fake-text-messages`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/fake-text-message`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/fake-text-generator`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/fake-message-sender`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/fake-sms`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/imessage-generator`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/fake-iphone-text-generator`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pretend-text`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/fake-text-message-ipad`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/fake-text-message-with-boyfriend`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/sms-simulator`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/real-text-message-generator`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },

    // Legal pages
    {
      url: `${baseUrl}/privacy`,
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/refund-cancellation-policy`,
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
