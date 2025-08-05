"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Trash2, Plus, RotateCcw } from "lucide-react";
import {
  downloadElementAsImage,
  validateElementForCapture,
  generateTimestampFilename,
} from "@/lib/download-utils";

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
    return saved ? { ...defaultFormData, ...JSON.parse(saved) } : defaultFormData;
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
  const [recipientName, setRecipientName] = useState(defaultFormData.recipientName);
  const [recipientAvatar, setRecipientAvatar] = useState<string | null>(null);
  const [deviceTime, setDeviceTime] = useState(defaultFormData.deviceTime);
  const [timeFormat, setTimeFormat] = useState<"12" | "24">(defaultFormData.timeFormat);
  const [mode, setMode] = useState<"light" | "dark">(defaultFormData.mode);
  const [messages, setMessages] = useState<Message[]>(defaultMessages);
  const [newMessageText, setNewMessageText] = useState("");
  const [newMessageSender, setNewMessageSender] = useState<"sent" | "received">("received");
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
  }, []);

  // Save form data whenever it changes
  React.useEffect(() => {
    saveFormData({
      recipientName,
      deviceTime,
      timeFormat,
      mode,
    });
  }, [recipientName, deviceTime, timeFormat, mode]);

  /**
   * Adds a new message to the conversation
   */
  const addMessage = (): void => {
    if (!newMessageText.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: newMessageText.trim(),
      isSent: newMessageSender === "sent",
      timestamp: new Date().toLocaleString("en-US", {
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
    <div className={`flex gap-8 ${className}`}>
      {/* Controls Panel */}
      <div className="w-80 space-y-6">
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
              <select
                value={newMessageSender}
                onChange={(e) => setNewMessageSender(e.target.value as "sent" | "received")}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="received">Received</option>
                <option value="sent">Sent</option>
              </select>
              <Button onClick={addMessage} size="sm" className="flex-1" disabled={!newMessageText.trim()}>
                <Plus className="w-4 h-4 mr-1" />
                Add Message
              </Button>
            </div>
          </div>
        </div>

        {/* Device Time */}
        <div>
          <label className="block text-sm font-medium mb-2">Device Time</label>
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
          <label className="block text-sm font-medium mb-2">Time format</label>
          <select
            value={
              timeFormat === "12" ? "Standard (12-hour clock)" : "24-hour clock"
            }
            onChange={(e) =>
              setTimeFormat(
                e.target.value === "Standard (12-hour clock)" ? "12" : "24"
              )
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Standard (12-hour clock)">
              Standard (12-hour clock)
            </option>
            <option value="24-hour clock">24-hour clock</option>
          </select>
        </div>

        {/* Mode */}
        <div>
          <label className="block text-sm font-medium mb-2">Mode</label>
          <select
            value={mode === "light" ? "Light" : "Dark"}
            onChange={(e) =>
              setMode(e.target.value === "Light" ? "light" : "dark")
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Light">Light</option>
            <option value="Dark">Dark</option>
          </select>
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

        {/* Messages List */}
        <div>
          <label className="block text-sm font-medium mb-2">Messages</label>
          <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-2">
            {messages.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">
                No messages yet. Add your first message above.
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
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Preview Panel */}
      <div className="flex flex-1 flex-col justify-center gap-3">
        {/* Download Button - positioned above iPhone */}
        <div className="flex justify-center">
          <Button
            onClick={handleDownload}
            disabled={isDownloading || messages.length === 0}
            className="px-6"
          >
            <Download className="w-4 h-4 mr-2" />
            {isDownloading ? "Downloading..." : "Download"}
          </Button>
        </div>

        <div className="relative mx-auto">
          <div
            id="message-preview"
            ref={previewRef}
            className={`w-80 ${
              mode === "dark" ? "bg-black" : "bg-white"
            } rounded-3xl shadow-2xl overflow-hidden border border-gray-200`}
            style={{ height: "600px" }}
          >
            {/* iPhone Status Bar */}
            <div
              className={`px-6 py-3 ${
                mode === "dark" ? "text-white" : "text-black"
              }`}
            >
              <div className="flex justify-between items-center text-sm font-medium">
                <span>{deviceTime}</span>
                <div className="flex items-center gap-1">
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                  </div>
                  <div className="w-6 h-3 border border-current rounded-sm ml-2">
                    <div className="w-full h-full bg-current rounded-sm"></div>
                  </div>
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
              style={{ height: "450px" }}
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

        <p className="text-sm text-gray-500 text-center">
          Preview is scrollable
        </p>
      </div>
    </div>
  );
}
