import { Container } from "@/components/ui/container";
import { PageLayout } from "@/components/page-layout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | TextFaker",
  description:
    "Refund and cancellation policy for TextFaker lifetime access purchases.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://textfaker.com/refund-cancellation-policy",
  },
  openGraph: {
    type: "article",
    locale: "en_US",
    url: "https://textfaker.com/refund-cancellation-policy",
    siteName: "TextFaker",
    title: "TextFaker Refund & Cancellation Policy",
    description:
      "Read TextFaker's refund and cancellation policy for one-time lifetime access purchases.",
    images: [
      {
        url: "https://textfaker.com/textfaker-og-image.png",
        width: 1200,
        height: 630,
        alt: "TextFaker Refund & Cancellation Policy",
        type: "image/png",
      },
    ],
  },
};

export default function RefundCancellationPolicyPage() {
  return (
    <PageLayout>
      <Container className="py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl text-center">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-4 text-muted-foreground md:text-lg text-center">
            Last updated: March 20, 2026
          </p>

          <div className="mt-10 md:mt-16 space-y-8 prose dark:prose-invert max-w-none">
            <section>
              <h2 className="text-2xl font-semibold">Overview</h2>
              <p>
                This policy applies to paid purchases on TextFaker, specifically
                the one-time lifetime access purchase.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">What You Purchase</h2>
              <p>
                The paid offer is a one-time payment for lifetime access to
                image generation features on the account used at checkout. There
                is no recurring subscription for this offer.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Cancellation</h2>
              <p>
                Because this is a one-time purchase and not a recurring
                subscription, there is no ongoing plan to cancel.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Refund Eligibility</h2>
              <p>You can request a refund if one of the following applies:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>A duplicate charge was made for the same purchase.</li>
                <li>
                  You were charged but lifetime access was not activated and we
                  could not resolve the issue after support review.
                </li>
                <li>
                  You request a refund within 14 days of purchase and include
                  the email used during checkout.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Non-Refundable Cases</h2>
              <p>
                Refunds may be declined in cases of abuse, fraud, or policy
                violations. This does not limit any mandatory consumer rights
                that apply under local law.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">
                How to Request a Refund
              </h2>
              <p>
                Send your request through the contact page or by email to
                igor.shadurin@gmail.com. Include:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>The email used for purchase</li>
                <li>Purchase date and amount</li>
                <li>A short reason for the request</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Processing Time</h2>
              <p>
                We review requests promptly. Approved refunds are sent back to
                the original payment method. Depending on your bank or card
                issuer, it may take several business days for the refund to
                appear.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold">Business Information</h2>
              <p>
                WOWCODED THINGS LTD
                <br />
                82A
                <br />
                James Carter Road
                <br />
                Mildenhall
                <br />
                IP28 7DE
              </p>
            </section>
          </div>
        </div>
      </Container>
    </PageLayout>
  );
}
