"use client";

import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, RotateCcw, User } from "lucide-react";
import { trackFeatureUsage } from "@/lib/analytics";

interface Message {
  id: string;
  text: string;
  isSent: boolean;
  timestamp: string;
}

interface TextMessageSettingsProps {
  recipientName: string;
  setRecipientName: (value: string) => void;
  recipientAvatar: string | null;
  setRecipientAvatar: (value: string | null) => void;
  deviceTime: string;
  setDeviceTime: (value: string) => void;
  timeFormat: "12" | "24";
  setTimeFormat: (value: "12" | "24") => void;

  carrier: string;
  setCarrier: (value: string) => void;
  connectionType: "LTE" | "4G" | "3G" | "WiFi";
  setConnectionType: (value: "LTE" | "4G" | "3G" | "WiFi") => void;
  messages: Message[];
  setMessages: (value: Message[]) => void;
  newMessageText: string;
  setNewMessageText: (value: string) => void;
  newMessageSender: "sent" | "received";
  setNewMessageSender: (value: "sent" | "received") => void;
  newMessageTimestamp: string;
  setNewMessageTimestamp: (value: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  resetToDefaults: () => void;
}

/**
 * Text Message Settings Component
 * Contains all the controls and settings for the text message generator
 */
export function TextMessageSettings({
  recipientName,
  setRecipientName,
  recipientAvatar,
  setRecipientAvatar,
  deviceTime,
  setDeviceTime,
  timeFormat,
  setTimeFormat,

  carrier,
  setCarrier,
  connectionType,
  setConnectionType,
  messages,
  setMessages,
  newMessageText,
  setNewMessageText,
  newMessageSender,
  setNewMessageSender,
  newMessageTimestamp,
  setNewMessageTimestamp,
  fileInputRef,
  resetToDefaults,
}: TextMessageSettingsProps) {
  /**
   * Handles avatar file upload
   */
  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setRecipientAvatar(e.target?.result as string);

        // Track avatar upload
        trackFeatureUsage("upload_avatar", "user_action");
      };
      reader.readAsDataURL(file);
    }
  };

  /**
   * Removes the current avatar
   */
  const removeAvatar = () => {
    setRecipientAvatar(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Track avatar removal
    trackFeatureUsage("remove_avatar", "user_action");
  };

  /**
   * Adds a new message to the conversation
   */
  const addMessage = () => {
    if (newMessageText.trim()) {
      // Use a stable counter-based ID to avoid SSR hydration issues
      const messageId = `msg_${Date.now()}_${messages.length}`;
      const newMessage: Message = {
        id: messageId,
        text: newMessageText,
        isSent: newMessageSender === "sent",
        timestamp: newMessageTimestamp || "Now",
      };
      setMessages([...messages, newMessage]);
      setNewMessageText("");
      // Reset timestamp to current time for next message
      setNewMessageTimestamp(generateCurrentTimestamp());

      // Track message addition from settings panel
      trackFeatureUsage("add_message_settings", newMessageSender);
    }
  };

  /**
   * Generates a current timestamp in the format "Today HH:MM AM/PM"
   */
  const generateCurrentTimestamp = () => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    return `Today ${timeString}`;
  };

  /**
   * Removes a message from the conversation
   */
  const removeMessage = (id: string) => {
    setMessages(messages.filter((msg) => msg.id !== id));

    // Track message deletion
    trackFeatureUsage("delete_message", "user_action");
  };

  return (
    <div className="space-y-4">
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
              <User className="w-5 h-5 text-gray-400" />
            )}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              size="sm"
            >
              Upload
            </Button>
            {recipientAvatar && (
              <Button onClick={removeAvatar} variant="outline" size="sm">
                Remove
              </Button>
            )}
          </div>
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
        <label className="block text-sm font-medium mb-2">Recipient Name</label>
        <input
          type="text"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter recipient name"
        />
      </div>

      {/* Device Time */}
      <div>
        <label className="block text-sm font-medium mb-2">Device Time</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={deviceTime}
            onChange={(e) => setDeviceTime(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="8:26"
          />
          <select
            value={timeFormat}
            onChange={(e) => setTimeFormat(e.target.value as "12" | "24")}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="12">12h</option>
            <option value="24">24h</option>
          </select>
        </div>
      </div>

      {/* Carrier */}
      <div>
        <label className="block text-sm font-medium mb-2">Carrier</label>
        <input
          type="text"
          value={carrier}
          onChange={(e) => setCarrier(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Verizon"
        />
      </div>

      {/* Connection Type */}
      <div>
        <label className="block text-sm font-medium mb-2">Connection</label>
        <select
          value={connectionType}
          onChange={(e) =>
            setConnectionType(e.target.value as "LTE" | "4G" | "3G" | "WiFi")
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="LTE">LTE</option>
          <option value="4G">4G</option>
          <option value="3G">3G</option>
          <option value="WiFi">WiFi</option>
        </select>
      </div>

      {/* Messages */}
      <div>
        <label className="block text-sm font-medium mb-2">Messages</label>
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`p-3 rounded-lg border ${
                message.isSent ? "bg-blue-50 border-blue-200" : "bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Badge
                  variant={message.isSent ? "default" : "secondary"}
                  className="text-xs"
                >
                  {message.isSent ? "Sent" : "Received"}
                </Badge>
                <span className="text-xs text-gray-500">
                  {message.timestamp}
                </span>
                <Button
                  onClick={() => removeMessage(message.id)}
                  variant="ghost"
                  size="sm"
                  className="ml-auto p-1 h-6 w-6"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
              <p className="text-sm">{message.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Add Message */}
      <div>
        <label className="block text-sm font-medium mb-2">Add Message</label>
        <div className="space-y-2">
          <textarea
            value={newMessageText}
            onChange={(e) => setNewMessageText(e.target.value)}
            placeholder="Type your message here..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={3}
          />
          <div>
            <label className="block text-xs font-medium mb-1 text-gray-600">
              Timestamp
            </label>
            <input
              type="text"
              value={newMessageTimestamp}
              onChange={(e) => setNewMessageTimestamp(e.target.value)}
              placeholder="Today 3:45 PM"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <div className="flex gap-1 mt-1">
              <Button
                type="button"
                onClick={() =>
                  setNewMessageTimestamp(generateCurrentTimestamp())
                }
                variant="outline"
                size="sm"
                className="text-xs h-6 px-2"
              >
                Now
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const timeString = new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  });
                  setNewMessageTimestamp(`Yesterday ${timeString}`);
                }}
                variant="outline"
                size="sm"
                className="text-xs h-6 px-2"
              >
                Yesterday
              </Button>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Enter manually or use format: &quot;Today 3:45 PM&quot;,
              &quot;Yesterday 2:30 PM&quot;, etc.
            </div>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <select
                value={newMessageSender}
                onChange={(e) =>
                  setNewMessageSender(e.target.value as "sent" | "received")
                }
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="received">Received</option>
                <option value="sent">Sent</option>
              </select>
            </div>
            <Button
              onClick={addMessage}
              disabled={!newMessageText.trim()}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-1 h-auto bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              Add Message
            </Button>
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
  );
}
