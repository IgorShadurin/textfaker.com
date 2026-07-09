"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeImageTransparency,
  detectImageTransparencyFileSupport,
  formatTransparencyCount,
  formatTransparencyPercent,
  getImageTransparencyAcceptValue,
  getImageTransparencyRepairRecommendations,
  imageTransparencySupportedFileTypes,
  parseTransparencyContainerInfo,
  type ImageTransparencyAnalysis,
  type ImageTransparencyContainerInfo,
} from "@/lib/image-transparency-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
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

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

type TransparencyResult = {
  analysis: ImageTransparencyAnalysis;
  containerInfo: ImageTransparencyContainerInfo;
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  previewUrl: string;
  width: number;
};

const acceptValue = getImageTransparencyAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxExactPixels = 24_000_000;
const toolSlug = "image-transparency-checker";

export function ImageTransparencyCheckerTool() {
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
  const [result, setResult] = useState<TransparencyResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const resetResult = useCallback(() => {
    setResult((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    previewUrlRef.current = null;
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const checkFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      if (!detectImageTransparencyFileSupport(file)) {
        setState("error");
        setMessage("Choose a PNG, WebP, AVIF, GIF, JPG, JPEG, or BMP image.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const decoded = await decodeImageFile(file);
        const imageWidth = decoded.width;
        const imageHeight = decoded.height;
        const totalPixels = imageWidth * imageHeight;

        if (totalPixels > maxExactPixels) {
          decoded.close?.();
          setState("error");
          setMessage(
            "This image is too large for an exact browser-local transparency count. Choose an image up to 24 megapixels."
          );
          return;
        }

        const pixelData = readExactImagePixels(decoded);
        decoded.close?.();
        const analysis = analyzeImageTransparency(pixelData, totalPixels);
        const containerInfo = parseTransparencyContainerInfo(
          buffer,
          file.type,
          file.name
        );

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Transparency was checked. Sign in to view the result.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Transparency was checked. Upgrade to view more results.");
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
        setResult({
          analysis,
          containerInfo,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "Unknown image type",
          height: imageHeight,
          previewUrl,
          width: imageWidth,
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for transparency analysis."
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
    if (file) void checkFile(file);
  };

  const copyText = useMemo(() => {
    if (!result) return "";

    return buildCopyText(result);
  }, [result]);

  const copyAllResults = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image for transparency checking"
              className="min-h-72 rounded-lg p-5"
              onFiles={handleFiles}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="rounded-full bg-primary/10 p-3 text-primary">
                  {state === "reading" ? (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  ) : (
                    <UploadCloud className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    Drop an image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, WebP, AVIF, GIF, JPG, JPEG, or BMP up to 50 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    Choose image
                  </Button>
                  {state !== "idle" ? (
                    <Button type="button" variant="outline" onClick={resetTool}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>
              </div>
            </ToolUploadDropZone>

            <SupportedFileTypes />

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {message && state !== "ready" ? (
              <StatusNote
                tone={
                  state === "error" || state === "locked" ? "error" : "info"
                }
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

          <div className="rounded-lg border bg-background p-4">
            {state === "idle" ? <EmptyState /> : null}
            {state === "reading" ? <ReadingState /> : null}
            {state === "error" ? (
              <ResultShell
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not check this image"
                text={message || "Try another supported image file."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this result."}
              />
            ) : null}
            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                copyText={copyText}
                result={result}
                onCopyAll={copyAllResults}
              />
            ) : null}
          </div>
        </div>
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
  copyText,
  onCopyAll,
  result,
}: {
  copied: boolean;
  copyText: string;
  onCopyAll: () => void;
  result: TransparencyResult;
}) {
  const transparentPixels =
    result.analysis.fullyTransparentPixels +
    result.analysis.semiTransparentPixels;
  const repairRecommendations = getImageTransparencyRepairRecommendations(
    result.analysis
  );
  const keyStats = [
    {
      label: "Image size",
      value: `${result.width} x ${result.height} px`,
    },
    {
      label: "Total pixels",
      value: formatTransparencyCount(result.analysis.totalPixels),
    },
    {
      label: "Transparent pixels",
      value: `${formatTransparencyCount(
        transparentPixels
      )} (${formatTransparencyPercent(result.analysis.transparentPercent)})`,
    },
    {
      label: "Semi-transparent",
      value: `${formatTransparencyCount(
        result.analysis.semiTransparentPixels
      )} (${formatTransparencyPercent(
        result.analysis.semiTransparentPercent
      )})`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Transparency result ready
            </div>
            <p className="mt-2 text-sm">
              {result.analysis.transparencySummary}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full transparency result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      {repairRecommendations.length > 0 ? (
        <ToolRepairRecommendations
          recommendations={repairRecommendations}
          title="Need to change transparency?"
        />
      ) : null}

      <div className="overflow-hidden rounded-lg border">
        <div className="checkerboard flex min-h-64 items-center justify-center p-4">
          <img
            src={result.previewUrl}
            alt={`Preview of ${result.fileName} over a checkerboard transparency grid`}
            className="max-h-[360px] max-w-full object-contain shadow-sm"
            data-upload-no-click
          />
        </div>
        <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
          Checkerboard preview uses the original image over a background grid.
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {keyStats.map((stat) => (
          <Metric key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Detailed transparency counts</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="File" value={result.fileName} />
          <DetailRow label="File type" value={result.fileType} />
          <DetailRow label="File size" value={formatBytes(result.fileSize)} />
          <DetailRow
            label="Alpha channel"
            value={formatAlphaChannel(result.containerInfo)}
          />
          <DetailRow
            label="Fully transparent"
            value={`${formatTransparencyCount(
              result.analysis.fullyTransparentPixels
            )} (${formatTransparencyPercent(
              (result.analysis.fullyTransparentPixels /
                result.analysis.totalPixels) *
                100
            )})`}
          />
          <DetailRow
            label="Semi-transparent"
            value={`${formatTransparencyCount(
              result.analysis.semiTransparentPixels
            )} (${formatTransparencyPercent(
              result.analysis.semiTransparentPercent
            )})`}
          />
          <DetailRow
            label="Opaque"
            value={`${formatTransparencyCount(
              result.analysis.opaquePixels
            )} (${formatTransparencyPercent(result.analysis.opaquePercent)})`}
          />
        </dl>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Container evidence</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          {result.containerInfo.evidence.map((item) => (
            <DetailRow
              key={`${item.label}-${item.value}`}
              label={item.label}
              value={item.value}
            />
          ))}
        </dl>
        {result.containerInfo.notes.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {result.containerInfo.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        The checker decodes local image pixels in the browser. PNG and WebP get
        extra container evidence when the header is readable.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {imageTransparencySupportedFileTypes.map((fileType) => (
          <div key={fileType.extension} className="rounded-md border p-3">
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {fileType.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<ImageIcon className="h-5 w-5" />}
      title="Transparency result appears here"
      text="Upload an image to count fully transparent, semi-transparent, and opaque pixels locally in your browser."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Checking transparency"
      text="Decoding the image, reading RGBA pixels, and counting transparent alpha values."
    />
  );
}

function ResultShell({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        {icon}
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[170px_minmax(0,1fr)]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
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
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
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

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      close: () => bitmap.close(),
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be decoded in the browser."));
    };
    element.src = url;
  });

  return {
    height: image.naturalHeight,
    source: image,
    width: image.naturalWidth,
  };
}

function readExactImagePixels(image: DecodedImage) {
  if (!image.width || !image.height) {
    throw new Error("This image decoded with no readable pixel size.");
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Canvas pixel analysis is not available in this browser.");
  }

  canvas.width = image.width;
  canvas.height = image.height;
  ctx.clearRect(0, 0, image.width, image.height);
  ctx.drawImage(image.source, 0, 0);

  return ctx.getImageData(0, 0, image.width, image.height).data;
}

function buildCopyText(result: TransparencyResult) {
  const fullyTransparentPercent =
    (result.analysis.fullyTransparentPixels / result.analysis.totalPixels) *
    100;
  const transparentPixels =
    result.analysis.fullyTransparentPixels +
    result.analysis.semiTransparentPixels;

  return [
    `File: ${result.fileName}`,
    `File type: ${result.fileType}`,
    `File size: ${formatBytes(result.fileSize)}`,
    `Image size: ${result.width} x ${result.height} px`,
    `Total pixels: ${formatTransparencyCount(result.analysis.totalPixels)}`,
    `Alpha channel: ${formatAlphaChannel(result.containerInfo)}`,
    `Summary: ${result.analysis.transparencySummary}`,
    `Transparent pixels: ${formatTransparencyCount(
      transparentPixels
    )} (${formatTransparencyPercent(result.analysis.transparentPercent)})`,
    `Fully transparent pixels: ${formatTransparencyCount(
      result.analysis.fullyTransparentPixels
    )} (${formatTransparencyPercent(fullyTransparentPercent)})`,
    `Semi-transparent pixels: ${formatTransparencyCount(
      result.analysis.semiTransparentPixels
    )} (${formatTransparencyPercent(result.analysis.semiTransparentPercent)})`,
    `Opaque pixels: ${formatTransparencyCount(
      result.analysis.opaquePixels
    )} (${formatTransparencyPercent(result.analysis.opaquePercent)})`,
    `Container evidence: ${result.containerInfo.evidence
      .map((item) => `${item.label}: ${item.value}`)
      .join("; ")}`,
  ].join("\n");
}

function formatAlphaChannel(info: ImageTransparencyContainerInfo) {
  if (info.hasAlphaChannel === true) return "Alpha support detected.";
  if (info.hasAlphaChannel === false) return "No alpha support detected.";
  return "Alpha support not classified from the container.";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
