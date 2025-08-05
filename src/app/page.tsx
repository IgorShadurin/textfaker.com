import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { TextMessageGenerator } from "@/components/text-message-generator";

/**
 * Main page component for TextFaker
 */
export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <Section className="pt-12 pb-8">
          <Container>
            <div className="text-center space-y-4 mb-12">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                Fake Text Message
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
                Create custom fake text messages for your content creation,
                stories, and educational purposes. Free to use, no email
                required.
              </p>
            </div>
          </Container>
        </Section>

        {/* Text Message Generator */}
        <Section className="pt-6 pb-12">
          <Container className="max-w-7xl">
            <TextMessageGenerator />
          </Container>
        </Section>

        {/* FAQ Section */}
        <Section className="py-16">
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
                    Yes, our Fake Text Message Generator is completely free to
                    use. We believe in providing valuable tools to enhance your
                    creative process at no cost. You can generate unlimited fake
                    text messages without any restrictions or watermarks.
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

                <div>
                  <h3 className="text-xl font-semibold mb-3">
                    How do I change the battery percentage?
                  </h3>
                  <p className="text-muted-foreground">
                    Use the Battery % slider in the controls panel to set any
                    battery level from 1% to 100%. The battery icon
                    automatically turns red when set to low levels (20% or
                    below) to simulate realistic low battery warnings.
                  </p>
                </div>
              </div>
            </div>
          </Container>
        </Section>

        {/* Discover More Tools Section */}
        <Section className="py-16 bg-muted/50">
          <Container>
            <div className="text-center space-y-8">
              <h2 className="text-3xl font-bold">Discover More Tools</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Explore our collection of content creation tools designed to
                help you create engaging content for social media and beyond.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                <div className="bg-background p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold mb-2">
                    Social Media Generators
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Create custom social media posts and comments for various
                    platforms including Instagram, Twitter, and Facebook.
                  </p>
                </div>

                <div className="bg-background p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold mb-2">Chat Simulators</h3>
                  <p className="text-sm text-muted-foreground">
                    Generate realistic chat conversations for different
                    messaging platforms and instant messaging apps.
                  </p>
                </div>

                <div className="bg-background p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold mb-2">Content Templates</h3>
                  <p className="text-sm text-muted-foreground">
                    Access ready-made templates for various content types to
                    speed up your creative workflow.
                  </p>
                </div>
              </div>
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
