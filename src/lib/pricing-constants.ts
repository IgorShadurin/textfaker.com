/**
 * Pricing and promotional constants
 */
export const PRICING = {
  /** Original price before discount */
  ORIGINAL_PRICE: 10,
  /** Current discounted price */
  CURRENT_PRICE: 5,
  /** Discount percentage */
  DISCOUNT_PERCENTAGE: 50,
  /** Billing period */
  PERIOD: "/week",
  /** Billing period text */
  PERIOD_TEXT: "per week",
} as const;

/**
 * Promotional campaign constants
 */
export const PROMOTION = {
  /** Total number of discounted spots available */
  TOTAL_CUSTOMERS: 143,
  /** Number of spots remaining */
  SPOTS_LEFT: 69,
} as const;

/**
 * Formatted pricing strings for display
 */
export const PRICING_DISPLAY = {
  /** Original price with currency symbol */
  ORIGINAL_PRICE_DISPLAY: `$${PRICING.ORIGINAL_PRICE}`,
  /** Current price with currency symbol */
  CURRENT_PRICE_DISPLAY: `$${PRICING.CURRENT_PRICE}`,
  /** Discount percentage with % symbol */
  DISCOUNT_DISPLAY: `${PRICING.DISCOUNT_PERCENTAGE}%`,
  /** Period display */
  PERIOD_DISPLAY: PRICING.PERIOD,
  /** Period text display */
  PERIOD_TEXT_DISPLAY: PRICING.PERIOD_TEXT,
} as const;

export const LIFETIME_EXPORT_PRICE_DISPLAY = "$4.99";
