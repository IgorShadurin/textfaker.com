import { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageLayout } from "@/components/page-layout";
import { Section, SectionHeading } from "@/components/ui/section";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ContactForm } from "@/components/contact-form";
import { Mail, MessageCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us | TextFaker: Free Text Message Generator",
  description:
    "Get in touch with the TextFaker team for support, feedback, or inquiries about our free fake text message generator.",
  keywords: [
    "TextFaker contact",
    "text message generator support",
    "fake text support",
    "customer service",
    "TextFaker team",
  ],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://textfaker.com/contact",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: "https://textfaker.com/contact",
    siteName: "TextFaker",
    title: "Contact TextFaker - Get Support for Text Message Generator",
    description:
      "Contact the TextFaker team for support, feedback, or inquiries. We're here to help you make the most of our free fake text message generator.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        width: 1200,
        height: 630,
        alt: "Contact TextFaker - Text Message Generator Support",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@Web3Igor",
    creator: "@Web3Igor",
    title: "Contact TextFaker - Get Support for Text Message Generator",
    description:
      "Contact the TextFaker team for support, feedback, or inquiries about our free fake text message generator.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        alt: "Contact TextFaker - Text Message Generator Support",
        width: 1200,
        height: 630,
      },
    ],
  },
  other: {
    "article:section": "Support",
    "linkedin:owner": "TextFaker",
    "pinterest:rich_pin": "true",
    "theme-color": "#3b82f6",
    // Contact-specific structured data
    "contact:email": "igor.shadurin@gmail.com",
    "contact:type": "customer service",
  },
};

/**
 * Contact page component
 */
export default function ContactPage() {
  return (
    <PageLayout>
      <Section>
        <Container>
          <SectionHeading
            title="Contact Us"
            description="We'd love to hear from you. Fill out the form below or reach out directly."
          />

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {/* Contact Information */}
            <div className="lg:col-span-1">
              <div className="space-y-8">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start space-x-4">
                      <div className="rounded-full bg-primary/10 p-3">
                        <Mail className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-medium mb-1">Email</h3>
                        <p className="text-muted-foreground">
                          <a
                            href="mailto:igor.shadurin@gmail.com"
                            className="hover:text-primary"
                          >
                            igor.shadurin@gmail.com
                          </a>
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start space-x-4">
                      <div className="rounded-full bg-primary/10 p-3">
                        <MessageCircle className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-medium mb-1">Support</h3>
                        <p className="text-muted-foreground">
                          Questions about TextFaker? We&apos;re here to help with
                          any issues or feature requests.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Send us a message</CardTitle>
                  <CardDescription>
                    We&apos;ll respond to your inquiry as soon as possible.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ContactForm />
                </CardContent>
              </Card>
            </div>
          </div>
        </Container>
      </Section>
    </PageLayout>
  );
}
