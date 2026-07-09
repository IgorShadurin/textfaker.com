import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getStripe, STRIPE_PRICE_ID } from "@/lib/stripe";

const LIFETIME_ACCESS_PRODUCT = "textfaker_lifetime_access";

function getSiteUrl(request: NextRequest): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const fromOrigin = request.headers.get("origin")?.trim();
  const base = fromEnv || fromOrigin || "http://localhost:3000";
  return base.endsWith("/") ? base.slice(0, -1) : base;
}

async function getReturnPath(request: NextRequest): Promise<string> {
  const body = (await request.json().catch(() => null)) as {
    returnPath?: unknown;
  } | null;
  const returnPath =
    typeof body?.returnPath === "string" ? body.returnPath.trim() : "/";

  if (!returnPath.startsWith("/") || returnPath.startsWith("//")) {
    return "/";
  }

  return returnPath;
}

function buildCheckoutRedirectUrl(
  siteUrl: string,
  returnPath: string,
  params: Record<string, string>
) {
  const url = new URL(returnPath, siteUrl);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  return url
    .toString()
    .replace("%7BCHECKOUT_SESSION_ID%7D", "{CHECKOUT_SESSION_ID}");
}

export async function POST(request: NextRequest) {
  try {
    if (!STRIPE_PRICE_ID) {
      return NextResponse.json(
        { error: "STRIPE_PRICE_ID is not configured" },
        { status: 500 }
      );
    }

    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        { error: "You must be logged in to start checkout" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        hasLifetimeAccess: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.hasLifetimeAccess) {
      return NextResponse.json(
        { error: "Lifetime access is already active" },
        { status: 409 }
      );
    }

    const stripe = getStripe();
    const siteUrl = getSiteUrl(request);
    const returnPath = await getReturnPath(request);

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price: STRIPE_PRICE_ID,
          quantity: 1,
        },
      ],
      customer_email: user.email ?? undefined,
      client_reference_id: user.id,
      success_url: buildCheckoutRedirectUrl(siteUrl, returnPath, {
        checkout: "success",
        session_id: "{CHECKOUT_SESSION_ID}",
      }),
      cancel_url: buildCheckoutRedirectUrl(siteUrl, returnPath, {
        checkout: "canceled",
      }),
      metadata: {
        product: LIFETIME_ACCESS_PRODUCT,
        userId: user.id,
      },
    });

    if (!checkoutSession.url) {
      return NextResponse.json(
        { error: "Failed to initialize checkout session" },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to create checkout session",
        details: String(error),
      },
      { status: 500 }
    );
  }
}
