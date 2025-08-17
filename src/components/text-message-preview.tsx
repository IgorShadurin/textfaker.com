"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Send } from "lucide-react";
import { WifiIcon } from "@/components/ui/phone-icons";
import { EditableItem } from "@/components/ui/editable-item";
import { DownloadButton } from "@/components/ui/download-button";
import { calculateIPhoneDimensions } from "@/lib/utils";
import {
  getIMessageSizing,
  type DeviceKey,
  IMESSAGE_COLORS,
} from "@/lib/imessage-sizes";

interface Message {
  id: string;
  text: string;
  isSent: boolean;
  timestamp: string;
}

interface TextMessagePreviewProps {
  mode: "light" | "dark";
  deviceTime: string;
  connectionType: "LTE" | "4G" | "3G" | "WiFi";

  carrier: string;

  recipientName: string;
  recipientAvatar: string | null;
  messages: Message[];
  isDownloading: boolean;
  onDownload: () => void;
  onDownloadSequence?: () => void;
  previewRef: React.RefObject<HTMLDivElement | null>;
  // Optional props for customization
  showBorders?: boolean;
  showDownloadButton?: boolean;
  showWrapper?: boolean;
  // Device sizing configuration
  deviceConfig?: DeviceKey;
  // Inline editing props
  isEditMode?: boolean;
  onEdit?: (
    type:
      | "recipientName"
      | "deviceTime"
      | "carrier"
      | "messageText"
      | "messageTimestamp",
    currentValue: string,
    messageId?: string
  ) => void;
}

/**
 * Text Message Preview Component
 * Displays a realistic phone mockup with text messages
 */
