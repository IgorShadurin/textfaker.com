import { Container } from "@/components/ui/container";
import { PageLayout } from "@/components/page-layout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us | TextFaker: Free Fake Text Message Generator",
  description:
    "Learn about TextFaker, our mission to provide free tools for content creators to generate realistic fake text messages for educational and creative purposes.",
  keywords: [
    "TextFaker about",
    "fake text message company",
    "text generator mission",
    "content creation tools",
    "text message team",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://textfaker.com/about",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: "https://textfaker.com/about",
    siteName: "TextFaker",
    title: "About TextFaker - Free Text Message Generator",
    description:
      "Discover TextFaker's mission to provide free and accessible tools for creating realistic fake text messages for content creation and education.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        width: 1200,
        height: 630,
        alt: "About TextFaker - Free Text Message Generator",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@TextFaker",
    creator: "@TextFaker",
    title: "About TextFaker - Free Text Message Generator",
    description:
      "Discover TextFaker's mission to provide free tools for creating realistic fake text messages.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        alt: "About TextFaker - Free Text Message Generator",
        width: 1200,
        height: 630,
      },
    ],
  },
  other: {
    "article:section": "Company",
    "article:author": "TextFaker Team",
    "article:published_time": "2025-01-23T00:00:00.000Z",
    "article:modified_time": "2025-01-23T00:00:00.000Z",
    "linkedin:owner": "TextFaker",
    "pinterest:rich_pin": "true",
    "theme-color": "#3b82f6",
  },
};

/**
 * About page component explaining TextFaker's mission and story
 */
export default function AboutPage() {
  return (
    <PageLayout>
      <Container className="py-12 md:py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            About TextFaker
          </h1>
          <p className="mt-4 text-muted-foreground md:text-lg">
            Free and reliable fake text message generation for everyone
          </p>
        </div>

        <div className="mx-auto max-w-3xl mt-10 md:mt-16 space-y-10">
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Our Mission</h2>
            <p>
              At TextFaker, we believe that creative tools should be accessible
              to everyone. Our mission is to provide a free, easy-to-use
              platform for generating realistic fake text messages that help
              content creators, educators, and storytellers bring their ideas to
              life.
            </p>
            <p>
              We&apos;re committed to supporting content creators, educators,
              and anyone who needs realistic text message mockups for legitimate
              purposes such as storytelling, education, presentations, and
              creative projects.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">The Problem We Solve</h2>
            <div className="relative h-64 w-full my-6 rounded-lg overflow-hidden bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-lg font-medium mb-2">📱 → ✨</p>
                  <p className="text-base text-muted-foreground">
                    Ideas → Realistic Text Messages
                  </p>
                </div>
              </div>
            </div>
            <p>
              Content creators and educators often need realistic text message
              mockups for their projects, but creating them can be
              time-consuming and require specialized software or design skills.
            </p>
            <p>
              TextFaker eliminates this barrier by providing an intuitive
              interface that generates realistic iPhone-style text messages in
              seconds, complete with customizable names, avatars, timestamps,
              and conversation flows.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Our Values</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Free & Accessible</h3>
                <p className="text-muted-foreground">
                  Our tools are completely free with no hidden fees or
                  restrictions.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Responsible Use</h3>
                <p className="text-muted-foreground">
                  We promote ethical use of our tools for creative and
                  educational purposes.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-medium">User Privacy</h3>
                <p className="text-muted-foreground">
                  We don&apos;t store your messages or personal data -
                  everything stays on your device.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Responsible Usage</h2>
            <p>
              TextFaker is designed for legitimate creative, educational, and
              entertainment purposes. We strongly encourage users to always
              disclose when content is fake to avoid spreading misinformation.
            </p>
            <p>
              Our tool should never be used to deceive, harm, or mislead others.
              We believe in empowering creativity while maintaining ethical
              standards and transparency in all content creation.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">The Technology</h2>
            <p>
              Our platform uses modern web technologies to create pixel-perfect
              text message interfaces that closely resemble real iPhone
              messaging apps. All processing happens in your browser for maximum
              privacy.
            </p>
            <p>
              The result? Professional-looking fake text messages that are
              perfect for content creation, educational materials,
              presentations, and creative storytelling - all generated instantly
              and completely free.
            </p>
          </section>
        </div>
      </Container>
    </PageLayout>
  );
}
