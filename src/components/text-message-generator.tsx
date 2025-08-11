"use client";

import React, { useState, useRef } from "react";
import {
  downloadElementAsImage,
  validateElementForCapture,
  generateTimestampFilename,
} from "@/lib/download-utils";
import { TextMessagePreview } from "@/components/text-message-preview";
import { TextMessageSettings } from "@/components/text-message-settings";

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
 * Main container that holds settings and preview components
 */
const defaultFormData = {
  recipientName: "Contact",
  deviceTime: "8:26",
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
 * Loads saved form data from localStorage
 */
function loadFormData() {
  try {
    const saved = localStorage.getItem("textMessageFormData");
    return saved
      ? { ...defaultFormData, ...JSON.parse(saved) }
      : defaultFormData;
  } catch (error) {
    console.error("Error loading form data:", error);
    return defaultFormData;
  }
}

/**
 * Saves form data to localStorage
 */
function saveFormData(data: typeof defaultFormData) {
  try {
    localStorage.setItem("textMessageFormData", JSON.stringify(data));
  } catch (error) {
    console.error("Error saving form data:", error);
  }
}

export function TextMessageGenerator({ className }: TextMessageGeneratorProps) {
  // All state management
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
   * Handles downloading the preview as an image
   */
  const handleDownload = async () => {
    if (!previewRef.current) return;

    setIsDownloading(true);
    try {
      const elementId = "message-preview";
      if (!validateElementForCapture(elementId)) {
        throw new Error("Invalid element for capture");
      }

      const filename = generateTimestampFilename("textfaker.com");
      await downloadElementAsImage(elementId, filename, { removeBorder: true });
    } catch (error) {
      console.error("Download failed:", error);
      alert("Failed to download image. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Resets all settings to default values
   */
  const resetToDefaults = () => {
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
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className={`${className}`}>
      <div className="flex flex-col lg:flex-row gap-6 w-3/4 mx-auto">
        {/* Settings Panel */}
        <div className="w-full lg:w-1/2">
          <TextMessageSettings
            recipientName={recipientName}
            setRecipientName={setRecipientName}
            recipientAvatar={recipientAvatar}
            setRecipientAvatar={setRecipientAvatar}
            deviceTime={deviceTime}
            setDeviceTime={setDeviceTime}
            timeFormat={timeFormat}
            setTimeFormat={setTimeFormat}
            mode={mode}
            setMode={setMode}
            batteryPercent={batteryPercent}
            setBatteryPercent={setBatteryPercent}
            signalStrength={signalStrength}
            setSignalStrength={setSignalStrength}
            carrier={carrier}
            setCarrier={setCarrier}
            connectionType={connectionType}
            setConnectionType={setConnectionType}
            messages={messages}
            setMessages={setMessages}
            newMessageText={newMessageText}
            setNewMessageText={setNewMessageText}
            newMessageSender={newMessageSender}
            setNewMessageSender={setNewMessageSender}
            fileInputRef={fileInputRef}
            resetToDefaults={resetToDefaults}
          />
        </div>

        {/* Preview Panel */}
        <div className="w-full lg:w-1/2">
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
    </div>
  );
}
