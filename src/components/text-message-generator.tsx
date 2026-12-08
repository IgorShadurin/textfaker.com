"use client";

import React, { useState, useRef } from "react";
import {
  downloadElementAsImage,
  validateElementForCapture,
  generateTimestampFilename,
} from "@/lib/download-utils";
import { trackDownload, trackFeatureUsage } from "@/lib/analytics";
import { TextMessagePreview } from "@/components/text-message-preview";
import { TextMessageSettings } from "@/components/text-message-settings";
import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { TEXT_MESSAGE_GENERATOR_TOOL_SLUG } from "@/lib/tools";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Video,
  X,
} from "lucide-react";

interface Message {
  id: string;
  text: string;
  isSent: boolean;
  timestamp: string;
}

interface TextMessageGeneratorProps {
  className?: string;
}

const YUMCUT_PREVIEW_VIDEOS = [
  {
    id: "1",
    videoUrl: "/stories-preview/1.mp4",
    posterUrl: "/stories-preview/1.jpg",
    previewAlt: "Story preview 1",
    label: "Auto-playing story preview 1",
  },
  {
    id: "2",
    videoUrl: "/stories-preview/2.mp4",
    posterUrl: "/stories-preview/2.jpg",
    previewAlt: "Story preview 2",
    label: "Auto-playing story preview 2",
  },
];

type YumCutPreview = (typeof YUMCUT_PREVIEW_VIDEOS)[number];

/**
 * Text Message Generator Component
 * Main container that holds settings and preview components
 */
const defaultFormData = {
  recipientName: "Contact",
  deviceTime: "8:26",
  timeFormat: "12" as "12" | "24",

  carrier: "Verizon",
  connectionType: "LTE" as "LTE" | "4G" | "3G" | "WiFi",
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

const GENERATOR_STATE_STORAGE_KEY = "textMessageGeneratorStateV2";
const LEGACY_FORM_STORAGE_KEY = "textMessageFormData";
const LEGACY_EDIT_MODE_STORAGE_KEY = "textMessageEditMode";
const SHOW_YUMCUT_MODAL_AFTER_DOWNLOAD = false;

interface PersistedGeneratorState {
  recipientName: string;
  recipientAvatar: string | null;
  deviceTime: string;
  timeFormat: "12" | "24";
  carrier: string;
  connectionType: "LTE" | "4G" | "3G" | "WiFi";
  messages: Message[];
  newMessageText: string;
  newMessageSender: "sent" | "received";
  newMessageTimestamp: string;
  isEditMode: boolean;
}

function isValidMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<Message>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.text === "string" &&
    typeof candidate.isSent === "boolean" &&
    typeof candidate.timestamp === "string"
  );
}

function getDefaultPersistedState(): PersistedGeneratorState {
  return {
    recipientName: defaultFormData.recipientName,
    recipientAvatar: null,
    deviceTime: defaultFormData.deviceTime,
    timeFormat: defaultFormData.timeFormat,
    carrier: defaultFormData.carrier,
    connectionType: defaultFormData.connectionType,
    messages: defaultMessages,
    newMessageText: "",
    newMessageSender: "received",
    newMessageTimestamp: "",
    isEditMode: true,
  };
}

