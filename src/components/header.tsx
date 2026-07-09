"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import Link from "next/link";
import React, { useState } from "react";
import { BadgeCheck, LogOut, Mail, Menu, UserCircle2, X } from "lucide-react";
import Image from "next/image";
import { signIn, signOut, useSession } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";

/**
 * Header component with navigation links and CTA button
 */
export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: session, status } = useSession();

  const userName = session?.user?.name?.trim() || "Google User";
  const userEmail = session?.user?.email?.trim() || "Email unavailable";
  const userIsPremium = Boolean(session?.user?.hasLifetimeAccess);

  const handleGoogleSignIn = () => {
    const callbackUrl =
      typeof window !== "undefined" ? window.location.href : "/";

    void signIn("google", { callbackUrl });
  };

  const handleSignOut = () => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm("Are you sure you want to log out?");
      if (!confirmed) {
        return;
      }
    }

    void signOut({
      callbackUrl: "/",
    });
  };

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
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-6 md:gap-10">
            <Link href="/" className="flex items-center space-x-2">
              <Image
                src="/bubbles-32.png"
                alt="Fake Text Message"
                width={32}
                height={32}
                className="w-8 h-8 object-contain"
              />
              <span className="text-xl font-bold">Fake Text Message</span>
            </Link>
            <nav className="hidden gap-6 md:flex">
              <Link
                href="/#faq"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#faq")}
              >
                FAQ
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
              <Link
                href="/tools"
                className="text-sm font-medium transition-colors hover:text-foreground/80"
              >
                Tools
              </Link>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2">
            {status === "loading" ? (
              <div className="rounded-md border px-3 py-1.5 text-xs text-muted-foreground">
                Checking account...
              </div>
            ) : session?.user ? (
              <>
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-3 py-1.5",
                    userIsPremium &&
                      "border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20"
                  )}
                >
                  <UserCircle2
                    className={cn(
                      "h-4 w-4 text-muted-foreground",
                      userIsPremium && "text-emerald-600"
                    )}
                  />
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold">{userName}</p>
                      {userIsPremium ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/70 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <BadgeCheck className="h-3 w-3" />
                          Premium
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {userEmail}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleSignOut}
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleGoogleSignIn}
                className="flex items-center gap-2"
              >
                <FcGoogle className="h-4 w-4" />
                Login with Google
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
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
                href="/#faq"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={(e) => handleSmoothScroll(e, "#faq")}
              >
                FAQ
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
              <Link
                href="/tools"
                className="block px-4 py-2 text-sm font-medium transition-colors hover:text-foreground/80"
                onClick={() => setMobileMenuOpen(false)}
              >
                Tools
              </Link>

              <div className="mx-4 mt-3 rounded-md border p-3 space-y-3">
                {status === "loading" ? (
                  <p className="text-sm text-muted-foreground">
                    Checking account...
                  </p>
                ) : session?.user ? (
                  <>
                    <div
                      className={cn(
                        "rounded-md border p-2.5",
                        userIsPremium &&
                          "border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold flex items-center gap-2">
                            <UserCircle2
                              className={cn(
                                "h-4 w-4",
                                userIsPremium && "text-emerald-600"
                              )}
                            />
                            {userName}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5" />
                            {userEmail}
                          </p>
                          {userIsPremium ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/70 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <BadgeCheck className="h-3 w-3" />
                              Premium
                            </span>
                          ) : null}
                        </div>
                        <Button
                          variant="outline"
                          size="icon"
                          aria-label="Logout"
                          title="Logout"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            handleSignOut();
                          }}
                        >
                          <LogOut className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full flex items-center gap-2"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleGoogleSignIn();
                    }}
                  >
                    <FcGoogle className="h-4 w-4" />
                    Login with Google
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Container>
    </header>
  );
}
