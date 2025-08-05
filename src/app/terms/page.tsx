import { Container } from "@/components/ui/container";
import { PageLayout } from "@/components/page-layout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | TextFaker: Free Text Message Generator",
  description:
    "Terms of Service for TextFaker. Read our terms and conditions for using our free fake text message generator.",
  keywords: [
    "TextFaker terms of service",
    "text message generator terms",
    "fake text terms",
    "user agreement",
    "service conditions",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://textfaker.com/terms",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: "https://textfaker.com/terms",
    siteName: "TextFaker",
    title: "TextFaker Terms of Service - User Agreement & Conditions",
    description:
      "Read TextFaker's Terms of Service to understand the terms and conditions for using our free fake text message generator.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        width: 1200,
        height: 630,
        alt: "TextFaker Terms of Service - User Agreement",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@TextFaker",
    creator: "@TextFaker",
    title: "TextFaker Terms of Service - User Agreement & Conditions",
    description:
      "Read TextFaker's Terms of Service for our free fake text message generator.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        alt: "TextFaker Terms of Service - User Agreement",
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
    "theme-color": "#3b82f6",
    "document:type": "Terms of Service",
    "document:last_updated": "2025-01-21",
  },
};

/**
 * Terms of Service page component
 */
export default function TermsPage() {
  return (
    <PageLayout>
      <Container className="py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl text-center">
            Terms of Service
          </h1>
          <p className="mt-4 text-muted-foreground md:text-lg text-center">
            Last updated: January 21, 2025
          </p>

          <div className="mt-10 md:mt-16 space-y-8 prose dark:prose-invert max-w-none">
            <section>
              <h2 className="text-2xl font-semibold">Acceptance of Terms</h2>
              <p>
                By accessing and using TextFaker (&quot;the Service&quot;), you
                accept and agree to be bound by the terms and provision of this
                agreement. If you do not agree to abide by the above, please do
                not use this service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Description of Service</h2>
              <p>
                TextFaker is a free fake text message generator that helps users
                create realistic text message mockups for various purposes
                including content creation, education, and entertainment. Our
                service allows you to generate convincing fake iPhone and
                Android text message conversations.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Service Usage</h2>
              <p>
                TextFaker does not require user accounts or registration. The
                service operates entirely in your browser without storing any
                personal data or generated content on our servers. You can use
                the service immediately without providing any personal
                information.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Acceptable Use Policy</h2>
              <p>When using TextFaker, you agree NOT to:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Create content that is illegal, harmful, threatening, abusive,
                  or violates any laws
                </li>
                <li>
                  Create content that promotes hate speech, harassment, or
                  discrimination
                </li>
                <li>
                  Use the service for fraudulent, deceptive, or malicious
                  purposes
                </li>
                <li>
                  Create content intended to deceive others for harmful purposes
                </li>
                <li>
                  Attempt to reverse engineer, hack, or compromise our service
                  security
                </li>
                <li>
                  Use automated systems to access the service without
                  authorization
                </li>
                <li>
                  Use the service in a way that could damage our reputation or
                  services
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                Content and Intellectual Property
              </h2>
              <p>
                <strong>Your Content:</strong> You retain all rights to the text
                message content you create using TextFaker. No personal data or
                content is stored on our servers - everything is generated
                locally in your browser.
              </p>
              <p>
                <strong>Generated Content:</strong> You own the fake text
                message images you create and download through our service. You
                are responsible for using this content ethically and legally.
              </p>
              <p>
                <strong>Our Content:</strong> All aspects of TextFaker,
                including our technology, interface, and branding, are protected
                by intellectual property laws and remain our exclusive property.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Free Service</h2>
              <p>
                TextFaker is provided as a free service. There are no
                subscription fees, hidden costs, or premium features. We reserve
                the right to introduce optional premium features in the future,
                but the core text message generation functionality will remain
                free.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Service Availability</h2>
              <p>
                While we strive to maintain high service availability, we cannot
                guarantee uninterrupted access to TextFaker. We may need to
                perform maintenance, updates, or address technical issues that
                could temporarily affect service availability.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Privacy and Data</h2>
              <p>
                Your privacy is important to us. Our collection and use of
                personal information is governed by our Privacy Policy, which is
                incorporated into these Terms of Service by reference.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                Disclaimers and Limitations
              </h2>
              <p>
                <strong>Service Disclaimer:</strong> TextFaker is provided
                &quot;as is&quot; without warranties of any kind. We do not
                guarantee that the service will meet your specific requirements
                or be error-free.
              </p>
              <p>
                <strong>Limitation of Liability:</strong> In no event shall
                TextFaker be liable for any indirect, incidental, special, or
                consequential damages arising from your use of the service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Termination</h2>
              <p>
                Either party may terminate this agreement at any time. Upon
                termination:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Your access to the service may be restricted</li>
                <li>
                  Since no content is stored on our servers, there is nothing to
                  delete
                </li>
                <li>
                  These terms will no longer apply to your use of the service
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Changes to Terms</h2>
              <p>
                We reserve the right to modify these terms at any time. We will
                notify users of material changes through the service or our
                website. Continued use of TextFaker after changes constitutes
                acceptance of the new terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Governing Law</h2>
              <p>
                These terms are governed by and construed in accordance with
                applicable laws. Any disputes will be resolved through binding
                arbitration.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Contact Information</h2>
              <p>
                If you have questions about these Terms of Service, please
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
