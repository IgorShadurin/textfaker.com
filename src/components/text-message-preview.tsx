"use client";

import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Download, Send, Camera, Mic } from "lucide-react";
import { BatteryIcon, SignalIcon, WifiIcon } from "@/components/ui/phone-icons";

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
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4">
      {/* Download Button - positioned on top of preview */}
      <div className="flex justify-center">
        <Button
          onClick={onDownload}
          disabled={isDownloading || messages.length === 0}
          className="px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
        >
          <Download className="w-4 h-4 mr-2" />
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
      </div>

      <div className="relative">
        <div
          id="message-preview"
          ref={previewRef}
          className={`w-72 ${
            mode === "dark" ? "bg-black" : "bg-white"
          } rounded-3xl shadow-xl overflow-hidden border border-gray-200`}
          style={{ height: "520px" }}
        >
          {/* iPhone Status Bar */}
          <div
            className={`px-6 py-3 ${
              mode === "dark" ? "text-white" : "text-black"
            }`}
          >
            <div className="flex justify-between items-center text-sm font-medium">
              <span>{deviceTime}</span>
              <div className="flex items-center gap-2">
                {connectionType === "WiFi" ? (
                  <WifiIcon className="w-3 h-3" />
                ) : (
                  <div className="flex items-center gap-1">
                    <SignalIcon strength={signalStrength} className="w-3 h-3" />
                    <span className="text-xs font-medium">{carrier}</span>
                    <span className="text-xs">{connectionType}</span>
                  </div>
                )}
                <BatteryIcon percentage={batteryPercent} className="w-5 h-3" />
              </div>
            </div>
          </div>

          {/* Chat Header */}
          <div
            className={`px-4 py-3 border-b ${
              mode === "dark"
                ? "border-gray-800 bg-gray-900"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center overflow-hidden text-white font-medium text-sm">
                {recipientAvatar ? (
                  <Image
                    src={recipientAvatar}
                    alt="Avatar"
                    width={32}
                    height={32}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{recipientName.charAt(0)}</span>
                )}
              </div>
              <div>
                <h4
                  className={`font-medium text-sm ${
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
            className={`flex-1 p-4 space-y-3 overflow-y-auto ${
              mode === "dark" ? "bg-black" : "bg-white"
            }`}
            style={{ height: "380px" }}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.isSent ? "justify-end" : "justify-start"
                }`}
              >
                <div className="max-w-[70%]">
                  <div
                    className={`px-3 py-2 rounded-2xl text-sm ${
                      message.isSent
                        ? "bg-blue-500 text-white rounded-br-md"
                        : mode === "dark"
                        ? "bg-gray-800 text-white rounded-bl-md"
                        : "bg-gray-200 text-gray-900 rounded-bl-md"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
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
            className={`px-4 py-3 border-t ${
              mode === "dark"
                ? "border-gray-700 bg-gray-900"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div
                  className={`flex items-center rounded-full px-4 py-2 ${
                    mode === "dark"
                      ? "bg-gray-800 border-gray-600"
                      : "bg-white border-gray-300"
                  } border`}
                >
                  <Camera className="w-5 h-5 text-gray-400 mr-3" />
                  <span
                    className={`flex-1 text-sm ${
                      mode === "dark" ? "text-gray-300" : "text-gray-500"
                    }`}
                  >
                    Message
                  </span>
                  <Mic className="w-5 h-5 text-gray-400 ml-3" />
                </div>
              </div>
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <Send className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            className={`px-4 py-2 text-center ${
              mode === "dark" ? "text-gray-400" : "text-gray-500"
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <Image
                src="/textfaker-logo.png"
                alt="TextFaker"
                width={12}
                height={12}
                className="w-3 h-3 object-contain"
              />
              <p className="text-xs">Made with TextFaker</p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center mt-2">
        Preview is scrollable
      </p>
    </div>
  );
}
