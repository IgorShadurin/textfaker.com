"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, RotateCcw } from "lucide-react";
import {
  downloadElementAsImage,
  validateElementForCapture,
  generateTimestampFilename,
} from "@/lib/download-utils";
import { TextMessagePreview } from "@/components/text-message-preview";

interface Message {
  id: string;
  text: string;
  isSent: boolean;
  timestamp: string;
}

interface TextMessageGeneratorProps {
  className?: string;
}

/**
 * Text Message Generator Component
 * Creates realistic fake text message conversations
 */
const defaultFormData = {
  recipientName: "Contact",
  deviceTime: "9:41",
  timeFormat: "12" as "12" | "24",
  mode: "light" as "light" | "dark",
  batteryPercent: 100,
  signalStrength: 4,
  carrier: "Sprint",
  connectionType: "LTE" as "LTE" | "4G" | "3G" | "WiFi" | "1x" | "none",
};

const defaultMessages: Message[] = [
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
];

/**
 * Load form data from localStorage
 */
function loadFormData() {
  if (typeof window === "undefined") return defaultFormData;

  try {
    const saved = localStorage.getItem("textfaker-form-data");
    return saved
      ? { ...defaultFormData, ...JSON.parse(saved) }
      : defaultFormData;
  } catch (error) {
    console.error("Error loading form data:", error);
    return defaultFormData;
  }
}

/**
 * Save form data to localStorage
 */
function saveFormData(data: typeof defaultFormData) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem("textfaker-form-data", JSON.stringify(data));
  } catch (error) {
    console.error("Error saving form data:", error);
  }
}

