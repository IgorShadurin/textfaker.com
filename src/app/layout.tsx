import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fake Text Message | Free Fake Text Messages Generator",
  description:
    "Fake Text Message creates realistic iPhone chats on iMessage for free. Customize the avatar, contact name, and messages. Creators use it for pranks, SMM, and videos.",
  keywords: [
    "fake text message",
    "fake text message iphone",
    "fake text",
    "text message generator",
    "fake iphone text",
    "text generator",
    "fake sms",
    "text message creator",
    "fake message generator",
    "iphone text simulator",
  ],
  authors: [{ name: "TextFaker Team" }],
  creator: "TextFaker",
  publisher: "TextFaker",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://textfaker.com",
  },
  category: "Technology",
  classification: "Text Message Generator",
  icons: {
    icon: [
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon.ico", sizes: "any" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    other: [
      {
        rel: "android-chrome",
        url: "/icons/android-chrome-192x192.png",
        sizes: "192x192",
      },
      {
        rel: "android-chrome",
        url: "/icons/android-chrome-512x512.png",
        sizes: "512x512",
      },
    ],
  },
  manifest: "/icons/site.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://textfaker.com",
    siteName: "TextFaker",
    title: "TextFaker - Create Realistic Fake Text Messages",
    description:
      "Generate realistic fake text messages for iPhone and Android. Perfect for content creation, mockups, and educational purposes. Free and easy to use.",
    images: [
      {
        url: "https://textfaker.com/preview-og.png",
        width: 1200,
        height: 630,
        alt: "TextFaker - Fake Text Message Generator Preview",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@TextFaker",
    creator: "@TextFaker",
    title: "TextFaker: Fake Text Message Generator",
    description:
      "Create realistic fake text messages with our free generator. Perfect for content creation and mockups.",
    images: [
      {
        url: "https://textfaker.com/preview-twitter.png",
        alt: "TextFaker - Fake Text Message Generator Preview",
        width: 1200,
        height: 600,
      },
    ],
  },
  other: {
    // LinkedIn specific tags
    "linkedin:owner": "TextFaker",

    // Reddit and general social media optimization
    "og:image": "https://textfaker.com/preview-og.png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": "TextFaker - Fake Text Message Generator Preview",

    // Pinterest tags
    "pinterest:rich_pin": "true",
    "pinterest:media": "https://textfaker.com/preview-og.png",

    // Discord/Telegram optimization
    "theme-color": "#3b82f6",

    // Mobile app tags
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "apple-mobile-web-app-title": "TextFaker",
    "mobile-web-app-capable": "yes",

    // Security and privacy
    referrer: "strict-origin-when-cross-origin",

    // Additional SEO tags
    "geo.region": "US",
    "geo.placename": "United States",
    language: "en",
    "content-language": "en",
    audience: "all",
    rating: "general",
    "revisit-after": "7 days",

    // Rich snippets preparation
    "application-name": "TextFaker",
    "msapplication-TileColor": "#3b82f6",
    "msapplication-config": "/icons/browserconfig.xml",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
  maximumScale: 1.0,
  minimumScale: 1.0,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#3b82f6",
};

/**
 * JSON-LD Structured Data Component
 */
function StructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://textfaker.com/#organization",
        name: "TextFaker",
        url: "https://textfaker.com",
        logo: {
          "@type": "ImageObject",
          url: "https://textfaker.com/bubbles-512.png",
          width: 512,
          height: 512,
        },
        description:
          "Free fake text message generator for creating realistic iPhone and Android text messages.",
        foundingDate: "2025",
        contactPoint: {
          "@type": "ContactPoint",
          email: "igor.shadurin@gmail.com",
          contactType: "customer service",
        },
      },
      {
        "@type": "WebSite",
        "@id": "https://textfaker.com/#website",
        url: "https://textfaker.com",
        name: "TextFaker",
        description:
          "Create realistic fake text messages with our free generator. Perfect for content creation, mockups, and educational purposes.",
        publisher: {
          "@id": "https://textfaker.com/#organization",
        },
        inLanguage: "en-US",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://textfaker.com/?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": "https://textfaker.com/#software",
        name: "TextFaker",
        description:
          "Free fake text message generator for creating realistic iPhone and Android text messages. Perfect for content creation, mockups, and educational purposes.",
        url: "https://textfaker.com",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web Browser",
        offers: {
          "@type": "Offer",
          price: "4.99",
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        },
        author: {
          "@id": "https://textfaker.com/#organization",
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <StructuredData />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthSessionProvider>
          {/* Google Analytics */}
          <Script
            src="https://www.googletagmanager.com/gtag/js?id=G-0C0D4M6Z74"
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-0C0D4M6Z74');
            `}
          </Script>
          {children}
        </AuthSessionProvider>
      </body>
    </html>
  );
}
