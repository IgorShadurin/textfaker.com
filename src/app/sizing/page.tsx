"use client";

import React, { useState, useRef } from "react";
import { PageLayout } from "@/components/page-layout";
import { TextMessagePreview } from "@/components/text-message-preview";
import { getIMessageSizing } from "@/lib/imessage-sizes";

/**
 * Sizing Debug Page
 * Shows the actual TextMessagePreview component for debugging dimensions and coordinates
 */
export default function SizingPage() {
  const [mousePosition, setMousePosition] = useState({
    x: 0,
    y: 0,
    xFromRight: 0,
  });
  const [isHovering, setIsHovering] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  // Get sizing configuration for iPhone 16 Pro
  const sizingConfig = getIMessageSizing("iphone-16-pro");

  // Use EXACT same default data as TextMessageGenerator component from main page
  const defaultFormData = {
    recipientName: "Contact",
    deviceTime: "8:26",

    carrier: "Verizon",
    connectionType: "LTE" as const,
  };

  const defaultMessages = [
    {
      id: "1",
      text: "Hey! Check out this amazing text message generator 🎉",
      isSent: false,
      timestamp: "Today 3:56 PM",
    },
    {
      id: "2",
      text: "Wow, this looks so realistic! Perfect for my content creation 📱",
      isSent: true,
      timestamp: "Today 3:57 PM",
    },
    {
      id: "3",
      text: "I just used this to convince my mom I'm actually productive 😅",
      isSent: false,
      timestamp: "Today 3:58 PM",
    },
    {
      id: "4",
      text: "Plot twist: she's using it too to fake being proud of me 🤣",
      isSent: true,
      timestamp: "Today 3:59 PM",
    },
  ];

  // Mock download function for debug page
  const handleDownload = async () => {
    try {
      await fetch("/api/telegram-notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "download" }),
      });
    } catch (err) {
      console.error("Download notify error:", err);
    }
    console.log("Download clicked in debug mode");
  };

  /**
   * Handles mouse move over the preview to track coordinates
   */
  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(event.clientX - rect.left);
    const y = Math.round(event.clientY - rect.top);
    const xFromRight = Math.round(rect.width - x);
    setMousePosition({ x, y, xFromRight });
  };

  /**
   * Handles mouse enter to show coordinates
   */
  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  /**
   * Handles mouse leave to hide coordinates
   */
  const handleMouseLeave = () => {
    setIsHovering(false);
  };

  return (
    <PageLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-100 via-gray-200 to-gray-300 dark:from-gray-800 dark:via-gray-900 dark:to-gray-950">
        <div className="container mx-auto px-8 py-12">
          {/* Page Header */}
          <div className="text-left mb-12 max-w-4xl">
            <h1 className="text-4xl font-bold text-gray-800 dark:text-gray-100 mb-4">
              Preview Component Sizing Debug
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-2">
              Debugging iPhone preview dimensions and coordinates
            </p>
            <div className="flex flex-wrap gap-4 lg:gap-8 text-sm text-gray-500 dark:text-gray-400">
              <span>Config Width: {sizingConfig.device.width}px (384px)</span>
              <span>Config Height: {sizingConfig.device.height}px (835px)</span>
              <span>Header Height: {sizingConfig.header.height}px</span>
            </div>
          </div>

          {/* Coordinate Display */}
          <div className="flex justify-center mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-6 py-3 border border-gray-200 dark:border-gray-700">
              {isHovering ? (
                <div className="flex items-center gap-4 text-sm font-mono">
                  <span className="text-gray-600 dark:text-gray-300">
                    Coordinates:
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    X: {mousePosition.x}px
                  </span>
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">
                    X from right: {mousePosition.xFromRight}px
                  </span>
                  <span className="text-green-600 dark:text-green-400 font-semibold">
                    Y: {mousePosition.y}px
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-4 text-sm font-mono">
                  <span className="text-gray-600 dark:text-gray-300">
                    Coordinates:
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    X: 0px
                  </span>
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">
                    X from right: 0px
                  </span>
                  <span className="text-green-600 dark:text-green-400 font-semibold">
                    Y: 0px
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Preview Component Container */}
          <div className="flex justify-center">
            <div className="relative">
              {/* Real TextMessagePreview Component - No Borders for Debug */}
              <div
                className="cursor-crosshair relative"
                onMouseMove={handleMouseMove}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                style={{
                  filter: "drop-shadow(0 25px 25px rgb(0 0 0 / 0.15))",
                }}
              >
                {/* Floating Coordinate Tooltip */}
                {isHovering && (
                  <div
                    className="absolute pointer-events-none bg-black text-white text-xs px-2 py-1 rounded shadow-lg z-50"
                    style={{
                      left: `${mousePosition.x + 10}px`,
                      top: `${mousePosition.y - 30}px`,
                      fontSize: "11px",
                      fontFamily: "monospace",
                    }}
                  >
                    X: {mousePosition.x}px | Right: {mousePosition.xFromRight}px
                    | Y: {mousePosition.y}px
                  </div>
                )}

                <TextMessagePreview
                  mode="light"
                  deviceTime={defaultFormData.deviceTime}
                  connectionType={defaultFormData.connectionType}
                  carrier={defaultFormData.carrier}
                  recipientName={defaultFormData.recipientName}
                  recipientAvatar={null}
                  messages={defaultMessages}
                  isDownloading={false}
                  onDownload={handleDownload}
                  previewRef={previewRef}
                  showBorders={false}
                  showDownloadButton={false}
                  showWrapper={false}
                  deviceConfig="iphone-16-pro"
                />
              </div>

              {/* Dimension Labels */}
              <div className="absolute -left-28 top-0 h-full flex flex-col justify-center">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
                  <div className="text-xs font-mono text-gray-600 dark:text-gray-300 text-center">
                    <div className="font-semibold text-purple-600 dark:text-purple-400">
                      Height
                    </div>
                    <div>{sizingConfig.device.height}px</div>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-20 left-0 w-full flex justify-center">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
                  <div className="text-xs font-mono text-gray-600 dark:text-gray-300 text-center">
                    <div className="font-semibold text-purple-600 dark:text-purple-400">
                      Width
                    </div>
                    <div>{sizingConfig.device.width}px</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Debug Info */}
          <div className="mt-16 mb-20 max-w-4xl mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
                Debug Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">
                    Dimensions
                  </h3>
                  <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                    <div>Width: {sizingConfig.device.width}px (config)</div>
                    <div>Height: {sizingConfig.device.height}px (config)</div>
                    <div>
                      Messages Area: {sizingConfig.messageArea.height}px
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">
                    iPhone 16 Pro Config
                  </h3>
                  <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                    <div>Header: {sizingConfig.header.height}px</div>
                    <div>
                      Time: ({sizingConfig.header.positions.time.left},{" "}
                      {sizingConfig.header.positions.time.top})
                    </div>
                    <div>
                      Network: (
                      {sizingConfig.header.positions.networkGroup.right},{" "}
                      {sizingConfig.header.positions.networkGroup.top})
                    </div>
                    <div>
                      Avatar: (centered,{" "}
                      {sizingConfig.header.positions.contact.top}) -{" "}
                      {sizingConfig.header.avatar.size}x
                      {sizingConfig.header.avatar.size}
                    </div>
                    <div>
                      Name: (centered,{" "}
                      {sizingConfig.header.positions.contactName.top})
                    </div>
                    <div>Input Area: {sizingConfig.inputArea.height}px</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-700 dark:text-gray-200">
                    Component
                  </h3>
                  <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                    <div>✓ Using iMessage sizing config</div>
                    <div>✓ iPhone 16 Pro dimensions</div>
                    <div>✓ Coordinate tracking</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