export function TextMessageGenerator({ className }: TextMessageGeneratorProps) {
  const [recipientName, setRecipientName] = useState(
    defaultFormData.recipientName
  );
  const [recipientAvatar, setRecipientAvatar] = useState<string | null>(null);
  const [deviceTime, setDeviceTime] = useState(defaultFormData.deviceTime);
  const [timeFormat, setTimeFormat] = useState<"12" | "24">(
    defaultFormData.timeFormat
  );
  const [mode, setMode] = useState<"light" | "dark">(defaultFormData.mode);
  const [batteryPercent, setBatteryPercent] = useState(
    defaultFormData.batteryPercent
  );
  const [signalStrength, setSignalStrength] = useState(
    defaultFormData.signalStrength
  );
  const [carrier, setCarrier] = useState(defaultFormData.carrier);
  const [connectionType, setConnectionType] = useState<
    "LTE" | "4G" | "3G" | "WiFi" | "1x" | "none"
  >(defaultFormData.connectionType);
  const [messages, setMessages] = useState<Message[]>(defaultMessages);
  const [newMessageText, setNewMessageText] = useState("");
  const [newMessageSender, setNewMessageSender] = useState<"sent" | "received">(
    "received"
  );
  const [isDownloading, setIsDownloading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load saved data on component mount
  React.useEffect(() => {
    const savedData = loadFormData();
    setRecipientName(savedData.recipientName);
    setDeviceTime(savedData.deviceTime);
    setTimeFormat(savedData.timeFormat);
    setMode(savedData.mode);
    if (savedData.batteryPercent !== undefined)
      setBatteryPercent(savedData.batteryPercent);
    if (savedData.signalStrength !== undefined)
      setSignalStrength(savedData.signalStrength);
    if (savedData.carrier !== undefined) setCarrier(savedData.carrier);
    if (savedData.connectionType !== undefined)
      setConnectionType(savedData.connectionType);
  }, []);

  // Save form data whenever it changes
  React.useEffect(() => {
    saveFormData({
      recipientName,
      deviceTime,
      timeFormat,
      mode,
      batteryPercent,
      signalStrength,
      carrier,
      connectionType,
    });
  }, [
    recipientName,
    deviceTime,
    timeFormat,
    mode,
    batteryPercent,
    signalStrength,
    carrier,
    connectionType,
  ]);

  /**
   * Adds a new message to the conversation
   */
  const addMessage = (): void => {
    if (!newMessageText.trim()) return;

    const now = new Date();
    const newMessage: Message = {
      id: Date.now().toString(),
      text: newMessageText.trim(),
      isSent: newMessageSender === "sent",
      timestamp: now.toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: timeFormat === "12",
      }),
    };

    setMessages([...messages, newMessage]);
    setNewMessageText("");
  };

  /**
   * Resets all form data to default values
   */
  const resetToDefaults = (): void => {
    setRecipientName(defaultFormData.recipientName);
    setRecipientAvatar(null);
    setDeviceTime(defaultFormData.deviceTime);
    setTimeFormat(defaultFormData.timeFormat);
    setMode(defaultFormData.mode);
    setBatteryPercent(defaultFormData.batteryPercent);
    setSignalStrength(defaultFormData.signalStrength);
    setCarrier(defaultFormData.carrier);
    setConnectionType(defaultFormData.connectionType);
    setMessages(defaultMessages);
    setNewMessageText("");
    setNewMessageSender("received");

    // Clear localStorage
    if (typeof window !== "undefined") {
      localStorage.removeItem("textfaker-form-data");
    }
  };

  /**
   * Removes a message from the conversation
   */
  const removeMessage = (messageId: string) => {
    setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
  };

  /**
   * Handles avatar upload
   */
  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setRecipientAvatar(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  /**
   * Downloads the conversation as an image
   */
  const handleDownload = async () => {
    if (!validateElementForCapture("message-preview")) {
      alert("Preview not ready. Please ensure messages are visible.");
      return;
    }

    setIsDownloading(true);
    try {
      const filename = generateTimestampFilename("fake-text-conversation");
      await downloadElementAsImage("message-preview", filename, {
        backgroundColor: mode === "dark" ? "#000000" : "#ffffff",
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : "Download failed");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={`${className}`}>
      <div className="flex flex-col lg:flex-row gap-6 max-w-6xl mx-auto">
        {/* Controls Panel */}
        <div className="w-full lg:w-72 space-y-4">
          {/* Recipient Avatar */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Recipient Avatar
            </label>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                {recipientAvatar ? (
                  <Image
                    src={recipientAvatar}
                    alt="Avatar"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-500">P</span>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs"
              >
                Upload
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* Recipient Name */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Recipient Name
            </label>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contact name"
            />
          </div>

          {/* Messages List */}
          <div>
            <label className="block text-sm font-medium mb-2">Messages</label>
            <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-2">
              {messages.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">
                  No messages yet. Add your first message below.
                </p>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className="flex items-start gap-2 p-2 bg-gray-50 rounded text-xs"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant={message.isSent ? "default" : "secondary"}
                          className="text-xs px-1 py-0"
                        >
                          {message.isSent ? "You" : recipientName}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-700">{message.text}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMessage(message.id)}
                      className="h-6 w-6 p-0"
                      title="Delete message"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Message Input */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Message Input
            </label>
            <div className="space-y-2">
              <textarea
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    addMessage();
                  }
                }}
                placeholder="Type your message here... (Press Enter to add, Shift+Enter for new line)"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
              />
              <div className="flex gap-2">
                <div className="relative">
                  <select
                    value={newMessageSender}
                    onChange={(e) =>
                      setNewMessageSender(e.target.value as "sent" | "received")
                    }
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white pr-8"
                  >
                    <option value="received">Received</option>
                    <option value="sent">Sent</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                    <svg
                      className="fill-current h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                    </svg>
                  </div>
                </div>
                <Button
                  onClick={addMessage}
                  size="sm"
                  className="flex-1"
                  disabled={!newMessageText.trim()}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Message
                </Button>
              </div>
            </div>
          </div>

          {/* Device Time */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Device Time
            </label>
            <input
              type="text"
              value={deviceTime}
              onChange={(e) => setDeviceTime(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="9:41"
            />
          </div>

          {/* Time Format */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Time format
            </label>
            <div className="relative">
              <select
                value={
                  timeFormat === "12"
                    ? "Standard (12-hour clock)"
                    : "24-hour clock"
                }
                onChange={(e) =>
                  setTimeFormat(
                    e.target.value === "Standard (12-hour clock)" ? "12" : "24"
                  )
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
              >
                <option value="Standard (12-hour clock)">
                  Standard (12-hour clock)
                </option>
                <option value="24-hour clock">24-hour clock</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                <svg
                  className="fill-current h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Mode */}
          <div>
            <label className="block text-sm font-medium mb-2">Mode</label>
            <div className="relative">
              <select
                value={mode === "light" ? "Light" : "Dark"}
                onChange={(e) =>
                  setMode(e.target.value === "Light" ? "light" : "dark")
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
              >
                <option value="Light">Light</option>
                <option value="Dark">Dark</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                <svg
                  className="fill-current h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Battery Percentage */}
          <div>
            <label className="block text-sm font-medium mb-2">Battery %</label>
            <input
              type="range"
              min="1"
              max="100"
              value={batteryPercent}
              onChange={(e) => setBatteryPercent(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              style={{
                background: `linear-gradient(to right, ${
                  batteryPercent <= 20 ? "#ef4444" : "#3b82f6"
                } 0%, ${
                  batteryPercent <= 20 ? "#ef4444" : "#3b82f6"
                } ${batteryPercent}%, #e5e7eb ${batteryPercent}%, #e5e7eb 100%)`,
              }}
            />
            <div className="flex justify-between text-xs mt-2">
              <span className="text-gray-400">1%</span>
              <span
                className={`font-semibold px-2 py-1 rounded text-xs ${
                  batteryPercent <= 20
                    ? "bg-red-100 text-red-600"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                {batteryPercent}%
              </span>
              <span className="text-gray-400">100%</span>
            </div>
          </div>

          {/* Carrier Settings */}
          <div>
            <label className="block text-sm font-medium mb-2">Carrier</label>
            <input
              type="text"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Sprint"
            />
          </div>

          {/* Signal Strength */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Signal Strength
            </label>
            <div className="relative">
              <select
                value={signalStrength}
                onChange={(e) => setSignalStrength(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
              >
                <option value={0}>No Signal</option>
                <option value={1}>Weak (1 bar)</option>
                <option value={2}>Fair (2 bars)</option>
                <option value={3}>Good (3 bars)</option>
                <option value={4}>Excellent (4 bars)</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                <svg
                  className="fill-current h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Connection Type */}
          <div>
            <label className="block text-sm font-medium mb-2">Connection</label>
            <div className="relative">
              <select
                value={connectionType}
                onChange={(e) =>
                  setConnectionType(
                    e.target.value as
                      | "LTE"
                      | "4G"
                      | "3G"
                      | "WiFi"
                      | "1x"
                      | "none"
                  )
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white"
              >
                <option value="LTE">LTE</option>
                <option value="4G">4G</option>
                <option value="3G">3G</option>
                <option value="WiFi">WiFi</option>
                <option value="1x">1x</option>
                <option value="none">No Connection</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                <svg
                  className="fill-current h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Reset Button */}
          <div>
            <Button
              onClick={resetToDefaults}
              variant="outline"
              size="sm"
              className="w-full text-xs"
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              Reset to Defaults
            </Button>
          </div>
        </div>

        {/* Preview Panel */}
        <TextMessagePreview
          mode={mode}
          deviceTime={deviceTime}
          connectionType={connectionType}
          signalStrength={signalStrength}
          carrier={carrier}
          batteryPercent={batteryPercent}
          recipientName={recipientName}
          recipientAvatar={recipientAvatar}
          messages={messages}
          isDownloading={isDownloading}
          onDownload={handleDownload}
          previewRef={previewRef}
        />
      </div>
    </div>
  );
}
