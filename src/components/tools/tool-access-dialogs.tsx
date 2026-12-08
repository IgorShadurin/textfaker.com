"use client";

import { LIFETIME_EXPORT_PRICE_DISPLAY } from "@/lib/pricing-constants";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getPublishedToolsCount } from "@/lib/tools";
import { CheckCircle2, CreditCard, Loader2, Lock } from "lucide-react";
import { FcGoogle } from "react-icons/fc";

type ToolAccessDialogsProps = {
  isCreatingCheckoutSession: boolean;
  isProcessingPayment: boolean;
  onCreateCheckoutSession: () => void;
  onGoogleSignIn: () => void;
  onLoginOpenChange: (open: boolean) => void;
  onPaymentOpenChange: (open: boolean) => void;
  paymentOpen: boolean;
  loginOpen: boolean;
};

export function ToolAccessDialogs({
  isCreatingCheckoutSession,
  isProcessingPayment,
  onCreateCheckoutSession,
  onGoogleSignIn,
  onLoginOpenChange,
  onPaymentOpenChange,
  paymentOpen,
  loginOpen,
}: ToolAccessDialogsProps) {
  const toolsCount = getPublishedToolsCount();
  const toolsLabel =
    toolsCount === 1
      ? "1 tool available unlimited"
      : `${toolsCount} tools available unlimited`;

  return (
    <>
      <Dialog open={loginOpen} onOpenChange={onLoginOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Login Required
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              Your free tool use has been used. Continue with Google to unlock
              one more free use.
            </p>
          </div>

          <DialogFooter className="sm:flex-row gap-2">
            <Button
              onClick={onGoogleSignIn}
              className="flex items-center gap-2"
            >
              <FcGoogle className="w-4 h-4" />
              Login with Google
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={paymentOpen} onOpenChange={onPaymentOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Unlock Unlimited Access
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 text-sm text-muted-foreground">
            <p>Your free tool use is used. Upgrade to keep generating.</p>
            <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
              <p className="text-base font-semibold text-foreground">
                Lifetime access for a one-time {LIFETIME_EXPORT_PRICE_DISPLAY}
              </p>
              <div className="flex flex-col items-start gap-1.5">
                <p className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Unlimited tool uses
                </p>
                <p className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Pay once, no subscription
                </p>
                <p className="flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <a
                    href="/tools"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4"
                  >
                    {toolsLabel}
                  </a>
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:flex-row gap-2">
            <Button
              onClick={onCreateCheckoutSession}
              disabled={isCreatingCheckoutSession || isProcessingPayment}
              className="w-full flex items-center gap-2"
            >
              {isCreatingCheckoutSession ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              Unlock Unlimited Access - {LIFETIME_EXPORT_PRICE_DISPLAY}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
