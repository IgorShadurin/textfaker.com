"use client";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { TEXT_MESSAGE_GENERATOR_TOOL_SLUG } from "@/lib/tools";
import { LIFETIME_EXPORT_PRICE_DISPLAY } from "@/lib/pricing-constants";
export function AccountAccess() {
  const {
    accessSnapshot,
    handleGoogleSignIn,
    handleCreateCheckoutSession,
    paymentNotice,
    isCreatingCheckoutSession,
    isProcessingPayment,
  } = useToolAccess(TEXT_MESSAGE_GENERATOR_TOOL_SLUG);
  if (accessSnapshot?.hasLifetimeAccess)
    return <p>Your account has unlimited exports.</p>;
  return (
    <div>
      <button
        className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
        disabled={
          !accessSnapshot || isCreatingCheckoutSession || isProcessingPayment
        }
        onClick={
          accessSnapshot?.isAuthenticated
            ? handleCreateCheckoutSession
            : handleGoogleSignIn
        }
      >
        {accessSnapshot?.isAuthenticated
          ? "Get lifetime exports · " + LIFETIME_EXPORT_PRICE_DISPLAY
          : "Sign in to TextFaker"}
      </button>
      <p role="status">{paymentNotice?.text}</p>
    </div>
  );
}
