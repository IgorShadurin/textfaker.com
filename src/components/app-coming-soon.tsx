"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Smartphone, Clock } from "lucide-react";

/**
 * App Coming Soon Component
 * Shows an "Open App" button that triggers a coming soon message
 */
export function AppComingSoon() {
  const [hasClicked, setHasClicked] = useState(false);
  const [showMessage, setShowMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Check localStorage on component mount
   */
  useEffect(() => {
    if (typeof window !== "undefined") {
      const clicked = localStorage.getItem("textfaker-app-clicked");
      if (clicked === "true") {
        setHasClicked(true);
      }
    }
  }, []);

  /**
   * Handle Open App button click
   */
  const handleOpenAppClick = async () => {
    if (hasClicked) return;

    setIsLoading(true);

    try {
      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("textfaker-app-clicked", "true");
      }

      // Send Telegram notification
      await sendTelegramNotification();

      // Update state
      setHasClicked(true);
      setShowMessage(true);

      // Hide message after 5 seconds
      setTimeout(() => {
        setShowMessage(false);
      }, 5000);
    } catch (error) {
      console.error("Error handling app click:", error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Send notification to Telegram
   */
  const sendTelegramNotification = async () => {
    try {
      const response = await fetch("/api/telegram-notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: "🚀 Someone clicked the Open App button on TextFaker!",
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send Telegram notification");
      }
    } catch (error) {
      console.error("Telegram notification error:", error);
      // Don't throw error to avoid disrupting user experience
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      {/* Main Content */}
      <div className="text-center max-w-md">
        {/* Open App Button */}
        {!hasClicked ? (
          <Button
            onClick={handleOpenAppClick}
            disabled={isLoading}
            className="w-full px-8 py-6 text-lg font-semibold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Opening...
              </div>
            ) : (
              <>
                <Smartphone className="w-5 h-5 mr-2" />
                Open App
              </>
            )}
          </Button>
        ) : (
          <div className="w-full px-8 py-6 bg-gray-100 text-gray-500 rounded-xl border border-gray-200">
            <div className="flex items-center justify-center gap-2">
              <Clock className="w-4 h-4" />
              <span className="font-medium">App request registered</span>
            </div>
          </div>
        )}

        {/* Coming Soon Message */}
        {showMessage && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-blue-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Coming Soon!
              </h3>
              <p className="text-gray-600 mb-4">
                The TextFaker mobile app is in development. We&apos;ll notify
                you when it&apos;s ready!
              </p>
              <p className="text-sm text-gray-500">
                Thanks for your interest! 🚀
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
