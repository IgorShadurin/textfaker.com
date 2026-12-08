import { Container } from "@/components/ui/container";
import { PageLayout } from "@/components/page-layout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | TextFaker: Free Text Message Generator",
  description:
    "Our privacy policy explains how TextFaker handles your data and protects your privacy while using our free fake text message generator.",
  keywords: [
    "TextFaker privacy policy",
    "data protection",
    "text message generator privacy",
    "fake text privacy",
    "GDPR compliance",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://textfaker.com/privacy",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: "https://textfaker.com/privacy",
    siteName: "TextFaker",
    title: "TextFaker Privacy Policy - Data Protection & Privacy",
    description:
      "Learn how TextFaker protects your privacy and handles your data. Our comprehensive privacy policy covers all aspects of data security and user privacy.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        width: 1200,
        height: 630,
        alt: "TextFaker Privacy Policy - Data Protection",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@Web3Igor",
    creator: "@Web3Igor",
    title: "TextFaker Privacy Policy - Data Protection & Privacy",
    description:
      "Learn how TextFaker protects your privacy and handles your data responsibly.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        alt: "TextFaker Privacy Policy - Data Protection",
        width: 1200,
        height: 630,
      },
    ],
  },
  other: {
    "article:section": "Legal",
    "article:author": "TextFaker Legal Team",
    "linkedin:owner": "TextFaker",
    "pinterest:rich_pin": "true",
    "theme-color": "#f59e0b",
    "document:type": "Privacy Policy",
    "document:last_updated": "2026-12-08",
  },
};

/**
 * Privacy Policy page component
 */
export default function PrivacyPage() {
  return (
    <PageLayout>
      <Container className="py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl text-center">
            Privacy Policy
          </h1>
          <p className="mt-4 text-muted-foreground md:text-lg text-center">
            Last updated: December 8, 2026
          </p>

          <div className="mt-10 md:mt-16 space-y-8 prose dark:prose-invert max-w-none">
            <section>
              <h2 className="text-2xl font-semibold">Introduction</h2>
              <p>
                At TextFaker, we take your privacy seriously. This Privacy
                Policy explains how we collect, use, disclose, and safeguard
                your information when you visit our website and use our free
                fake text message generator service.
              </p>
              <p>
                By using TextFaker, you consent to the data practices described
                in this Privacy Policy. If you do not agree with the practices
                described here, please do not use our services.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Information We Collect</h2>
              <p>We collect information in the following ways:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Website Usage:</strong> TextFaker operates entirely in
                  your browser and does not require account registration. We do
                  not collect or store any personal information or content you
                  create.
                </li>
                <li>
                  <strong>Generated Content:</strong> All text message content
                  you create is generated and processed entirely in your
                  browser. We do not store, access, or transmit any of your
                  generated content.
                </li>
                <li>
                  <strong>Usage Data:</strong> We may collect basic analytics
                  about website usage to improve our service, but no personal or
                  content data is included.
                </li>
                <li>
                  <strong>Device Information:</strong> We may collect
                  information about your device, including IP address, browser
                  type, and operating system for security and optimization
                  purposes.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                How We Use Your Information
              </h2>
              <p>Since we collect minimal information, we use it to:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Provide and maintain our text message generator service</li>
                <li>Ensure website functionality and performance</li>
                <li>Improve our platform and develop new features</li>
                <li>Ensure the security and integrity of our services</li>
                <li>Comply with legal obligations and protect our rights</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Chat connections and conversation screenshots</h2>
              <p>When you open the conversation editor through a chat service, that service sends your draft contact name and messages to TextFaker to prepare the preview. Manual edits and PNG rendering happen in the widget. If you download through the chat service, it receives the exported image. TextFaker stores OAuth connection records and export counts associated with your browser or account. Choose Manage connection in the widget to disconnect.</p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Content Handling</h2>
              <p>
                Your privacy is paramount to us. Here&apos;s how TextFaker
                handles content:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Videos are processed on secure servers with encryption in
                  transit and at rest
                </li>
                <li>
                  We do not store your original videos longer than necessary for
                  processing
                </li>
                <li>
                  Enhanced videos are available for download for a limited time,
                  then permanently deleted
                </li>
                <li>
                  We never use your video content for training our AI models
                  without explicit consent
                </li>
                <li>
                  Your videos are never shared with third parties for any
                  purpose
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                Data Sharing and Disclosure
              </h2>
              <p>
                We do not sell, trade, or otherwise transfer your personal
                information to third parties, except in the following
                circumstances:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>With your explicit consent</li>
                <li>
                  To trusted service providers who assist us in operating our
                  platform (under strict confidentiality agreements)
                </li>
                <li>
                  To comply with legal obligations or protect our rights and
                  safety
                </li>
                <li>
                  In connection with a business transfer (merger, acquisition,
                  etc.)
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Data Security</h2>
              <p>
                We implement comprehensive security measures to protect your
                information:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  End-to-end encryption for all video uploads and downloads
                </li>
                <li>
                  Secure cloud infrastructure with regular security audits
                </li>
                <li>Access controls limiting employee access to user data</li>
                <li>Regular security training for all team members</li>
                <li>Automated monitoring for suspicious activities</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                Your Rights and Choices
              </h2>
              <p>
                You have the following rights regarding your personal
                information:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Access and review your personal data</li>
                <li>Request correction of inaccurate information</li>
                <li>Request deletion of your account and associated data</li>
                <li>Opt out of marketing communications</li>
                <li>Request a copy of your data in a portable format</li>
              </ul>
              <p>
                To exercise any of these rights, please contact us at
                igor.shadurin@gmail.com.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Cookies and Tracking</h2>
              <p>
                We use cookies and similar technologies to enhance your
                experience and analyze our service usage. You can control cookie
                settings through your browser preferences.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                Children&apos;s Privacy
              </h2>
              <p>
                TextFaker is not intended for use by children under 13. Since we
                do not collect personal information, this policy is more about
                content appropriateness. Parents should supervise
                children&apos;s use to ensure generated content is appropriate.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will
                notify you of any material changes by posting the new Privacy
                Policy on this page and updating the &quot;Last updated&quot;
                date.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy, please
                contact us at:
              </p>
              <p>
                Email:{" "}
                <a
                  href="mailto:igor.shadurin@gmail.com"
                  className="text-primary hover:underline"
                >
                  igor.shadurin@gmail.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </Container>
    </PageLayout>
  );
}
