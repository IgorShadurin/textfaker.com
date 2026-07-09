import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

const LIFETIME_ACCESS_PRODUCT = "textfaker_lifetime_access";

function extractSessionId(request: NextRequest): string {
  return request.nextUrl.searchParams.get("session_id")?.trim() ?? "";
}

export async function GET(request: NextRequest) {
  try {
    const userSession = await auth();
    const userId = userSession?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "You must be logged in to verify payment" },
        { status: 401 }
      );
    }

    const sessionId = extractSessionId(request);
    if (!sessionId) {
      return NextResponse.json(
        { error: "Invalid session id" },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

    if (checkoutSession.mode !== "payment") {
      return NextResponse.json(
        { error: "Unsupported checkout session mode" },
        { status: 400 }
      );
    }

    if (checkoutSession.metadata?.product !== LIFETIME_ACCESS_PRODUCT) {
      return NextResponse.json(
        { error: "Unexpected checkout session product" },
        { status: 400 }
      );
    }

    if (checkoutSession.metadata?.userId !== userId) {
      return NextResponse.json(
        { error: "Payment does not belong to the current user" },
        { status: 403 }
      );
    }

    if (
      checkoutSession.payment_status !== "paid" ||
      checkoutSession.status !== "complete"
    ) {
      return NextResponse.json(
        {
          error: "Payment is not completed",
          paymentStatus: checkoutSession.payment_status,
          checkoutStatus: checkoutSession.status,
        },
        { status: 402 }
      );
    }

    const paymentIntentId =
      typeof checkoutSession.payment_intent === "string"
        ? checkoutSession.payment_intent
        : checkoutSession.payment_intent?.id ?? null;

    const customerId =
      typeof checkoutSession.customer === "string"
        ? checkoutSession.customer
        : checkoutSession.customer?.id ?? null;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          hasLifetimeAccess: true,
          lifetimePaidAt: new Date(),
          stripeCustomerId: customerId ?? undefined,
        },
      });

      await tx.payment.upsert({
        where: {
          stripeCheckoutSessionId: checkoutSession.id,
        },
        update: {
          status: checkoutSession.status ?? "unknown",
          amountTotal: checkoutSession.amount_total ?? null,
          currency: checkoutSession.currency ?? null,
          stripePaymentIntentId: paymentIntentId,
        },
        create: {
          userId,
          stripeCheckoutSessionId: checkoutSession.id,
          stripePaymentIntentId: paymentIntentId,
          amountTotal: checkoutSession.amount_total ?? null,
          currency: checkoutSession.currency ?? null,
          status: checkoutSession.status ?? "unknown",
        },
      });
    });

    return NextResponse.json({
      success: true,
      hasLifetimeAccess: true,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to complete payment",
        details: String(error),
      },
      { status: 500 }
    );
  }
}
