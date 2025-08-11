"use client";

import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Download, Send, Camera, Mic } from "lucide-react";
import { BatteryIcon, SignalIcon, WifiIcon } from "@/components/ui/phone-icons";
import { calculateIPhoneDimensions } from "@/lib/utils";

interface Message {
  id: string;
  text: string;
  isSent: boolean;
  timestamp: string;
}

interface TextMessagePreviewProps {
  mode: "light" | "dark";
  deviceTime: string;
  connectionType: "LTE" | "4G" | "3G" | "WiFi" | "1x" | "none";
  signalStrength: number;
  carrier: string;
  batteryPercent: number;
  recipientName: string;
  recipientAvatar: string | null;
  messages: Message[];
  isDownloading: boolean;
  onDownload: () => void;
  previewRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Text Message Preview Component
 * Displays a realistic phone mockup with text messages
 */
export function TextMessagePreview({
  mode,
  deviceTime,
  connectionType,
  signalStrength,
  carrier,
  batteryPercent,
  recipientName,
  recipientAvatar,
  messages,
  isDownloading,
  onDownload,
  previewRef,
}: TextMessagePreviewProps) {
  // Current width: w-96 = 384px (24rem in Tailwind)
  const PREVIEW_WIDTH = 384; // pixels
  
  // Calculate dimensions using helper function
  const { previewHeight, messagesHeight } = calculateIPhoneDimensions(PREVIEW_WIDTH);

  return (
    <div className="flex flex-1 flex-col gap-4 bg-gray-100 dark:bg-gray-800 rounded-2xl p-6">
      <div className="relative flex flex-col items-start gap-4">
        {/* Download Button - positioned on the top right on desktop, center on mobile */}
        <div className="flex items-start justify-center lg:justify-end w-full">
          <Button
            onClick={onDownload}
            disabled={isDownloading || messages.length === 0}
            className="w-full px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <Download className="w-4 h-4 mr-2" />
            {isDownloading ? "Downloading..." : "Download"}
          </Button>
        </div>

        <div className="flex justify-center w-full">
          <div
            id="message-preview"
            ref={previewRef}
            className={`w-96 ${
              mode === "dark" ? "bg-black" : "bg-white"
            } rounded-[32px] shadow-2xl overflow-hidden ${
              mode === "dark"
                ? "border border-gray-800"
                : "border border-gray-300"
            }`}
            style={{ height: `${previewHeight}px` }}
          >
            {/* iPhone Status Bar */}
            <div
              className={`px-5 py-2.5 ${
                mode === "dark" ? "text-white" : "text-black"
              }`}
            >
              <div className="flex justify-between items-center text-sm font-semibold">
                <span className="tracking-tight">{deviceTime}</span>
                <div className="flex items-center gap-1.5">
                  {connectionType === "WiFi" ? (
                    <WifiIcon className="w-3.5 h-3.5" />
                  ) : (
                    <div className="flex items-center gap-0.5">
                      <SignalIcon
                        strength={signalStrength}
                        className="w-3.5 h-3.5"
                      />
                      <span className="text-xs font-medium tracking-tight">
                        {carrier}
                      </span>
                      <span className="text-xs font-medium tracking-tight">
                        {connectionType}
                      </span>
                    </div>
                  )}
                  <BatteryIcon
                    percentage={batteryPercent}
                    className="w-6 h-3"
                  />
                </div>
              </div>
            </div>

            {/* Chat Header */}
            <div
              className={`px-4 py-2.5 border-b ${
                mode === "dark"
                  ? "border-gray-800 bg-gray-900"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center overflow-hidden text-white font-semibold text-sm">
                  {recipientAvatar ? (
                    <Image
                      src={recipientAvatar}
                      alt="Avatar"
                      width={32}
                      height={32}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{recipientName.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <h4
                    className={`font-semibold text-base ${
                      mode === "dark" ? "text-white" : "text-gray-900"
                    }`}
                  >
                    {recipientName}
                  </h4>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div
              className={`flex-1 px-4 py-2 space-y-2 overflow-y-auto ${
                mode === "dark" ? "bg-black" : "bg-white"
              }`}
              style={{ height: `${messagesHeight}px` }}
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.isSent ? "justify-end" : "justify-start"
                  }`}
                >
                  <div className="max-w-[75%]">
                    <div
                      className={`px-4 py-2 text-sm leading-relaxed ${
                        message.isSent
                          ? "bg-blue-500 text-white rounded-[18px] rounded-br-[6px]"
                          : mode === "dark"
                          ? "bg-gray-800 text-white rounded-[18px] rounded-bl-[6px]"
                          : "bg-gray-200 text-gray-900 rounded-[18px] rounded-bl-[6px]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.text}</p>
                    </div>
                    <p
                      className={`text-xs mt-1 px-1 ${
                        mode === "dark" ? "text-gray-400" : "text-gray-500"
                      } ${message.isSent ? "text-right" : "text-left"}`}
                    >
                      {message.timestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* iPhone-style Message Input */}
            <div
              className={`px-4 py-2.5 border-t ${
                mode === "dark"
                  ? "border-gray-700 bg-gray-900"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <div
                    className={`flex items-center rounded-full px-4 py-2.5 ${
                      mode === "dark"
                        ? "bg-gray-800 border-gray-600"
                        : "bg-white border-gray-300"
                    } border`}
                  >
                    <Camera className="w-4 h-4 text-gray-400 mr-2" />
                    <span
                      className={`flex-1 text-sm ${
                        mode === "dark" ? "text-gray-400" : "text-gray-500"
                      }`}
                    >
                      Text Message • SMS
                    </span>
                    <Mic className="w-4 h-4 text-gray-400 ml-2" />
                  </div>
                </div>
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <Send className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              className={`px-4 py-1 text-center ${
                mode === "dark" ? "text-gray-600" : "text-gray-400"
              }`}
            >
              <div className="flex items-center justify-center gap-1">
                <Image
                  src="/textfaker-logo.png"
                  alt="TextFaker"
                  width={8}
                  height={8}
                  className="w-2 h-2 object-contain opacity-70"
                />
                <p className="text-[10px] opacity-70">Made with TextFaker</p>
              </div>
            </div>
          </div>
        </div>

        {/** Bottom**/}
      </div>
    </div>
  );
}