export function TextMessagePreview({
  mode,
  deviceTime,
  connectionType,
  carrier,

  recipientName,
  recipientAvatar,
  messages,
  isDownloading,
  onDownload,
  onDownloadSequence,
  previewRef,
  showBorders = true,
  showDownloadButton = true,
  showWrapper = true,
  deviceConfig = "iphone-16-pro",
  isEditMode = false,
  onEdit,
}: TextMessagePreviewProps) {
  // Get sizing configuration
  const sizingConfig = getIMessageSizing(deviceConfig);

  // Hook to detect mobile screen size
  const [isMobile, setIsMobile] = useState(false);
  const [downloadSequence, setDownloadSequence] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Check on mount
    checkMobile();

    // Add resize listener
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Current width: w-96 = 384px (24rem in Tailwind) or from sizing config
  const PREVIEW_WIDTH = sizingConfig ? sizingConfig.device.width : 384; // pixels

  // Calculate dimensions using helper function or sizing config
  const { previewHeight, messagesHeight } = sizingConfig
    ? {
        previewHeight: sizingConfig.device.height,
        messagesHeight: sizingConfig.messageArea.height,
      }
    : calculateIPhoneDimensions(PREVIEW_WIDTH);

  // Phone component JSX
  const phoneComponent = (
    <div
      id="message-preview"
      ref={previewRef}
      className={`ios-system-font ${sizingConfig ? "" : "w-96"} ${
        mode === "dark" ? "bg-black" : "bg-white"
      } ${showBorders ? "rounded-[32px]" : ""} shadow-2xl overflow-hidden ${
        showBorders
          ? mode === "dark"
            ? "border border-gray-800"
            : "border border-gray-300"
          : ""
      }`}
      style={{
        height: `${previewHeight}px`,
        width: sizingConfig ? `${sizingConfig.device.width}px` : undefined,
      }}
    >
      {/* Header Container */}
      <div
        className={`relative border-b ${
          mode === "dark"
            ? "bg-black border-gray-700"
            : "bg-white border-gray-200"
        }`}
        style={
          sizingConfig
            ? {
                height: `${sizingConfig.header.height}px`,
                backgroundColor: sizingConfig.header.backgroundColor,
                borderBottomWidth: `${sizingConfig.header.borderWidth}px`,
                borderBottomColor: sizingConfig.header.borderColor,
              }
            : { minHeight: "100px" } // Fallback for non-sizing mode
        }
      >
        {/* Time - Absolute Position */}
        <div
          className="absolute"
          style={
            sizingConfig
              ? {
                  top: `${sizingConfig.header.positions.time.top}px`,
                  left: `${sizingConfig.header.positions.time.left}px`,
                }
              : { top: "12px", left: "20px" } // Fallback position
          }
        >
          <EditableItem
            isEditMode={isEditMode}
            isDownloading={isDownloading}
            onClick={() => onEdit?.("deviceTime", deviceTime)}
            className="inline-block"
          >
            <span
              className={`text-sm font-semibold tracking-tight ${
                mode === "dark" ? "text-white" : "text-black"
              }`}
            >
              {deviceTime}
            </span>
          </EditableItem>
        </div>

        {/* Network Group (Signal + Carrier + Connection + Battery) - Absolute Position */}
        <div
          className={`absolute flex items-center gap-1.5 text-sm font-semibold ${
            mode === "dark" ? "text-white" : "text-black"
          }`}
          style={
            sizingConfig
              ? {
                  top: `${sizingConfig.header.positions.networkGroup.top}px`,
                  right: `${sizingConfig.header.positions.networkGroup.right}px`,
                }
              : { top: "12px", right: "20px" } // Fallback position
          }
        >
          {connectionType === "WiFi" ? (
            <WifiIcon className="w-3.5 h-3.5" />
          ) : (
            <div className="flex items-center gap-0.5">
              <Image
                src="/network-bar-new.svg"
                alt="Signal strength"
                width={17}
                height={12}
                className="h-3"
                style={{ maxHeight: "12px" }}
              />
              <EditableItem
                isEditMode={isEditMode}
                isDownloading={isDownloading}
                onClick={() => onEdit?.("carrier", carrier)}
                className="inline-block"
              >
                <span className="text-xs font-medium tracking-tight">
                  {carrier}
                </span>
              </EditableItem>
              <span className="text-xs font-medium tracking-tight">
                {connectionType}
              </span>
            </div>
          )}
          <Image
            src="/battery.svg"
            alt="Battery"
            width={25}
            height={12}
            className="w-6 h-3"
          />
        </div>

        {/* Contact Avatar - Absolute Position */}
        <div
          className="absolute rounded-full flex items-center justify-center overflow-hidden text-white font-semibold"
          style={
            sizingConfig
              ? {
                  top: `${sizingConfig.header.positions.contact.top}px`,
                  left: `calc(50% - ${sizingConfig.header.avatar.size / 2}px)`, // Horizontally centered
                  width: `${sizingConfig.header.avatar.size}px`,
                  height: `${sizingConfig.header.avatar.size}px`,
                  background: `linear-gradient(to bottom, ${sizingConfig.header.avatar.gradientTop}, ${sizingConfig.header.avatar.gradientBottom})`,
                }
              : {
                  top: "45px",
                  left: "16px",
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#blue-500",
                } // Fallback
          }
        >
          {recipientAvatar ? (
            <Image
              src={recipientAvatar}
              alt="Avatar"
              width={sizingConfig ? sizingConfig.header.avatar.size : 32}
              height={sizingConfig ? sizingConfig.header.avatar.size : 32}
              className="w-full h-full object-cover"
            />
          ) : (
            <span style={{ fontSize: sizingConfig ? "1.17rem" : "0.875rem" }}>
              {recipientName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {/* Back Arrow - Absolute Position */}
        <div
          className="absolute flex items-center justify-center"
          style={
            sizingConfig
              ? {
                  top: `${sizingConfig.header.positions.backArrow.top}px`,
                  left: `${sizingConfig.header.positions.backArrow.left}px`,
                  width: `${sizingConfig.header.backArrow.width}px`,
                  height: `${sizingConfig.header.backArrow.height}px`,
                }
              : { top: "60px", left: "16px", width: "12px", height: "21px" } // Fallback
          }
        >
          <svg
            width={sizingConfig ? sizingConfig.header.backArrow.width : 12}
            height={sizingConfig ? sizingConfig.header.backArrow.height : 21}
            viewBox="0 0 12 21"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10.5 19.5L1.5 10.5L10.5 1.5"
              stroke={
                sizingConfig ? sizingConfig.header.backArrow.color : "#007aff"
              }
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Contact Name with Right Arrow - Absolute Position */}
        <div
          className="absolute flex items-center justify-center"
          style={
            sizingConfig
              ? {
                  top: `${sizingConfig.header.positions.contactName.top}px`,
                  left: "50%",
                  transform: "translateX(-50%)", // Horizontally centered
                }
              : { top: "85px", left: "50%", transform: "translateX(-50%)" } // Fallback
          }
        >
          <EditableItem
            isEditMode={isEditMode}
            isDownloading={isDownloading}
            onClick={() => onEdit?.("recipientName", recipientName)}
            className="inline-flex items-center"
          >
            <h4
              className="font-semibold"
              style={
                sizingConfig
                  ? {
                      color: sizingConfig?.colors?.contactName ?? "#323232",
                      lineHeight: 1,
                      margin: 0,
                      padding: 0,
                      fontSize: "0.64rem", // 40% smaller than text-base (1rem) - was 20%, now additional 20%
                      whiteSpace: "nowrap", // Prevent text wrapping
                    }
                  : {
                      color: mode === "dark" ? "white" : "black",
                      lineHeight: 1,
                      margin: 0,
                      padding: 0,
                      fontSize: "1rem",
                      whiteSpace: "nowrap", // Prevent text wrapping
                    }
              }
            >
              {recipientName}
            </h4>

            {/* Right Arrow Icon */}
            <svg
              width="5"
              height="8"
              viewBox="0 0 5 8"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ marginLeft: "3px", marginTop: "2px" }}
            >
              <path
                d="M1 1L4 4L1 7"
                stroke="#ceced0"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </EditableItem>
        </div>

        {/* Attach Icon - Positioned absolutely within main container */}
        {sizingConfig && (
          <div
            className="absolute rounded-full flex items-center justify-center"
            style={{
              top: `${sizingConfig.inputArea.attachIcon.top}px`,
              left: `${sizingConfig.inputArea.attachIcon.left}px`,
              width: `${sizingConfig.header.attachIcon.size}px`,
              height: `${sizingConfig.header.attachIcon.size}px`,
              backgroundColor: sizingConfig.header.attachIcon.backgroundColor,
            }}
          >
            <svg
              width={sizingConfig.header.attachIcon.plusSize}
              height={sizingConfig.header.attachIcon.plusSize}
              viewBox="0 0 13 13"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6.5 1V12M1 6.5H12"
                stroke={sizingConfig.header.attachIcon.plusColor}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}

        {/* Text Input - Positioned absolutely within main container */}
        {sizingConfig && (
          <div
            className="absolute flex items-center rounded-full px-4 py-2.5 border"
            style={{
              top: `${sizingConfig.inputArea.textInput.top}px`,
              left: `${sizingConfig.inputArea.textInput.left}px`,
              width: isMobile
                ? `calc(100% - ${sizingConfig.inputArea.textInput.left}px - ${sizingConfig.inputArea.attachIcon.left}px)`
                : `${sizingConfig.inputArea.textInput.width}px`,
              backgroundColor:
                sizingConfig?.colors?.textInputBackground ?? "#ffffff",
              borderColor: mode === "dark" ? "#6b7280" : "#d1d5db",
            }}
          >
            <span
              className={`flex-1 text-sm ${
                mode === "dark" ? "text-gray-400" : "text-gray-500"
              }`}
            >
              Text Message • SMS
            </span>
            <svg
              className="ml-2"
              style={{
                color: IMESSAGE_COLORS.MICROPHONE_ICON,
                height: "16px",
                width: "auto",
                maxHeight: "16px",
              }}
              viewBox="0 0 1024 1024"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="xMidYMid meet"
            >
              <path d="M512 672c70.4 0 128-57.6 128-128V224c0-70.4-57.6-128-128-128s-128 57.6-128 128v320c0 70.4 57.6 128 128 128z" />
              <path d="M704 384c-15.4 0-28 12.6-28 28v138c0 90.4-73.6 164-164 164s-164-73.6-164-164v-138c0-15.4-12.6-28-28-28s-28 12.6-28 28v138c0 111.8 83.8 204.4 192 218.2V872h-72c-15.4 0-28 12.6-28 28s12.6 28 28 28h200c15.4 0 28-12.6 28-28s-12.6-28-28-28h-72v-103.8c108.2-13.8 192-106.4 192-218.2v-138c0-15.4-12.6-28-28-28z" />
            </svg>
          </div>
        )}
      </div>

      {/* Messages */}
      <div
        className={`flex-1 px-4 py-2 space-y-2 overflow-y-auto ${
          mode === "dark" ? "bg-black" : "bg-white"
        }`}
        style={
          sizingConfig
            ? {
                height: `${sizingConfig.messageArea.height}px`,
                backgroundColor: sizingConfig.messageArea.backgroundColor,
              }
            : { height: `${messagesHeight}px` }
        }
      >
        {messages.map((message, index) => (
          <div
            key={message.id}
            data-message-index={index}
            className={`flex ${
              message.isSent ? "justify-end" : "justify-start"
            }`}
          >
            <div className="max-w-[75%]">
              <EditableItem
                isEditMode={isEditMode}
                isDownloading={isDownloading}
                onClick={() =>
                  onEdit?.("messageText", message.text, message.id)
                }
                className="mb-1"
              >
                <div
                  className="px-4 py-2 text-sm leading-relaxed rounded-[18px]"
                  style={{
                    backgroundColor: message.isSent
                      ? sizingConfig?.colors?.sentMessageBackground ?? "#34c859"
                      : sizingConfig?.colors?.receivedMessageBackground ??
                        "#e9e9eb",
                    color: message.isSent
                      ? sizingConfig?.colors?.sentMessageText ?? "#ffffff"
                      : sizingConfig?.colors?.receivedMessageText ?? "#232324",
                    borderBottomRightRadius: message.isSent ? "6px" : "18px",
                    borderBottomLeftRadius: message.isSent ? "18px" : "6px",
                  }}
                >
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </div>
              </EditableItem>
              <EditableItem
                isEditMode={isEditMode}
                isDownloading={isDownloading}
                onClick={() =>
                  onEdit?.("messageTimestamp", message.timestamp, message.id)
                }
                className="inline-block"
              >
                <p
                  className={`text-xs mt-1 px-1 ${
                    message.isSent ? "text-right" : "text-left"
                  }`}
                  style={{
                    color: sizingConfig?.colors?.timestamp ?? "#232324",
                  }}
                >
                  {message.timestamp}
                </p>
              </EditableItem>
            </div>
          </div>
        ))}
      </div>

      {/* iPhone-style Message Input - Only render when NOT using sizing config */}
      {!sizingConfig && (
        <div
          className={`px-4 py-2.5 border-t ${
            mode === "dark"
              ? "bg-black border-gray-700"
              : "bg-white border-gray-200"
          }`}
          style={{ minHeight: "54px" }}
        >
          <div className="flex items-center gap-2 h-full">
            <div className="flex-1">
              <div
                className={`flex items-center rounded-full px-4 py-2.5 ${
                  mode === "dark"
                    ? "bg-gray-800 border-gray-600"
                    : "bg-white border-gray-300"
                } border`}
              >
                <span
                  className={`flex-1 text-sm ${
                    mode === "dark" ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Text Message • SMS
                </span>
                <svg
                  className="ml-2"
                  style={{
                    color: IMESSAGE_COLORS.MICROPHONE_ICON,
                    height: "16px",
                    width: "auto",
                    maxHeight: "16px",
                  }}
                  viewBox="0 0 1024 1024"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="xMidYMid meet"
                >
                  <path d="M512 672c70.4 0 128-57.6 128-128V224c0-70.4-57.6-128-128-128s-128 57.6-128 128v320c0 70.4 57.6 128 128 128z" />
                  <path d="M704 384c-15.4 0-28 12.6-28 28v138c0 90.4-73.6 164-164 164s-164-73.6-164-164v-138c0-15.4-12.6-28-28-28s-28 12.6-28 28v138c0 111.8 83.8 204.4 192 218.2V872h-72c-15.4 0-28 12.6-28 28s12.6 28 28 28h200c15.4 0 28-12.6 28-28s-12.6-28-28-28h-72v-103.8c108.2-13.8 192-106.4 192-218.2v-138c0-15.4-12.6-28-28-28z" />
                </svg>
              </div>
            </div>
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <Send className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Return with or without wrapper
  if (!showWrapper) {
    return phoneComponent;
  }

  return (
    <div className="flex flex-1 flex-col gap-2 md:gap-4 md:bg-gray-100 md:dark:bg-gray-800 md:rounded-2xl md:p-6">
      <div className="relative flex flex-col items-start gap-2 md:gap-4">
        {/* Top Download Button - conditionally shown */}
        {showDownloadButton && (
          <div className="flex items-center justify-center lg:justify-end w-full mb-8 lg:mb-0 gap-2">
            <input
              id="download-sequence-top"
              type="checkbox"
              className="mt-1"
              checked={downloadSequence}
              onChange={(e) => setDownloadSequence(e.target.checked)}
            />
            <label htmlFor="download-sequence-top" className="text-sm">
              Sequence
            </label>
            <DownloadButton
              onClick={
                downloadSequence && onDownloadSequence
                  ? onDownloadSequence
                  : onDownload
              }
              isDownloading={isDownloading}
              disabled={messages.length === 0}
            />
          </div>
        )}

        <div className="flex justify-center w-full">{phoneComponent}</div>

        {/* Bottom Download Button - Mobile only */}
        {showDownloadButton && (
          <div className="flex items-center justify-center w-full md:hidden gap-2">
            <input
              id="download-sequence-bottom"
              type="checkbox"
              className="mt-1"
              checked={downloadSequence}
              onChange={(e) => setDownloadSequence(e.target.checked)}
            />
            <label htmlFor="download-sequence-bottom" className="text-sm">
              Sequence
            </label>
            <DownloadButton
              onClick={
                downloadSequence && onDownloadSequence
                  ? onDownloadSequence
                  : onDownload
              }
              isDownloading={isDownloading}
              disabled={messages.length === 0}
            />
          </div>
        )}
      </div>
    </div>
  );
}
