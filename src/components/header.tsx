"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import Link from "next/link";
import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import Image from "next/image";

/**
 * Header component with navigation links and CTA button
 */
export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  /**
   * Handles smooth scrolling to sections on the same page
   */
  const handleSmoothScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string
  ) => {
    // Only handle smooth scrolling if we're on the home page
    if (window.location.pathname === "/") {
      e.preventDefault();
      const target = document.getElementById(targetId.replace("#", ""));
      if (target) {
        target.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <Container>
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-6 md:gap-10">
            <Link href="/" className="flex items-center space-x-2">
              <Image
                src="/textfaker-logo.png"
                alt="Fake Text Message"
                width={32}
                height={32}
                className="w-8 h-8 object-contain"
              />
              <span className="text-xl font-bold">Fake Text Message</span>
            </Link>
            <nav className="hidden gap-6 md:flex">
              <Link
                href="/#features"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#features")}
              >
                Features
              </Link>
              <Link
                href="/#pricing"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#pricing")}
              >
                Pricing
              </Link>
              <Link
                href="/about"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
              >
                Contact
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t bg-background md:hidden">
            <div className="py-4 space-y-2">
              <Link
                href="/#features"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#features")}
              >
                Features
              </Link>
              <Link
                href="/#pricing"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#pricing")}
              >
                Pricing
              </Link>
              <Link
                href="/about"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={() => setMobileMenuOpen(false)}
              >
                About
              </Link>
              <Link
                href="/contact"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={() => setMobileMenuOpen(false)}
              >
                Contact
              </Link>
            </div>
          </div>
        )}
      </Container>
    </header>
  );
}
