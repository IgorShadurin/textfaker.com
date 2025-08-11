import { MetadataRoute } from "next";

/**
 * Generate sitemap for search engines
 * This helps search engines discover and index all pages
 * Includes all main pages and comparison pages for SEO
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://textfaker.com";
  const currentDate = new Date("2025-08-11");

  return [
    // Main pages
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

    // Legal pages
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date("2025-08-11"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date("2025-08-11"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
