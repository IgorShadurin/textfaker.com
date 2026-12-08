"use client";

import { signIn, useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";

const PROCESSED_CHECKOUT_SESSION_STORAGE_KEY =
  "textfakerProcessedCheckoutSessions";

export interface ToolAccessSnapshot {
  access: "allowed" | "needs_login" | "needs_payment";
  toolSlug: string;
  isAuthenticated: boolean;
  anonymousGenerationCount: number;
  userGenerationCount: number;
  anonymousToolUseCount: number;
  userToolUseCount: number;
  hasLifetimeAccess: boolean;
  anonymousFreeLimit: number;
  userFreeLimit: number;
}

type PaymentNotice = {
  tone: "success" | "error" | "info";
  text: string;
};

function getCurrentReturnPath() {
  if (typeof window === "undefined") {
    return "/";
  }

  return `${window.location.pathname}${window.location.search}`;
}

export function useToolAccess(toolSlug: string) {
  const { data: session } = useSession();
  const [isHydrated, setIsHydrated] = useState(false);
  const [isCheckingAccess, setIsCheckingAccess] = useState(false);
  const [isCreatingCheckoutSession, setIsCreatingCheckoutSession] =
    useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showLoginRequiredModal, setShowLoginRequiredModal] = useState(false);
  const [showPaymentRequiredModal, setShowPaymentRequiredModal] =
    useState(false);
  const [accessSnapshot, setAccessSnapshot] =
    useState<ToolAccessSnapshot | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<PaymentNotice | null>(
    null
  );

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const fetchToolAccessStatus =
    useCallback(async (): Promise<ToolAccessSnapshot | null> => {
      try {
        const response = await fetch("/api/tools/access/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toolSlug }),
        });
        const data = (await response.json()) as
          | ({ success: true } & ToolAccessSnapshot)
          | { success: false; error?: string };

        if (!response.ok || !data.success) {
          return null;
        }

        setAccessSnapshot(data);
        return data;
      } catch (error) {
        console.error("Failed to fetch tool access status:", error);
        return null;
      }
    }, [toolSlug]);

  const recordToolUse =
    useCallback(async (exportId?: string): Promise<(ToolAccessSnapshot & {authorized:boolean}) | null> => {
      try {
        const response = await fetch("/api/tools/access/record", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(exportId ? {"idempotency-key":exportId}:{}) },
          body: JSON.stringify({ toolSlug }),
        });
        const data = (await response.json()) as
          | ({ success: true; authorized:boolean } & ToolAccessSnapshot)
          | { success: false; error?: string };

        if (!response.ok || !data.success) {
          return null;
        }

        setAccessSnapshot(data);
        return data;
      } catch (error) {
        console.error("Failed to record tool use:", error);
        return null;
      }
    }, [toolSlug]);

  const handleGoogleSignIn = useCallback(() => {
    const callbackUrl =
      typeof window !== "undefined" ? window.location.href : "/";

    void signIn("google", { callbackUrl });
  }, []);

  const handleCreateCheckoutSession = useCallback(async () => {
    try {
      setIsCreatingCheckoutSession(true);
      const response = await fetch("/api/payments/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnPath: getCurrentReturnPath() }),
      });
      const data = (await response.json()) as
        | { url: string }
        | { error?: string; details?: string };

      if (!response.ok || !("url" in data) || typeof data.url !== "string") {
        const errorMessage =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Failed to initialize checkout";
        throw new Error(errorMessage);
      }

      window.location.href = data.url;
    } catch (error) {
      setPaymentNotice({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to initialize Stripe checkout.",
      });
    } finally {
      setIsCreatingCheckoutSession(false);
    }
  }, []);

  const cleanupCheckoutQueryParams = useCallback(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("checkout");
    url.searchParams.delete("session_id");
    window.history.replaceState({}, "", url.toString());
  }, []);

  const hasProcessedCheckoutSession = useCallback((sessionId: string) => {
    if (typeof window === "undefined") return false;
    try {
      const raw = localStorage.getItem(PROCESSED_CHECKOUT_SESSION_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return parsed.includes(sessionId);
    } catch {
      return false;
    }
  }, []);

  const markCheckoutSessionAsProcessed = useCallback((sessionId: string) => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(PROCESSED_CHECKOUT_SESSION_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      if (!parsed.includes(sessionId)) {
        parsed.push(sessionId);
      }
      localStorage.setItem(
        PROCESSED_CHECKOUT_SESSION_STORAGE_KEY,
        JSON.stringify(parsed.slice(-20))
      );
    } catch {
      // Ignore storage failures; payment verification is idempotent server-side.
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void fetchToolAccessStatus();
  }, [fetchToolAccessStatus, isHydrated, session?.user?.id]);

  useEffect(() => {
    if (!isHydrated) return;
    if (typeof window === "undefined") return;

    const currentUrl = new URL(window.location.href);
    const checkoutParam = currentUrl.searchParams.get("checkout");
    const sessionId = currentUrl.searchParams.get("session_id");

    if (checkoutParam === "canceled") {
      setPaymentNotice({
        tone: "info",
        text: "Checkout canceled. You can continue your free usage or retry payment.",
      });
      cleanupCheckoutQueryParams();
      return;
    }

    if (!sessionId || hasProcessedCheckoutSession(sessionId)) {
      return;
    }

    let isCancelled = false;
    setIsProcessingPayment(true);

    const finalizePayment = async () => {
      try {
        const response = await fetch(
          `/api/payments/complete?session_id=${encodeURIComponent(sessionId)}`
        );
        const data = (await response.json()) as
          | { success: true }
          | { error?: string };

        if (!response.ok || !("success" in data) || !data.success) {
          const errorMessage =
            "error" in data && typeof data.error === "string"
              ? data.error
              : "Failed to verify payment.";
          throw new Error(errorMessage);
        }

        if (!isCancelled) {
          setPaymentNotice({
            tone: "success",
            text: "Payment confirmed. Lifetime access is now active.",
          });
          setShowPaymentRequiredModal(false);
        }
      } catch (error) {
        if (!isCancelled) {
          setPaymentNotice({
            tone: "error",
            text:
              error instanceof Error
                ? error.message
                : "Failed to verify payment.",
          });
        }
      } finally {
        if (!isCancelled) {
          markCheckoutSessionAsProcessed(sessionId);
          cleanupCheckoutQueryParams();
          setIsProcessingPayment(false);
          void fetchToolAccessStatus();
        }
      }
    };

    void finalizePayment();

    return () => {
      isCancelled = true;
    };
  }, [
    cleanupCheckoutQueryParams,
    fetchToolAccessStatus,
    hasProcessedCheckoutSession,
    isHydrated,
    markCheckoutSessionAsProcessed,
    session?.user?.id,
  ]);

  return {
    accessSnapshot,
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCheckingAccess,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setIsCheckingAccess,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  };
}
