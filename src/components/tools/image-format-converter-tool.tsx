"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createImageFormatConverterCopyText,
  createImageFormatConverterOutputContract,
  detectImageFormatConverterSourceType,
  formatImageFormatConverterBytes,
  formatImageFormatConverterSizeDelta,
  getImageFormatConverterAcceptValue,
  imageFormatConverterSourceTypes,
  imageFormatConverterTargetFormats,
  validateImageFormatConverterOutput,
  type ImageFormatConverterSourceType,
  type ImageFormatConverterTargetFormat,
  type ImageFormatConverterTargetMimeType,
  type ImageFormatConverterValidation,
} from "@/lib/image-format-converter";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState =
  | "idle"
  | "selected"
  | "converting"
  | "ready"
  | "error"
  | "locked";

type EncoderSupport = Record<ImageFormatConverterTargetMimeType, boolean>;

type DecodedImage = {
  height: number;
  previewUrl?: string;
  source: CanvasImageSource;
  width: number;
};

type ConvertedImageResult = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  fileName: string;
  originalFileName: string;
  originalSize: number;
  outputExtension: string;
  outputFormat: ImageFormatConverterTargetFormat;
  outputMimeType: string;
  outputSize: number;
  previewUrl: string;
  sizeDelta: string;
  sourceHeight: number;
  sourceWidth: number;
  validation: ImageFormatConverterValidation;
};

const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;
const defaultEncoderSupport: EncoderSupport = {
  "image/png": true,
  "image/jpeg": false,
  "image/webp": false,
  "image/avif": false,
};

export type ImageFormatConverterToolConfig = {
  acceptedSourceTypes?: ImageFormatConverterSourceType[];
  acceptedSourceText?: string;
  ariaLabel?: string;
  emptyStateText?: string;
  fixedTargetMimeType?: ImageFormatConverterTargetMimeType;
  privacyText?: string;
  readyText?: (formatLabel: string) => string;
  resultDescription?: string;
  resultTitle?: string;
  selectButtonLabel?: string;
  selectHeading?: string;
  selectedPreviewUrlFactory?: (
    file: File
  ) => Promise<{ notice?: string; url: string }>;
  sourceDecoder?: (file: File, quality: number) => Promise<DecodedImage>;
  supportedFormatsTitle?: string;
  toolName?: string;
  toolSlug?: string;
  unsupportedFileMessage?: string;
};

const defaultToolConfig = {
  acceptedSourceText:
    "PNG, JPG, JPEG, JFIF, PJPEG, PJP, WebP, AVIF, GIF, and BMP images up to 50 MB.",
  ariaLabel: "Select an image to convert to another format",
  emptyStateText:
    "Choose a browser-readable image to create a verified output file.",
  privacyText:
    "Images are decoded, converted, validated, previewed, and downloaded locally in your browser.",
  resultDescription:
    "MIME, extension, dimensions, file size, filename, and Blob checks.",
  resultTitle: "Conversion result",
  selectButtonLabel: "Select image",
  selectHeading: "Choose an image",
  supportedFormatsTitle: "Supported browser formats",
  toolName: "Image Format Converter",
  toolSlug: "image-format-converter",
  unsupportedFileMessage:
    "Choose a PNG, JPG, JPEG, JFIF, PJPEG, PJP, WebP, AVIF, GIF, or BMP image file.",
} satisfies Required<
  Pick<
    ImageFormatConverterToolConfig,
    | "acceptedSourceText"
    | "ariaLabel"
    | "emptyStateText"
    | "privacyText"
    | "resultDescription"
    | "resultTitle"
    | "selectButtonLabel"
    | "selectHeading"
    | "supportedFormatsTitle"
    | "toolName"
    | "toolSlug"
    | "unsupportedFileMessage"
  >
>;

