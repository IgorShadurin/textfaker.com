/**
 * Google Analytics utility functions
 * Provides type-safe methods for tracking events and page views
 */

// Extend the global Window interface to include gtag
declare global {
  interface Window {
    gtag: (
      command: "config" | "event" | "js" | "set",
      targetId?: string | Date,
      config?: Record<string, unknown>
    ) => void;
    dataLayer: unknown[];
  }
}

/**
 * Tracks a custom event in Google Analytics
 * @param eventName - The name of the event to track
 * @param parameters - Optional parameters to send with the event
 */
export function trackEvent(
  eventName: string,
  parameters?: Record<string, unknown>
): void {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", eventName, parameters);
  }
}

/**
 * Tracks a page view in Google Analytics
 * @param pageTitle - The title of the page
 * @param pagePath - The path of the page
 */
export function trackPageView(pageTitle: string, pagePath: string): void {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("config", "G-0C0D4M6Z74", {
      page_title: pageTitle,
      page_location: pagePath,
    });
  }
}

/**
 * Tracks when a user downloads an image
 * @param filename - The name of the downloaded file
 * @param userAgent - The user's browser information
 */
export function trackDownload(
  filename: string,
  userAgent?: string,
  type: "single" | "sequence" = "single"
): void {
  trackEvent("download_image", {
    file_name: filename,
    user_agent: userAgent || "unknown",
    download_type: type,
    event_category: "engagement",
    event_label: "text_message_image",
  });
}

/**
 * Tracks when a user uses specific features
 * @param feature - The feature being used
 * @param action - The action taken
 */
export function trackFeatureUsage(feature: string, action: string): void {
  trackEvent("feature_usage", {
    feature_name: feature,
    action_taken: action,
    event_category: "interaction",
  });
}