function loadGeneratorState(): PersistedGeneratorState {
  const defaults = getDefaultPersistedState();

  try {
    if (typeof window === "undefined") {
      return defaults;
    }

    const savedStateRaw = localStorage.getItem(GENERATOR_STATE_STORAGE_KEY);
    if (savedStateRaw) {
      const savedState = JSON.parse(
        savedStateRaw
      ) as Partial<PersistedGeneratorState>;

      return {
        recipientName:
          typeof savedState.recipientName === "string"
            ? savedState.recipientName
            : defaults.recipientName,
        recipientAvatar:
          typeof savedState.recipientAvatar === "string" ||
          savedState.recipientAvatar === null
            ? savedState.recipientAvatar
            : defaults.recipientAvatar,
        deviceTime:
          typeof savedState.deviceTime === "string"
            ? savedState.deviceTime
            : defaults.deviceTime,
        timeFormat:
          savedState.timeFormat === "12" || savedState.timeFormat === "24"
            ? savedState.timeFormat
            : defaults.timeFormat,
        carrier:
          typeof savedState.carrier === "string"
            ? savedState.carrier
            : defaults.carrier,
        connectionType:
          savedState.connectionType === "LTE" ||
          savedState.connectionType === "4G" ||
          savedState.connectionType === "3G" ||
          savedState.connectionType === "WiFi"
            ? savedState.connectionType
            : defaults.connectionType,
        messages: Array.isArray(savedState.messages)
          ? savedState.messages.filter(isValidMessage)
          : defaults.messages,
        newMessageText:
          typeof savedState.newMessageText === "string"
            ? savedState.newMessageText
            : defaults.newMessageText,
        newMessageSender:
          savedState.newMessageSender === "sent" ||
          savedState.newMessageSender === "received"
            ? savedState.newMessageSender
            : defaults.newMessageSender,
        newMessageTimestamp:
          typeof savedState.newMessageTimestamp === "string"
            ? savedState.newMessageTimestamp
            : defaults.newMessageTimestamp,
        isEditMode:
          typeof savedState.isEditMode === "boolean"
            ? savedState.isEditMode
            : defaults.isEditMode,
      };
    }

    // Backwards-compatible migration from older storage keys.
    const legacyFormRaw = localStorage.getItem(LEGACY_FORM_STORAGE_KEY);
    const legacyEditModeRaw = localStorage.getItem(
      LEGACY_EDIT_MODE_STORAGE_KEY
    );
    const legacyForm = legacyFormRaw
      ? (JSON.parse(legacyFormRaw) as Partial<typeof defaultFormData>)
      : null;
    const legacyEditMode = legacyEditModeRaw
      ? (JSON.parse(legacyEditModeRaw) as boolean)
      : null;

    if (legacyForm || legacyEditMode !== null) {
      return {
        ...defaults,
        recipientName: legacyForm?.recipientName ?? defaults.recipientName,
        deviceTime: legacyForm?.deviceTime ?? defaults.deviceTime,
        timeFormat: legacyForm?.timeFormat ?? defaults.timeFormat,
        carrier: legacyForm?.carrier ?? defaults.carrier,
        connectionType: legacyForm?.connectionType ?? defaults.connectionType,
        isEditMode:
          typeof legacyEditMode === "boolean"
            ? legacyEditMode
            : defaults.isEditMode,
      };
    }

    return defaults;
  } catch (error) {
    console.error("Error loading generator state:", error);
    return defaults;
  }
}

function saveGeneratorState(data: PersistedGeneratorState) {
  try {
    if (typeof window === "undefined") {
      return;
    }
    localStorage.setItem(GENERATOR_STATE_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Error saving generator state:", error);
  }
}

function YumCutPreviewCard({
  preview,
  registerVideo,
}: {
  preview: YumCutPreview;
  registerVideo: (id: string, node: HTMLVideoElement | null) => void;
}) {
  const [isVideoReady, setIsVideoReady] = useState(false);

  return (
    <a
      href="https://yumcut.com/?utm_source=textfaker.com"
      target="_blank"
      rel="noopener noreferrer"
      className="group relative aspect-[9/16] overflow-hidden rounded-2xl border bg-muted/30"
    >
      <img
        src={preview.posterUrl}
        alt={preview.previewAlt}
        loading="eager"
        decoding="async"
        className={`absolute inset-0 z-10 h-full w-full object-cover transition-opacity duration-300 ${
          isVideoReady ? "opacity-0" : "opacity-100"
        }`}
      />
      <video
        ref={(node) => registerVideo(preview.id, node)}
        className="absolute inset-0 z-0 h-full w-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster={preview.posterUrl}
        webkit-playsinline="true"
        onLoadedData={(event) => {
          const video = event.currentTarget;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.then === "function") {
            playPromise
              .then(() => setIsVideoReady(true))
              .catch(() => {
                setIsVideoReady(false);
              });
          } else if (!video.paused) {
            setIsVideoReady(true);
          }
        }}
        onPlaying={() => setIsVideoReady(true)}
        onError={() => setIsVideoReady(false)}
      >
        <source src={preview.videoUrl} type="video/mp4" />
      </video>
      <span className="sr-only">{preview.label}</span>
    </a>
  );
}

