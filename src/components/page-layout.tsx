import React from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Analytics } from "@vercel/analytics/next";

interface PageLayoutProps {
  children: React.ReactNode;
}

/**
 * Standard page layout with header and footer
 * Used for consistent layout across all pages
 */
export function PageLayout({ children }: PageLayoutProps) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      {children}
      <Footer />
      <Analytics />
    </div>
  );
}
