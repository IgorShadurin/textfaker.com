import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { TextMessageGenerator } from "@/components/text-message-generator";
import Link from "next/link";

/**
 * Main page component for TextFaker
 */
export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <Section className="pt-6 pb-12">
          <Container>
            <div className="text-center space-y-4 mb-8">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                Fake Text Message
              </h1>
              <p className="text-s md:text-xl text-muted-foreground max-w-3xl mx-auto">
                Create custom fake text messages for your content creation. Free
                preview included.
              </p>
            </div>

            {/* App */}
            <div className="mx-auto">
              <TextMessageGenerator />
            </div>
          </Container>
        </Section>

        {/* FAQ Section */}
        <Section id="faq" className="py-16">
          <Container>
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold text-center mb-12">
                Frequently Asked Questions
              </h2>

              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    How to generate fake text messages?
                  </h3>
                  <p className="text-muted-foreground">
                    Creating realistic fake text messages is easy with our Text
                    Message Generator. Start by customizing the recipient
                    avatar, recipient name, and messages using the controls on
                    the left. Add multiple messages to create a conversation,
                    then download the result as an image when you&apos;re
                    satisfied with how it looks.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    How do I make fake text messages that look real but stay
                    ethical?
                  </h3>
                  <p className="text-muted-foreground">
                    Our guide on{" "}
                    <Link
                      href="/how-to-make-fake-text-messages"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      how to make fake text messages
                    </Link>{" "}
                    covers realistic styling, clear disclosure, and safe use
                    cases for creators and educators.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    What is a fake text message generator and what can it do?
                  </h3>
                  <p className="text-muted-foreground">
                    A{" "}
                    <Link
                      href="/fake-text-generator"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      fake text generator
                    </Link>{" "}
                    helps you create realistic message mockups for content,
                    education, and product demos without sending real messages.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Can I create a fake SMS instead of iMessage?
                  </h3>
                  <p className="text-muted-foreground">
                    Yes. Our{" "}
                    <Link
                      href="/fake-sms"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      fake SMS
                    </Link>{" "}
                    guide explains the visual differences and how to keep the
                    look authentic.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Is there a fake iPhone text generator specifically for iOS
                    style?
                  </h3>
                  <p className="text-muted-foreground">
                    Yes. The{" "}
                    <Link
                      href="/fake-iphone-text-generator"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      fake iPhone text generator
                    </Link>{" "}
                    page focuses on iOS styling and export tips for creators.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Is a "real text message generator" actually real?
                  </h3>
                  <p className="text-muted-foreground">
                    It means realistic-looking mockups, not real sending. Our{" "}
                    <Link
                      href="/real-text-message-generator"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      real text message generator
                    </Link>{" "}
                    page explains the difference and safe usage.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    How do I generate viral videos?
                  </h3>
                  <p className="text-muted-foreground">
                    If you&apos;re creating short-form content, try{" "}
                    <a
                      href="https://yumcut.com/?utm_source=textfaker.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground underline underline-offset-4 hover:text-foreground/80"
                    >
                      YumCut
                    </a>
                    . It positions itself as an instant viral faceless shorts
                    builder that turns a simple idea into a ready-to-post
                    vertical story in minutes: pick a template, tweak the
                    prompt, and let it handle the hook, captions, b-roll, and
                    voiceover.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Why aren&apos;t all my messages visible in the downloaded
                    image?
                  </h3>
                  <p className="text-muted-foreground">
                    If you have multiple messages that extend beyond the visible
                    preview area, the screenshot will capture the messages
                    exactly as they appear in the preview window. The preview
                    shows a realistic phone screen size, so longer conversations
                    may not fit entirely. Consider creating multiple shorter
                    conversations or focus on the most important messages.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Is it okay to use fake text messages?
                  </h3>
                  <p className="text-muted-foreground">
                    Using fake text messages for creative content, education,
                    parody, or mockups is generally acceptable. However, you
                    should always make it clear that the messages are not real
                    to avoid spreading misinformation. Never use fake messages
                    to deceive, harm, or mislead others. Always use this tool
                    responsibly and ethically.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Is the Fake Text Message Generator free to use?
                  </h3>
                  <p className="text-muted-foreground">
                    You can generate one image for free as an anonymous visitor.
                    After that, sign in with Google to unlock one more free
                    image. If you need unlimited exports, you can activate
                    lifetime access for a one-time $4.99 payment.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    What devices and formats are supported?
                  </h3>
                  <p className="text-muted-foreground">
                    Our generator creates iPhone-style text messages by default,
                    but the interface is designed to look realistic across
                    different messaging platforms. The downloaded images are in
                    PNG format with high resolution, making them perfect for use
                    in videos, presentations, and social media content.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    Can I customize the appearance of messages?
                  </h3>
                  <p className="text-muted-foreground">
                    Yes! You can customize the recipient name, upload a custom
                    avatar, change between light and dark modes, adjust the
                    device time, battery percentage, signal strength, carrier
                    name, and connection type. You can also control whether
                    messages appear as sent or received to create realistic
                    conversations.
                  </p>
                </div>
              </div>
            </div>
          </Container>
        </Section>

        {/* Guides Section */}
        <Section className="py-16 bg-muted/40">
          <Container>
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold">Browse Guides</h2>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                Explore focused guides for specific use cases, devices, and
                message styles. Each page includes best practices and safe-use
                guidance.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
              <Link
                href="/how-to-make-fake-text-messages"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">
                  How to Make Fake Text Messages
                </h3>
                <p className="text-sm text-muted-foreground">
                  Step-by-step guide with an ethics checklist.
                </p>
              </Link>

              <Link
                href="/fake-text-message"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Fake Text Message</h3>
                <p className="text-sm text-muted-foreground">
                  Definition, use cases, and realism tips.
                </p>
              </Link>

              <Link
                href="/fake-text-generator"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Fake Text Generator</h3>
                <p className="text-sm text-muted-foreground">
                  Features, quick start, and export advice.
                </p>
              </Link>

              <Link
                href="/fake-message-sender"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Fake Message Sender</h3>
                <p className="text-sm text-muted-foreground">
                  Why mockups are safer than sending anything.
                </p>
              </Link>

              <Link
                href="/fake-sms"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Fake SMS</h3>
                <p className="text-sm text-muted-foreground">
                  SMS vs iMessage and authentic styling tips.
                </p>
              </Link>

              <Link
                href="/imessage-generator"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">iMessage Generator</h3>
                <p className="text-sm text-muted-foreground">
                  iOS-style message anatomy and best practices.
                </p>
              </Link>

              <Link
                href="/fake-iphone-text-generator"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">
                  Fake iPhone Text Generator
                </h3>
                <p className="text-sm text-muted-foreground">
                  iPhone-specific tips and export guidance.
                </p>
              </Link>

              <Link
                href="/pretend-text"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Pretend Text</h3>
                <p className="text-sm text-muted-foreground">
                  Creative templates for fictional conversations.
                </p>
              </Link>

              <Link
                href="/fake-text-message-ipad"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">Fake Text Message iPad</h3>
                <p className="text-sm text-muted-foreground">
                  Tablet layout and cropping advice.
                </p>
              </Link>

              <Link
                href="/fake-text-message-with-boyfriend"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">
                  Fake Text Message With Boyfriend
                </h3>
                <p className="text-sm text-muted-foreground">
                  Respectful, fictional relationship scenarios.
                </p>
              </Link>

              <Link
                href="/sms-simulator"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">SMS Simulator</h3>
                <p className="text-sm text-muted-foreground">
                  Training and UX simulation examples.
                </p>
              </Link>

              <Link
                href="/real-text-message-generator"
                className="bg-background p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold mb-2">
                  Real Text Message Generator
                </h3>
                <p className="text-sm text-muted-foreground">
                  Realistic mockups explained clearly.
                </p>
              </Link>
            </div>
          </Container>
        </Section>

        {/* Call to Action */}
        <Section className="py-16">
          <Container>
            <div className="text-center space-y-6">
              <h2 className="text-3xl font-bold">
                Ready to Create Amazing Content?
              </h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Start generating realistic fake text messages today. Perfect for
                content creators, educators, and anyone who needs realistic
                message mockups.
              </p>
              <a
                href="#message-preview"
                className="inline-block bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
              >
                Try the Generator
              </a>
            </div>
          </Container>
        </Section>
      </main>

      <Footer />
    </div>
  );
}