export function TextMessageGenerator({ className }: TextMessageGeneratorProps) {
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCheckingAccess,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setIsCheckingAccess,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(TEXT_MESSAGE_GENERATOR_TOOL_SLUG);

  // All state management
  const [recipientName, setRecipientName] = useState(
    defaultFormData.recipientName
  );
  const [recipientAvatar, setRecipientAvatar] = useState<string | null>(null);
  const [deviceTime, setDeviceTime] = useState(defaultFormData.deviceTime);
  const [timeFormat, setTimeFormat] = useState<"12" | "24">(
    defaultFormData.timeFormat
  );

  const [carrier, setCarrier] = useState(defaultFormData.carrier);
  const [connectionType, setConnectionType] = useState<
    "LTE" | "4G" | "3G" | "WiFi"
  >(defaultFormData.connectionType);
  const [messages, setMessages] = useState<Message[]>(defaultMessages);
  const [newMessageText, setNewMessageText] = useState("");
  const [newMessageSender, setNewMessageSender] = useState<"sent" | "received">(
    "received"
  );
  const [newMessageTimestamp, setNewMessageTimestamp] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);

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

  const [isDownloading, setIsDownloading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Inline editing states
  const [isEditMode, setIsEditMode] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<{
    type:
      | "recipientName"
      | "deviceTime"
      | "carrier"
      | "messageText"
      | "messageTimestamp";
    value: string;
    messageId?: string;
  } | null>(null);

  // Add message modal states
  const [addMessageModalOpen, setAddMessageModalOpen] = useState(false);
  const [newMessageForm, setNewMessageForm] = useState({
    text: "",
    timestamp: "",
    isSent: false,
  });
  const [showYumCutModal, setShowYumCutModal] = useState(false);
  const [yumCutPreloaded, setYumCutPreloaded] = useState(false);
  const yumCutPreloadPromiseRef = useRef<Promise<void> | null>(null);
  const yumCutVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  // Initialize hydrated flag first
  React.useEffect(() => {
    setIsHydrated(true);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (yumCutPreloadPromiseRef.current) return;

    yumCutPreloadPromiseRef.current = Promise.all([
      ...YUMCUT_PREVIEW_VIDEOS.map(({ videoUrl }) => {
        return new Promise<void>((resolve) => {
          const video = document.createElement("video");
          const handleDone = () => {
            video.removeEventListener("loadeddata", handleDone);
            video.removeEventListener("error", handleDone);
            resolve();
          };

          video.preload = "auto";
          video.muted = true;
          video.playsInline = true;
          video.src = videoUrl;
          video.addEventListener("loadeddata", handleDone);
          video.addEventListener("error", handleDone);
          video.load();
        });
      }),
      ...YUMCUT_PREVIEW_VIDEOS.map(({ posterUrl }) => {
        return new Promise<void>((resolve) => {
          const image = new window.Image();
          const handleDone = () => {
            image.removeEventListener("load", handleDone);
            image.removeEventListener("error", handleDone);
            resolve();
          };

          image.addEventListener("load", handleDone);
          image.addEventListener("error", handleDone);
          image.src = posterUrl;
        });
      }),
    ])
      .then(() => {
        setYumCutPreloaded(true);
      })
      .catch(() => {
        setYumCutPreloaded(true);
      });
  }, []);

  React.useEffect(() => {
    if (!showYumCutModal) return;

    Object.values(yumCutVideoRefs.current).forEach((video) => {
      if (!video) return;
      // Ensure autoplay retries when the modal becomes visible (iOS WebKit)
      video.muted = true;
      video.playsInline = true;
      if (video.readyState < 2) {
        video.load();
      }
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    });
  }, [showYumCutModal]);

  React.useEffect(() => {
    if (showYumCutModal) return;
    yumCutVideoRefs.current = {};
  }, [showYumCutModal]);

  // Load saved data and initialize timestamp only after hydration.
  React.useEffect(() => {
    if (!isHydrated) return;

    const savedData = loadGeneratorState();
    setRecipientName(savedData.recipientName);
    setRecipientAvatar(savedData.recipientAvatar);
    setDeviceTime(savedData.deviceTime);
    setTimeFormat(savedData.timeFormat);
    setCarrier(savedData.carrier);
    setConnectionType(savedData.connectionType);
    setMessages(savedData.messages);
    setNewMessageText(savedData.newMessageText);
    setNewMessageSender(savedData.newMessageSender);
    setNewMessageTimestamp(
      savedData.newMessageTimestamp || generateCurrentTimestamp()
    );
    setIsEditMode(savedData.isEditMode);
  }, [isHydrated]);

  // Persist full generator draft, so redirects (Google auth / Stripe) never lose user input.
  React.useEffect(() => {
    if (!isHydrated) return;

    saveGeneratorState({
      recipientName,
      recipientAvatar,
      deviceTime,
      timeFormat,
      carrier,
      connectionType,
      messages,
      newMessageText,
      newMessageSender,
      newMessageTimestamp,
      isEditMode,
    });
  }, [
    isHydrated,
    recipientName,
    recipientAvatar,
    deviceTime,
    timeFormat,
    carrier,
    connectionType,
    messages,
    newMessageText,
    newMessageSender,
    newMessageTimestamp,
    isEditMode,
  ]);

  /**
   * Handles downloading the preview as an image
   */
  const handleDownload = async () => {
    if (
      !previewRef.current ||
      isDownloading ||
      isCheckingAccess ||
      isProcessingPayment ||
      isCreatingCheckoutSession
    ) {
      return;
    }

    setIsCheckingAccess(true);
    const accessSnapshot = await fetchToolAccessStatus();
    setIsCheckingAccess(false);

    if (!accessSnapshot) {
      alert("Failed to check generation access. Please try again.");
      return;
    }

    if (accessSnapshot.access === "needs_login") {
      setShowLoginRequiredModal(true);
      return;
    }

    if (accessSnapshot.access === "needs_payment") {
      setShowPaymentRequiredModal(true);
      return;
    }

    setPaymentNotice(null);

    setIsDownloading(true);

    // Temporarily disable edit mode to prevent borders from rendering
    const originalEditMode = isEditMode;
    setIsEditMode(false);

    // Add a temporary CSS class to hide all edit borders during download
    const tempStyle = document.createElement("style");
    tempStyle.textContent = `
      /* Hide all editable item borders during download */
      [data-editable-item="true"] {
        border: none !important;
        background: transparent !important;
        border-radius: 0 !important;
        box-shadow: none !important;
      }
      
      /* Override Tailwind border classes */
      [data-editable-item="true"].border-2 {
        border-width: 0 !important;
      }
      
      [data-editable-item="true"].border-dashed {
        border-style: none !important;
      }
      
      [data-editable-item="true"].border-blue-400 {
        border-color: transparent !important;
      }
      
      [data-editable-item="true"].rounded-md {
        border-radius: 0 !important;
      }
      
      /* Hide hover effects */
      [data-editable-item="true"]:hover {
        border: none !important;
        background: transparent !important;
        border-color: transparent !important;
      }
      
      /* Hide group hover effects */
      [data-editable-item="true"].group:hover {
        border: none !important;
        background: transparent !important;
      }
      
      /* Hide edit indicator icons */
      [data-editable-item="true"] .absolute {
        display: none !important;
      }
      
      /* Force all children to have no borders */
      [data-editable-item="true"] * {
        border: none !important;
        outline: none !important;
      }
    `;
    document.head.appendChild(tempStyle);

    /**
     * Sends a Telegram notification in the background without blocking UI
     * @param filename - The downloaded file name
     */
    const notifyDownloadInBackground = (): void => {
      try {
        const payload = {
          type: "download" as const,
          userAgent:
            typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
        };
        // Fire-and-forget; do not await and swallow errors
        fetch("/api/telegram-notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {
          // Intentionally ignore to not affect UI
        });
      } catch (error) {
        // Intentionally ignore to not affect UI
        void error;
      }
    };

    try {
      // Small delay to ensure DOM updates are applied
      await new Promise((resolve) => setTimeout(resolve, 200));

      const elementId = "message-preview";
      if (!validateElementForCapture(elementId)) {
        throw new Error("Invalid element for capture");
      }

      const filename = generateTimestampFilename("textfaker.com");
      // Trigger notification in parallel (no filename is sent per requirements)
      notifyDownloadInBackground();

      // Define target dimensions for consistent high-quality output across all devices
      // Using iPhone 16 Pro dimensions as the standard
      const TARGET_WIDTH = 384; // iPhone 16 Pro width from sizing config
      const TARGET_HEIGHT = 835; // iPhone 16 Pro height from sizing config

      // Start actual download with forced dimensions
      let authorized = false;
      await downloadElementAsImage(elementId, filename, {
        beforeDownload: async () => {
          const result = await recordToolUse();
          if (!result) throw new Error("Could not check export access");
          authorized = result.authorized;
          if (!authorized && result.access === "needs_login") setShowLoginRequiredModal(true);
          if (!authorized && result.access === "needs_payment") setShowPaymentRequiredModal(true);
          return authorized;
        },
        removeBorder: true,
        width: TARGET_WIDTH,
        height: TARGET_HEIGHT,
      });

      if (!authorized) return;

      // Track successful download
      trackDownload(filename, navigator.userAgent);
      if (yumCutPreloadPromiseRef.current && !yumCutPreloaded) {
        await yumCutPreloadPromiseRef.current;
      }
      if (SHOW_YUMCUT_MODAL_AFTER_DOWNLOAD) {
        setShowYumCutModal(true);
      }
    } catch (error) {
      console.error("Download failed:", error);
      alert("Failed to download image. Please try again.");
    } finally {
      // Clean up: remove the temporary style and restore edit mode
      document.head.removeChild(tempStyle);
      setIsEditMode(originalEditMode);
      setIsDownloading(false);
    }
  };

  /**
   * Handles opening the edit modal for a specific field
   */
  const handleEdit = (
    type:
      | "recipientName"
      | "deviceTime"
      | "carrier"
      | "messageText"
      | "messageTimestamp",
    currentValue: string,
    messageId?: string
  ) => {
    setEditingField({ type, value: currentValue, messageId });
    setEditModalOpen(true);
  };

  /**
   * Handles saving edited values
   */
  const handleSaveEdit = (newValue: string) => {
    if (!editingField) return;

    switch (editingField.type) {
      case "recipientName":
        setRecipientName(newValue);
        break;
      case "deviceTime":
        setDeviceTime(newValue);
        break;
      case "carrier":
        setCarrier(newValue);
        break;
      case "messageText":
        if (editingField.messageId) {
          setMessages(
            messages.map((msg) =>
              msg.id === editingField.messageId
                ? { ...msg, text: newValue }
                : msg
            )
          );
        }
        break;
      case "messageTimestamp":
        if (editingField.messageId) {
          setMessages(
            messages.map((msg) =>
              msg.id === editingField.messageId
                ? { ...msg, timestamp: newValue }
                : msg
            )
          );
        }
        break;
    }

    // Track field edit
    trackFeatureUsage("edit_field", editingField.type);

    setEditModalOpen(false);
    setEditingField(null);
  };

  /**
   * Handles opening the add message modal
   */
  const handleOpenAddMessage = () => {
    setNewMessageForm({
      text: "",
      timestamp: generateCurrentTimestamp(),
      isSent: false,
    });
    setAddMessageModalOpen(true);
  };

  /**
   * Handles saving a new message from the modal
   */
  const handleSaveNewMessage = () => {
    if (!newMessageForm.text.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: newMessageForm.text,
      isSent: newMessageForm.isSent,
      timestamp: newMessageForm.timestamp || generateCurrentTimestamp(),
    };

    setMessages([...messages, newMessage]);
    setAddMessageModalOpen(false);
    setNewMessageForm({
      text: "",
      timestamp: "",
      isSent: false,
    });

    // Track message creation
    trackFeatureUsage(
      "add_message",
      newMessageForm.isSent ? "sent" : "received"
    );
  };

  /**
   * Resets all settings to default values
   */
  const resetToDefaults = () => {
    setRecipientName(defaultFormData.recipientName);
    setRecipientAvatar(null);
    setDeviceTime(defaultFormData.deviceTime);
    setTimeFormat(defaultFormData.timeFormat);

    setCarrier(defaultFormData.carrier);
    setConnectionType(defaultFormData.connectionType);
    setMessages(defaultMessages);
    setNewMessageText("");
    setNewMessageSender("received");
    setNewMessageTimestamp(generateCurrentTimestamp());
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // Track reset to defaults
    trackFeatureUsage("reset_settings", "all");
  };

  const isBusy = isDownloading || isCheckingAccess || isProcessingPayment;

  return (
    <div className={`${className}`}>
      <div className="w-full md:w-3/4 md:mx-auto space-y-3 mb-4">
        {paymentNotice && (
          <div
            className={`rounded-lg border px-3 py-2 text-sm ${
              paymentNotice.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : paymentNotice.tone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              {paymentNotice.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              {paymentNotice.text}
            </span>
          </div>
        )}

        {isProcessingPayment && (
          <div className="rounded-lg border bg-amber-50 border-amber-200 px-3 py-2 text-sm text-amber-900 inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 w-full md:w-3/4 md:mx-auto">
        {/* Preview Panel - First on mobile, second on desktop */}
        <div className="w-full lg:w-1/2 order-1 lg:order-2">
          <TextMessagePreview
            mode="light"
            deviceTime={deviceTime}
            connectionType={connectionType}
            carrier={carrier}
            recipientName={recipientName}
            recipientAvatar={recipientAvatar}
            messages={messages}
            isDownloading={isBusy}
            onDownload={handleDownload}
            previewRef={previewRef}
            isEditMode={isEditMode}
            onEdit={handleEdit}
          />
        </div>

        {/* Settings Panel - Second on mobile, first on desktop */}
        <div className="w-full lg:w-1/2 order-2 lg:order-1">
          <div className="space-y-4">
            {/* Edit Mode Toggle */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0 p-4 bg-gray-50 rounded-lg border">
              <div>
                <h3 className="font-semibold text-sm">Inline Editing</h3>
                <p className="text-xs text-gray-600">
                  {isEditMode
                    ? "Click on highlighted elements in the preview to edit them"
                    : "Enable inline editing to click on preview elements directly"}
                </p>
              </div>
              <Button
                onClick={() => setIsEditMode(!isEditMode)}
                variant={isEditMode ? "default" : "outline"}
                size="sm"
                className="flex items-center gap-2 self-start sm:self-auto"
              >
                <Edit3 className="w-4 h-4" />
                {isEditMode ? "Exit Edit" : "Enable Edit"}
              </Button>
            </div>

            {/* Settings Form - Only render after hydration to prevent SSR mismatch */}
            {isHydrated ? (
              <TextMessageSettings
                recipientName={recipientName}
                setRecipientName={setRecipientName}
                recipientAvatar={recipientAvatar}
                setRecipientAvatar={setRecipientAvatar}
                deviceTime={deviceTime}
                setDeviceTime={setDeviceTime}
                timeFormat={timeFormat}
                setTimeFormat={setTimeFormat}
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
                newMessageTimestamp={newMessageTimestamp}
                setNewMessageTimestamp={setNewMessageTimestamp}
                fileInputRef={fileInputRef}
                resetToDefaults={resetToDefaults}
              />
            ) : (
              <div className="space-y-4 animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
                <div className="h-12 bg-gray-200 rounded-lg"></div>
                <div className="h-12 bg-gray-200 rounded-lg"></div>
                <div className="h-12 bg-gray-200 rounded-lg"></div>
                <div className="h-32 bg-gray-200 rounded-lg"></div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Add Message Button - only visible in edit mode */}
      {isEditMode && !isBusy && (
        <div className="fixed bottom-6 right-6 z-50">
          <Button
            onClick={handleOpenAddMessage}
            className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200"
            size="sm"
          >
            <Plus className="w-6 h-6 text-white" />
            <span className="sr-only">Add Message</span>
          </Button>
        </div>
      )}

      {/* Add Message Modal */}
      <Dialog open={addMessageModalOpen} onOpenChange={setAddMessageModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Message</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Message Text */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Message Text
              </label>
              <textarea
                value={newMessageForm.text}
                onChange={(e) =>
                  setNewMessageForm({ ...newMessageForm, text: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={4}
                placeholder="Type your message here..."
              />
            </div>

            {/* Timestamp */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Timestamp
              </label>
              <input
                type="text"
                value={newMessageForm.timestamp}
                onChange={(e) =>
                  setNewMessageForm({
                    ...newMessageForm,
                    timestamp: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Today 3:45 PM"
              />
              <div className="flex gap-1 mt-2">
                <Button
                  type="button"
                  onClick={() =>
                    setNewMessageForm({
                      ...newMessageForm,
                      timestamp: generateCurrentTimestamp(),
                    })
                  }
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 px-2"
                >
                  Now
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    setNewMessageForm({
                      ...newMessageForm,
                      timestamp:
                        "Yesterday " +
                        new Date().toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        }),
                    })
                  }
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 px-2"
                >
                  Yesterday
                </Button>
              </div>
            </div>

            {/* Message Type */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Message Type
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() =>
                    setNewMessageForm({ ...newMessageForm, isSent: false })
                  }
                  variant={!newMessageForm.isSent ? "default" : "outline"}
                  size="sm"
                  className="flex-1"
                >
                  Received
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    setNewMessageForm({ ...newMessageForm, isSent: true })
                  }
                  variant={newMessageForm.isSent ? "default" : "outline"}
                  size="sm"
                  className="flex-1"
                >
                  Sent
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setAddMessageModalOpen(false)}
              className="flex items-center gap-2"
            >
              <X className="w-4 h-4" />
              Cancel
            </Button>
            <Button
              onClick={handleSaveNewMessage}
              disabled={!newMessageForm.text.trim()}
              className="flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Add Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Edit{" "}
              {editingField?.type === "recipientName"
                ? "Contact Name"
                : editingField?.type === "deviceTime"
                ? "Device Time"
                : editingField?.type === "carrier"
                ? "Carrier"
                : editingField?.type === "messageText"
                ? "Message Text"
                : editingField?.type === "messageTimestamp"
                ? "Message Timestamp"
                : "Field"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {editingField?.type === "messageText" ? (
              <textarea
                value={editingField.value}
                onChange={(e) =>
                  setEditingField({ ...editingField, value: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={4}
                placeholder="Enter message text..."
              />
            ) : (
              <input
                type="text"
                value={editingField?.value || ""}
                onChange={(e) =>
                  setEditingField(
                    editingField
                      ? { ...editingField, value: e.target.value }
                      : null
                  )
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={
                  editingField?.type === "recipientName"
                    ? "Enter contact name..."
                    : editingField?.type === "deviceTime"
                    ? "Enter time (e.g., 8:26)..."
                    : editingField?.type === "carrier"
                    ? "Enter carrier name..."
                    : editingField?.type === "messageTimestamp"
                    ? "Enter timestamp (e.g., Today 3:45 PM)..."
                    : "Enter value..."
                }
              />
            )}
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setEditModalOpen(false)}
              className="flex items-center gap-2"
            >
              <X className="w-4 h-4" />
              Cancel
            </Button>
            <Button
              onClick={() => handleSaveEdit(editingField?.value || "")}
              className="flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        loginOpen={showLoginRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
      />

      {/* Post-Download YumCut Modal */}
      <Dialog open={showYumCutModal} onOpenChange={setShowYumCutModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Video className="h-5 w-5" />
              Create Viral Videos with YumCut
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Turn this screenshot into a full viral short.{" "}
              <a
                href="https://yumcut.com/?utm_source=textfaker.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4 hover:text-foreground/80"
              >
                YumCut
              </a>{" "}
              helps you go from a simple idea to a ready-to-post vertical story
              in minutes with hooks, captions, b-roll, and voiceover built in.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {YUMCUT_PREVIEW_VIDEOS.map((preview) => (
                <YumCutPreviewCard
                  key={preview.id}
                  preview={preview}
                  registerVideo={(id, node) => {
                    yumCutVideoRefs.current[id] = node;
                  }}
                />
              ))}
            </div>
          </div>

          <DialogFooter className="sm:flex-row">
            <Button
              asChild
              className="flex items-center gap-2 bg-emerald-500 text-white hover:bg-emerald-600 focus-visible:ring-emerald-500"
            >
              <a
                href="https://yumcut.com/?utm_source=textfaker.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Sparkles className="w-4 h-4" />
                Try YumCut
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