export function ImageFormatConverterTool({
  config,
}: {
  config?: ImageFormatConverterToolConfig;
}) {
  const toolConfig = useMemo(
    () => ({
      ...defaultToolConfig,
      ...config,
    }),
    [config]
  );
  const allowedSourceTypes =
    toolConfig.acceptedSourceTypes ?? imageFormatConverterSourceTypes;
  const availableTargetFormats = toolConfig.fixedTargetMimeType
    ? imageFormatConverterTargetFormats.filter(
        (format) => format.mimeType === toolConfig.fixedTargetMimeType
      )
    : imageFormatConverterTargetFormats;
  const acceptValue = useMemo(
    () => getImageFormatConverterAcceptValue(allowedSourceTypes),
    [allowedSourceTypes]
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRequestIdRef = useRef(0);
  const selectedPreviewUrlRef = useRef<string | null>(null);
  const resultRef = useRef<ConvertedImageResult | null>(null);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(toolConfig.toolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(
    null
  );
  const [selectedPreviewNotice, setSelectedPreviewNotice] = useState<
    string | null
  >(null);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);
  const [targetMimeType, setTargetMimeType] =
    useState<ImageFormatConverterTargetMimeType>(
      toolConfig.fixedTargetMimeType ?? "image/png"
    );
  const [quality, setQuality] = useState(0.92);
  const [matteColor, setMatteColor] = useState("#ffffff");
  const [encoderSupport, setEncoderSupport] = useState<EncoderSupport>(
    defaultEncoderSupport
  );
  const [result, setResult] = useState<ConvertedImageResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    selectedPreviewUrlRef.current = selectedPreviewUrl;
  }, [selectedPreviewUrl]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    let cancelled = false;

    detectEncoderSupport().then((support) => {
      if (cancelled) return;
      setEncoderSupport(support);
      const nextTargetMimeType =
        toolConfig.fixedTargetMimeType ?? targetMimeType;
      if (!support[nextTargetMimeType]) {
        setTargetMimeType("image/png");
      } else if (nextTargetMimeType !== targetMimeType) {
        setTargetMimeType(nextTargetMimeType);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [targetMimeType, toolConfig.fixedTargetMimeType]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrlRef.current) {
        URL.revokeObjectURL(selectedPreviewUrlRef.current);
      }
      revokeResultUrls(resultRef.current);
    };
  }, []);

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });
  }, []);

  const resetTool = useCallback(() => {
    previewRequestIdRef.current += 1;
    setState("idle");
    setMessage(null);
    setCopied(false);
    setSelectedFile(null);
    setSelectedPreviewNotice(null);
    setIsPreparingPreview(false);
    setSelectedPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const prepareSelectedPreview = useCallback(
    async (file: File) => {
      const requestId = previewRequestIdRef.current + 1;
      previewRequestIdRef.current = requestId;
      setSelectedPreviewNotice(null);
      setIsPreparingPreview(true);
      setSelectedPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });

      try {
        const preview = toolConfig.selectedPreviewUrlFactory
          ? await toolConfig.selectedPreviewUrlFactory(file)
          : { url: URL.createObjectURL(file) };

        if (previewRequestIdRef.current !== requestId) {
          URL.revokeObjectURL(preview.url);
          return;
        }

        setSelectedPreviewUrl(preview.url);
        setSelectedPreviewNotice(preview.notice ?? null);
      } catch {
        if (previewRequestIdRef.current === requestId) {
          setSelectedPreviewNotice(
            "Preview unavailable, but the selected file can still be converted."
          );
        }
      } finally {
        if (previewRequestIdRef.current === requestId) {
          setIsPreparingPreview(false);
        }
      }
    },
    [toolConfig]
  );

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      clearResult();
      setMessage(null);

      const sourceType = detectImageFormatConverterSourceType(
        file,
        allowedSourceTypes
      );
      if (!sourceType) {
        resetTool();
        setState("error");
        setMessage(toolConfig.unsupportedFileMessage);
        return;
      }

      if (file.size === 0) {
        resetTool();
        setState("error");
        setMessage("Choose an image file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setSelectedFile(file);
      void prepareSelectedPreview(file);
      setState("selected");
    },
    [
      allowedSourceTypes,
      clearResult,
      prepareSelectedPreview,
      resetTool,
      setPaymentNotice,
      toolConfig.unsupportedFileMessage,
    ]
  );

  const convertSelectedFile = useCallback(async () => {
    if (!selectedFile) {
      setState("error");
      setMessage("Choose an image file before converting.");
      return;
    }

    const contract = createImageFormatConverterOutputContract({
      allowedSourceTypes,
      file: selectedFile,
      targetMimeType,
    });

    if (!contract) {
      setState("error");
      setMessage("Choose a supported source image and output format.");
      return;
    }

    if (!encoderSupport[targetMimeType]) {
      setState("error");
      setMessage(
        `${contract.format.label} output is not available in this browser. Choose another format.`
      );
      return;
    }

    setCopied(false);
    setPaymentNotice(null);
    clearResult();
    setState("converting");
    setMessage(null);

    try {
      const converted = await convertImageFile({
        decodeSource: toolConfig.sourceDecoder,
        file: selectedFile,
        format: contract.format,
        matteColor,
        outputFileName: contract.fileName,
        quality,
        toolName: toolConfig.toolName,
      });

      const accessSnapshot = await fetchToolAccessStatus();
      if (!accessSnapshot) {
        revokeResultUrls(converted);
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        revokeResultUrls(converted);
        setState("locked");
        setMessage(
          `${toolConfig.toolName} result is ready. Sign in to download it.`
        );
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        revokeResultUrls(converted);
        setState("locked");
        setMessage(
          `${toolConfig.toolName} result is ready. Upgrade to continue.`
        );
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();
      if (!recordedUse) {
        revokeResultUrls(converted);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setResult(converted);
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be converted in the browser."
      );
    }
  }, [
    clearResult,
    allowedSourceTypes,
    encoderSupport,
    fetchToolAccessStatus,
    matteColor,
    quality,
    recordToolUse,
    selectedFile,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    targetMimeType,
    toolConfig.sourceDecoder,
    toolConfig.toolName,
  ]);

  const selectedFormat = availableTargetFormats.find(
    (format) => format.mimeType === targetMimeType
  );
  const qualityPercent = Math.round(quality * 100);
  const resultStats = useMemo(() => {
    if (!result) return [];
    const stats = [
      { label: "MIME", value: result.outputMimeType },
      { label: "Extension", value: result.outputExtension },
      {
        label: "Dimensions",
        value: `${result.sourceWidth} x ${result.sourceHeight} px`,
      },
      {
        label: "Output size",
        value: formatImageFormatConverterBytes(result.outputSize),
      },
      { label: "Size change", value: result.sizeDelta },
      {
        label: "Blob",
        value: result.validation.hasBlob ? "Generated" : "Missing",
      },
    ];

    if (result.outputFormat.supportsQuality) {
      stats.push({
        label: "Quality",
        value: `${qualityPercent}%`,
      });
    }

    return stats;
  }, [qualityPercent, result]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) selectFile(file);
  };

  const handleCopyAll = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleFormatChange = (mimeType: ImageFormatConverterTargetMimeType) => {
    setTargetMimeType(mimeType);
    if (result) {
      clearResult();
      setState(selectedFile ? "selected" : "idle");
    }
  };

  const handleQualityChange = (value: number) => {
    setQuality(value);
    if (result) {
      clearResult();
      setState(selectedFile ? "selected" : "idle");
    }
  };

  const handleMatteColorChange = (value: string) => {
    setMatteColor(value);
    if (result) {
      clearResult();
      setState(selectedFile ? "selected" : "idle");
    }
  };

  return (
    <>
      <div className="mb-4 space-y-3">
        {paymentNotice ? (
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
                <AlertTriangle className="h-4 w-4" />
              )}
              {paymentNotice.text}
            </span>
          </div>
        ) : null}

        {isProcessingPayment ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(340px,1.08fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel={toolConfig.ariaLabel}
          onFiles={handleFiles}
        >
          {selectedPreviewUrl ? (
            <img
              src={selectedPreviewUrl}
              alt={`Selected image preview for ${
                selectedFile?.name ?? "image format conversion"
              }`}
              className="max-h-56 w-full max-w-md rounded-md border bg-background object-contain"
            />
          ) : isPreparingPreview ? (
            <div className="flex h-56 w-full max-w-md flex-col items-center justify-center gap-3 rounded-md border bg-background text-sm text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
              Preparing preview...
            </div>
          ) : selectedFile && selectedPreviewNotice ? (
            <div className="flex h-56 w-full max-w-md flex-col items-center justify-center gap-3 rounded-md border bg-background p-6 text-center text-sm text-muted-foreground">
              <AlertTriangle className="h-8 w-8 text-amber-600" />
              <span className="font-medium text-foreground">
                Preview unavailable
              </span>
              <span>The selected file can still be converted.</span>
            </div>
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              {state === "converting" ? (
                <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloud className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              {toolConfig.selectHeading}
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              {toolConfig.acceptedSourceText}
            </p>
          </div>

          {toolConfig.fixedTargetMimeType ? (
            <div className="mt-5 w-full max-w-md rounded-lg border bg-background p-4 text-left">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon className="h-4 w-4" />
                Output format
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {selectedFormat?.label ?? "Selected"} output is locked for this
                dedicated {toolConfig.toolName}.
              </p>
              <p className="mt-3 inline-flex rounded-md border bg-muted/40 px-3 py-2 text-sm font-semibold">
                {selectedFormat?.mimeType} {selectedFormat?.extension}
              </p>
            </div>
          ) : (
            <div
              data-upload-no-click
              className="mt-5 w-full max-w-md rounded-lg border bg-background p-4 text-left"
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon className="h-4 w-4" />
                Output format
              </div>
              <div
                className={cn(
                  "mt-3 grid gap-2",
                  availableTargetFormats.length > 2
                    ? "grid-cols-2 sm:grid-cols-4"
                    : "grid-cols-2"
                )}
              >
                {availableTargetFormats.map((format) => {
                  const supported = encoderSupport[format.mimeType];
                  return (
                    <button
                      key={format.mimeType}
                      type="button"
                      title={
                        supported
                          ? format.notes
                          : `${format.label} canvas export is not available in this browser.`
                      }
                      disabled={!supported}
                      className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        targetMimeType === format.mimeType
                          ? "border-foreground bg-foreground text-background"
                          : "bg-background text-foreground hover:bg-muted"
                      }`}
                      onClick={() => handleFormatChange(format.mimeType)}
                    >
                      {format.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {selectedFormat?.notes}
              </p>
            </div>
          )}

          {selectedFormat?.supportsQuality ? (
            <div
              data-upload-no-click
              className="mt-4 w-full max-w-md rounded-lg border bg-background p-4 text-left"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <SlidersHorizontal className="h-4 w-4" />
                  Quality
                </div>
                <span className="text-sm font-semibold">{qualityPercent}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.01}
                value={quality}
                className="mt-3 w-full"
                onChange={(event) =>
                  handleQualityChange(Number(event.target.value))
                }
              />
            </div>
          ) : null}

          {targetMimeType === "image/jpeg" ? (
            <div
              data-upload-no-click
              className="mt-4 w-full max-w-md rounded-lg border bg-background p-4 text-left"
            >
              <label className="flex items-center justify-between gap-3 text-sm font-medium">
                JPEG matte
                <input
                  type="color"
                  value={matteColor}
                  className="h-9 w-12 cursor-pointer rounded border bg-background"
                  onChange={(event) =>
                    handleMatteColorChange(event.target.value)
                  }
                />
              </label>
              <p className="mt-2 text-sm text-muted-foreground">
                Transparent pixels are flattened over this color for JPG output.
              </p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileImage className="h-4 w-4" />
              {toolConfig.selectButtonLabel}
            </Button>
            <Button
              type="button"
              disabled={!selectedFile || state === "converting"}
              onClick={() => void convertSelectedFile()}
            >
              {state === "converting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SlidersHorizontal className="h-4 w-4" />
              )}
              Convert image
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            {toolConfig.privacyText}
          </div>

          {selectedPreviewNotice ? (
            <p className="mt-3 max-w-md text-xs text-muted-foreground">
              {selectedPreviewNotice}
            </p>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">
                {toolConfig.resultTitle}
              </h2>
              <p className="text-sm text-muted-foreground">
                {toolConfig.resultDescription}
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <EmptyState text={toolConfig.emptyStateText} />
            ) : null}

            {state === "selected" ? (
              <StatusMessage
                icon={<SlidersHorizontal className="h-5 w-5" />}
                title="Ready to convert"
                text={
                  toolConfig.readyText?.(selectedFormat?.label ?? "selected") ??
                  `Create a ${
                    selectedFormat?.label ?? "selected"
                  } output from the selected image.`
                }
              />
            ) : null}

            {state === "converting" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Converting image"
                text="Drawing pixels to canvas, exporting a Blob, and re-decoding the result for objective checks."
              />
            ) : null}

            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                result={result}
                resultStats={resultStats}
                sourcePreviewUrl={selectedPreviewUrl}
                onCopyAll={handleCopyAll}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not convert this image"
                text={message || "Try another supported image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to download this image."}
              />
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <SupportedFormats
          sourceTypes={allowedSourceTypes}
          title={toolConfig.supportedFormatsTitle}
        />
      </div>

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
    </>
  );
}

function ResultView({
  copied,
  result,
  resultStats,
  sourcePreviewUrl,
  onCopyAll,
}: {
  copied: boolean;
  result: ConvertedImageResult;
  resultStats: { label: string; value: string }[];
  sourcePreviewUrl: string | null;
  onCopyAll: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Result ready
            </p>
            <p className="mt-1 text-sm">
              {result.fileName} passed MIME, extension, dimensions, size,
              filename, and Blob checks.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-100"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {resultStats.map((item) => (
          <div key={item.label} className="rounded-md border bg-muted/30 p-3">
            <p className="text-xs uppercase text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 break-words text-sm font-semibold">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {sourcePreviewUrl ? (
          <figure>
            <img
              src={sourcePreviewUrl}
              alt="Original image preview before format conversion"
              className="h-48 w-full rounded-md border bg-muted/30 object-contain"
            />
            <figcaption className="mt-2 text-xs text-muted-foreground">
              Source image
            </figcaption>
          </figure>
        ) : null}
        <figure>
          <img
            src={result.previewUrl}
            alt="Converted image preview after format conversion"
            className="h-48 w-full rounded-md border bg-muted/30 object-contain"
          />
          <figcaption className="mt-2 text-xs text-muted-foreground">
            Converted image
          </figcaption>
        </figure>
      </div>

      <Button asChild className="w-full sm:w-auto">
        <a href={result.downloadUrl} download={result.fileName}>
          <Download className="h-4 w-4" />
          Download {result.outputFormat.label}
        </a>
      </Button>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <StatusMessage
      icon={<ImageIcon className="h-5 w-5" />}
      title="No image selected"
      text={text}
    />
  );
}

function StatusMessage({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-5 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border bg-background">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function SupportedFormats({
  sourceTypes,
  title,
}: {
  sourceTypes: ImageFormatConverterSourceType[];
  title: string;
}) {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">Source images</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {sourceTypes.map((sourceType) => (
              <span
                key={sourceType.extension}
                className="rounded-md border bg-muted/30 px-2 py-1 text-xs"
              >
                {sourceType.label}
              </span>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Output checks</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>MIME type matches the selected encoder.</li>
            <li>Download extension matches the output MIME.</li>
            <li>Decoded output dimensions match the source pixels.</li>
            <li>Blob generation succeeds with a nonzero file size.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

async function convertImageFile({
  decodeSource,
  file,
  format,
  matteColor,
  outputFileName,
  quality,
  toolName,
}: {
  decodeSource?: (file: File, quality: number) => Promise<DecodedImage>;
  file: File;
  format: ImageFormatConverterTargetFormat;
  matteColor: string;
  outputFileName: string;
  quality: number;
  toolName: string;
}): Promise<ConvertedImageResult> {
  const decoded = decodeSource
    ? await decodeSource(file, quality)
    : await decodeImage(file);
  const pixelCount = decoded.width * decoded.height;
  if (pixelCount > maxCanvasPixels) {
    throw new Error("Choose an image below 48 megapixels for browser export.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = decoded.width;
  canvas.height = decoded.height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas drawing is not available in this browser.");
  }

  if (format.mimeType === "image/jpeg") {
    context.fillStyle = matteColor;
    context.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);

  const blob = await canvasToBlob(canvas, format.mimeType, quality);
  if (blob.type.toLowerCase() !== format.mimeType.toLowerCase()) {
    throw new Error(
      `${
        format.label
      } export is not supported in this browser. Canvas returned ${
        blob.type || "an unknown MIME type"
      } instead.`
    );
  }
  if (blob.size === 0) {
    throw new Error("The browser returned an empty converted Blob.");
  }

  const outputDimensions = await decodeBlobDimensions(blob);
  const validation = validateImageFormatConverterOutput({
    blobSize: blob.size,
    decodedHeight: outputDimensions.height,
    decodedWidth: outputDimensions.width,
    expectedExtension: format.extension,
    expectedHeight: decoded.height,
    expectedMimeType: format.mimeType,
    expectedWidth: decoded.width,
    fileName: outputFileName,
    outputMimeType: blob.type,
  });

  if (!validation.ok) {
    throw new Error("The converted image failed output validation checks.");
  }

  const downloadUrl = URL.createObjectURL(blob);
  const previewUrl = decoded.previewUrl ?? URL.createObjectURL(blob);
  const copyText = createImageFormatConverterCopyText({
    blobGenerated: validation.hasBlob,
    convertedSize: blob.size,
    dimensions: {
      height: outputDimensions.height,
      width: outputDimensions.width,
    },
    fileName: outputFileName,
    matteColor: format.mimeType === "image/jpeg" ? matteColor : undefined,
    originalFileName: file.name || "selected image",
    originalSize: file.size,
    outputExtension: format.extension,
    outputMimeType: blob.type,
    quality: format.supportsQuality ? quality : undefined,
    targetFormat: format.label,
    toolName,
  });

  return {
    blob,
    copyText,
    downloadUrl,
    fileName: outputFileName,
    originalFileName: file.name || "selected image",
    originalSize: file.size,
    outputExtension: format.extension,
    outputFormat: format,
    outputMimeType: blob.type,
    outputSize: blob.size,
    previewUrl,
    sizeDelta: formatImageFormatConverterSizeDelta({
      convertedSize: blob.size,
      originalSize: file.size,
    }),
    sourceHeight: outputDimensions.height,
    sourceWidth: outputDimensions.width,
    validation,
  };
}

async function detectEncoderSupport(): Promise<EncoderSupport> {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return defaultEncoderSupport;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, 1, 1);

  const supportEntries = await Promise.all(
    imageFormatConverterTargetFormats.map(async (format) => {
      if (format.mimeType === "image/png")
        return [format.mimeType, true] as const;
      try {
        const blob = await canvasToBlob(canvas, format.mimeType, 0.8);
        return [
          format.mimeType,
          blob.type.toLowerCase() === format.mimeType.toLowerCase(),
        ] as const;
      } catch {
        return [format.mimeType, false] as const;
      }
    })
  );

  return Object.fromEntries(supportEntries) as EncoderSupport;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    return {
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function decodeBlobDimensions(blob: Blob) {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(blob);
    const dimensions = {
      height: bitmap.height,
      width: bitmap.width,
    };
    bitmap.close();
    return dimensions;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = await loadImageElement(objectUrl);
    return {
      height: image.naturalHeight,
      width: image.naturalWidth,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("This image could not be decoded by the browser."));
    image.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: ImageFormatConverterTargetMimeType,
  quality: number
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser did not return a converted Blob."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function revokeResultUrls(result: ConvertedImageResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  URL.revokeObjectURL(result.previewUrl);
}
