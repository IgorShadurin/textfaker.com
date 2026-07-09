"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createQrCodeDecodeResult,
  createQrCodeDecoderCopyText,
  detectQrCodeDecoderFileSupport,
  formatQrCodeDecoderFileSize,
  getQrCodeDecoderAcceptValue,
  getSafeQrCodeDecodedUrl,
  type QrCodeDecodeLocation,
  type QrCodeDecodeResult,
} from "@/lib/qr-code-decoder";
import type { QRCode } from "jsqr";
import jsQR from "jsqr";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  ShieldCheck,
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

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type DecodedQrResult = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageHeight: number;
  imageWidth: number;
  previewUrl: string;
  result: QrCodeDecodeResult;
};

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

const acceptValue = getQrCodeDecoderAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 32_000_000;
const toolSlug = "qr-code-decoder-from-image";

export function QrCodeDecoderFromImageTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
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
  } = useToolAccess(toolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [decodedResult, setDecodedResult] = useState<DecodedQrResult | null>(
    null
  );
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const resetResult = useCallback(() => {
    setDecodedResult((current) => {
      if (current?.previewUrl) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return null;
    });
    previewUrlRef.current = null;
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult, setPaymentNotice]);

  const decodeFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("loading");
      setMessage(null);
      setCopied(false);

      if (!detectQrCodeDecoderFileSupport(file)) {
        setState("error");
        setMessage(
          "Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file with a QR code."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        const image = await decodeImageFile(file);

        try {
          if (!image.width || !image.height) {
            throw new Error("This image decoded with no readable pixel size.");
          }

          if (image.width * image.height > maxCanvasPixels) {
            throw new Error(
              "This image is too large for reliable browser QR decoding. Try a crop under 32 megapixels."
            );
          }

          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;

          const context = canvas.getContext("2d", {
            willReadFrequently: true,
          });

          if (!context) {
            throw new Error("Canvas pixel decoding is not available.");
          }

          context.drawImage(image.source, 0, 0, image.width, image.height);
          const imageData = context.getImageData(
            0,
            0,
            image.width,
            image.height
          );
          const decoded = jsQR(imageData.data, image.width, image.height, {
            inversionAttempts: "attemptBoth",
          });

          if (!decoded) {
            setState("error");
            setMessage(
              "No readable QR code was found. Try a sharper image, crop closer to the QR code, or improve contrast."
            );
            return;
          }

          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("QR code decoded. Sign in to view the result.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("QR code decoded. Upgrade to view more tool results.");
            setShowPaymentRequiredModal(true);
            return;
          }

          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }

          const previewUrl = URL.createObjectURL(file);
          previewUrlRef.current = previewUrl;
          setDecodedResult({
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type || "Browser-decoded image",
            imageHeight: image.height,
            imageWidth: image.width,
            previewUrl,
            result: createQrCodeDecodeResult({
              decodedText: decoded.data,
              location: normalizeQrLocation(decoded),
              qrVersion: decoded.version,
            }),
          });
          setState("ready");
        } finally {
          image.close?.();
        }
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded in the browser."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetResult,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void decodeFile(file);
  };

  const copyText = useMemo(() => {
    if (!decodedResult) return "";
    return createQrCodeDecoderCopyText(decodedResult.result, decodedResult);
  }, [decodedResult]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the decoded result manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an image to decode a QR code"
          className="min-h-[360px]"
          disabled={state === "loading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "loading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : decodedResult ? (
              <QrCode className="h-10 w-10" />
            ) : (
              <UploadCloud className="h-10 w-10" />
            )}
          </div>

          {decodedResult ? (
            <div className="mb-5 w-full max-w-sm overflow-hidden rounded-lg border bg-background">
              <img
                src={decodedResult.previewUrl}
                alt={`${decodedResult.fileName} QR code source preview`}
                className="mx-auto max-h-40 w-full object-contain"
              />
            </div>
          ) : null}

          <h2 className="text-2xl font-semibold text-foreground">
            Choose a QR image
          </h2>
          <p className="mt-2 text-muted-foreground">
            JPG, PNG, WebP, GIF, BMP, or AVIF files up to 50 MB.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={state === "loading"}
            >
              <ImageIcon className="mr-2 h-4 w-4" />
              Select image
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Images are decoded locally in the browser. No QR found, unsupported
            files, and image errors do not consume a tool use.
          </p>
          {decodedResult ? (
            <div className="mt-4 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-3 py-1">
                {decodedResult.fileName}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {formatQrCodeDecoderFileSize(decodedResult.fileSize)}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {decodedResult.imageWidth} x {decodedResult.imageHeight}px
              </span>
            </div>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-4">
          {decodedResult ? (
            <ResultPanel
              copied={copied}
              onCopy={copyAll}
              result={decodedResult}
            />
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <FileImage className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Decoded QR data appears here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload a screenshot, photo, or saved QR image to read the
                payload, identify the likely type, and copy the result.
              </p>
            </div>
          )}

          {paymentNotice ? (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              {paymentNotice.text}
            </StatusNote>
          ) : null}
          {message ? (
            <StatusNote
              tone={state === "error" || state === "locked" ? "error" : "info"}
              icon={
                state === "locked" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )
              }
            >
              {message}
            </StatusNote>
          ) : null}
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        loginOpen={showLoginRequiredModal}
      />
    </div>
  );
}

function ResultPanel({
  copied,
  onCopy,
  result,
}: {
  copied: boolean;
  onCopy: () => void;
  result: DecodedQrResult;
}) {
  const safeUrl = getSafeQrCodeDecodedUrl(result.result.decodedText);
  const isCompactResult =
    result.result.decodedText.length <= 180 &&
    !result.result.decodedText.includes("\n");

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">QR code decoded</p>
            </div>
            {isCompactResult ? (
              <p className="mt-3 break-words font-mono text-lg text-foreground">
                {result.result.decodedText}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Decoded data is ready. Copy it or review the full value below.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy decoded QR code result"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Detected type" value={result.result.typeLabel} />
        <Metric label="Characters" value={result.result.characterCount} />
        <Metric label="Bytes" value={result.result.byteCount} />
        <Metric
          label="QR version"
          value={result.result.qrVersion ?? "Not reported"}
        />
        <Metric
          label="Image size"
          value={`${result.imageWidth} x ${result.imageHeight}px`}
        />
        <Metric
          label="File size"
          value={formatQrCodeDecoderFileSize(result.fileSize)}
        />
      </div>

      {!isCompactResult ? (
        <div className="rounded-lg border bg-muted/20 p-3">
          <p className="text-sm font-semibold text-foreground">Decoded data</p>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-background p-3 font-mono text-sm text-foreground">
            {result.result.decodedText}
          </pre>
        </div>
      ) : null}

      {safeUrl ? (
        <a
          href={safeUrl}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="inline-flex items-center rounded-md border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          Open decoded URL
          <ExternalLink className="ml-2 h-4 w-4" />
        </a>
      ) : null}

      <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
        QR codes can contain unsafe links or sensitive credentials. Copy or open
        decoded values only when you trust the source image.
      </div>

      {copied ? (
        <p className="text-sm text-muted-foreground">
          Decoded QR result copied.
        </p>
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words font-mono text-sm text-foreground">
        {value}
      </p>
    </div>
  );
}

function StatusNote({
  children,
  icon,
  tone = "info",
}: {
  children: ReactNode;
  icon: ReactNode;
  tone?: "info" | "error";
}) {
  return (
    <div
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

function normalizeQrLocation(decoded: QRCode): QrCodeDecodeLocation {
  return {
    bottomLeft: decoded.location.bottomLeftCorner,
    bottomRight: decoded.location.bottomRightCorner,
    topLeft: decoded.location.topLeftCorner,
    topRight: decoded.location.topRightCorner,
  };
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        close: () => bitmap.close(),
        height: bitmap.height,
        source: bitmap,
        width: bitmap.width,
      };
    } catch {
      // Fall back to HTMLImageElement for browsers that reject specific formats.
    }
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("This image could not be decoded in the browser."));
      element.src = previewUrl;
    });

    return {
      close: () => URL.revokeObjectURL(previewUrl),
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}
