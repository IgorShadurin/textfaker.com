"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  alphaChannelSupportedFileTypes,
  detectAlphaChannelFileSupport,
  extractAlphaChannelWithContainerInfo,
  formatAlphaChannelCount,
  formatAlphaChannelPercent,
  getAlphaChannelAcceptValue,
  type AlphaChannelExtraction,
} from "@/lib/alpha-channel-extractor";
import type { ImageTransparencyContainerInfo } from "@/lib/image-transparency-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Info,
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

type ToolState = "idle" | "reading" | "ready" | "info" | "error" | "locked";

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

type AlphaChannelResult = {
  downloadName: string;
  extraction: AlphaChannelExtraction;
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  maskUrl: string | null;
  originalPreviewUrl: string;
  width: number;
};

const acceptValue = getAlphaChannelAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxExactPixels = 24_000_000;
const toolSlug = "alpha-channel-extractor";

export function AlphaChannelExtractorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);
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
  const [result, setResult] = useState<AlphaChannelResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const revokeObjectUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
    objectUrlsRef.current = [];
  }, []);

  useEffect(() => revokeObjectUrls, [revokeObjectUrls]);

  const resetResult = useCallback(() => {
    revokeObjectUrls();
    setResult(null);
    setCopied(false);
  }, [revokeObjectUrls]);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const extractFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      if (!detectAlphaChannelFileSupport(file)) {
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
            "This image is too large for an exact browser-local alpha extraction. Choose an image up to 24 megapixels."
          );
          return;
        }

        const pixelData = readExactImagePixels(decoded);
        decoded.close?.();
        const extraction = extractAlphaChannelWithContainerInfo({
          buffer,
          fileName: file.name,
          fileType: file.type,
          pixels: pixelData,
          totalPixels,
        });
        const hasUsefulAlpha = extraction.mask.hasUsefulAlpha;
        let maskUrl: string | null = null;

        if (hasUsefulAlpha) {
          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("Alpha mask extracted. Sign in to view the result.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("Alpha mask extracted. Upgrade to view more results.");
            setShowPaymentRequiredModal(true);
            return;
          }

          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }

          maskUrl = await createMaskObjectUrl(
            extraction.mask.data,
            imageWidth,
            imageHeight
          );
        }

        const originalPreviewUrl = URL.createObjectURL(file);
        objectUrlsRef.current = [
          originalPreviewUrl,
          ...(maskUrl ? [maskUrl] : []),
        ];
        setResult({
          downloadName: createDownloadName(file.name),
          extraction,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "Unknown image type",
          height: imageHeight,
          maskUrl,
          originalPreviewUrl,
          width: imageWidth,
        });
        setState(hasUsefulAlpha ? "ready" : "info");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for alpha extraction."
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
    if (file) void extractFile(file);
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
              ariaLabel="Select an image for alpha channel extraction"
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

            {message && state !== "ready" && state !== "info" ? (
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
                title="Could not extract this alpha channel"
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
            {(state === "ready" || state === "info") && result ? (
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
  onCopyAll,
  result,
}: {
  copied: boolean;
  copyText: string;
  onCopyAll: () => void;
  result: AlphaChannelResult;
}) {
  const hasUsefulAlpha = result.extraction.mask.hasUsefulAlpha;
  const fullyTransparentPercent =
    (result.extraction.analysis.fullyTransparentPixels /
      result.extraction.analysis.totalPixels) *
    100;
  const transparentPixels =
    result.extraction.analysis.fullyTransparentPixels +
    result.extraction.analysis.semiTransparentPixels;
  const keyStats = [
    {
      label: "Image size",
      value: `${result.width} x ${result.height} px`,
    },
    {
      label: "Total pixels",
      value: formatAlphaChannelCount(result.extraction.analysis.totalPixels),
    },
    {
      label: "Alpha pixels",
      value: `${formatAlphaChannelCount(
        transparentPixels
      )} (${formatAlphaChannelPercent(
        result.extraction.analysis.transparentPercent
      )})`,
    },
    {
      label: "Semi-transparent",
      value: `${formatAlphaChannelCount(
        result.extraction.analysis.semiTransparentPixels
      )} (${formatAlphaChannelPercent(
        result.extraction.analysis.semiTransparentPercent
      )})`,
    },
  ];

  return (
    <div className="space-y-5">
      <div
        className={
          hasUsefulAlpha
            ? "rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950"
            : "rounded-lg border bg-muted/25 p-4 text-foreground"
        }
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              {hasUsefulAlpha ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Info className="h-5 w-5" />
              )}
              {hasUsefulAlpha
                ? "Alpha mask ready"
                : "No useful alpha mask found"}
            </div>
            <p className="mt-2 text-sm">
              {hasUsefulAlpha
                ? "The extracted alpha channel is ready as a grayscale PNG mask."
                : "Every decoded pixel is fully opaque, so this informational result did not consume a free tool use."}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full alpha channel result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
        {hasUsefulAlpha && result.maskUrl ? (
          <Button asChild className="mt-4">
            <a href={result.maskUrl} download={result.downloadName}>
              <Download className="mr-2 h-4 w-4" />
              Download alpha mask PNG
            </a>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PreviewPanel
          caption="Original image preview"
          imageAlt={`Preview of ${result.fileName} over a checkerboard transparency grid`}
          imageUrl={result.originalPreviewUrl}
          useCheckerboard
        />
        {result.maskUrl ? (
          <PreviewPanel
            caption="Extracted grayscale alpha mask"
            imageAlt={`Extracted alpha mask for ${result.fileName}`}
            imageUrl={result.maskUrl}
          />
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-5 text-center">
            <Info className="h-5 w-5 text-muted-foreground" />
            <p className="mt-2 font-medium">Mask export not useful</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The mask would be entirely white because all decoded pixels are
              opaque.
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {keyStats.map((stat) => (
          <Metric key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Alpha channel details</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="File" value={result.fileName} />
          <DetailRow label="File type" value={result.fileType} />
          <DetailRow label="File size" value={formatBytes(result.fileSize)} />
          <DetailRow
            label="Alpha channel"
            value={formatAlphaChannel(result.extraction.containerInfo)}
          />
          <DetailRow
            label="Fully transparent"
            value={`${formatAlphaChannelCount(
              result.extraction.analysis.fullyTransparentPixels
            )} (${formatAlphaChannelPercent(fullyTransparentPercent)})`}
          />
          <DetailRow
            label="Semi-transparent"
            value={`${formatAlphaChannelCount(
              result.extraction.analysis.semiTransparentPixels
            )} (${formatAlphaChannelPercent(
              result.extraction.analysis.semiTransparentPercent
            )})`}
          />
          <DetailRow
            label="Opaque"
            value={`${formatAlphaChannelCount(
              result.extraction.analysis.opaquePixels
            )} (${formatAlphaChannelPercent(
              result.extraction.analysis.opaquePercent
            )})`}
          />
          <DetailRow
            label="Mask PNG"
            value={result.maskUrl ? result.downloadName : "Not generated."}
          />
        </dl>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Container evidence</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          {result.extraction.containerInfo.evidence.map((item) => (
            <DetailRow
              key={`${item.label}-${item.value}`}
              label={item.label}
              value={item.value}
            />
          ))}
        </dl>
        {result.extraction.containerInfo.notes.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {result.extraction.containerInfo.notes.map((note) => (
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
        The extractor decodes local image pixels in the browser and converts the
        alpha byte into a visible grayscale mask.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {alphaChannelSupportedFileTypes.map((fileType) => (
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

function PreviewPanel({
  caption,
  imageAlt,
  imageUrl,
  useCheckerboard = false,
}: {
  caption: string;
  imageAlt: string;
  imageUrl: string;
  useCheckerboard?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div
        className={`flex min-h-64 items-center justify-center p-4 ${
          useCheckerboard ? "checkerboard" : "bg-muted/20"
        }`}
      >
        <img
          src={imageUrl}
          alt={imageAlt}
          className="max-h-[320px] max-w-full object-contain shadow-sm"
          data-upload-no-click
        />
      </div>
      <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
        {caption}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<ImageIcon className="h-5 w-5" />}
      title="Alpha mask appears here"
      text="Upload an image to extract its alpha channel into a grayscale mask and count transparent, semi-transparent, and opaque pixels."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Extracting alpha channel"
      text="Decoding the image, reading RGBA pixels, and building a grayscale alpha mask locally."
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

async function createMaskObjectUrl(
  maskData: Uint8ClampedArray,
  width: number,
  height: number
) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas export is not available in this browser.");
  }

  canvas.width = width;
  canvas.height = height;
  const imageData = ctx.createImageData(width, height);
  imageData.data.set(maskData);
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (nextBlob) {
        resolve(nextBlob);
      } else {
        reject(new Error("Alpha mask PNG export failed."));
      }
    }, "image/png");
  });

  return URL.createObjectURL(blob);
}

function buildCopyText(result: AlphaChannelResult) {
  const fullyTransparentPercent =
    (result.extraction.analysis.fullyTransparentPixels /
      result.extraction.analysis.totalPixels) *
    100;
  const transparentPixels =
    result.extraction.analysis.fullyTransparentPixels +
    result.extraction.analysis.semiTransparentPixels;

  return [
    `File: ${result.fileName}`,
    `File type: ${result.fileType}`,
    `File size: ${formatBytes(result.fileSize)}`,
    `Image size: ${result.width} x ${result.height} px`,
    `Total pixels: ${formatAlphaChannelCount(
      result.extraction.analysis.totalPixels
    )}`,
    `Alpha channel: ${formatAlphaChannel(result.extraction.containerInfo)}`,
    `Useful alpha mask: ${
      result.extraction.mask.hasUsefulAlpha ? "Yes" : "No"
    }`,
    `Summary: ${result.extraction.analysis.transparencySummary}`,
    `Alpha pixels: ${formatAlphaChannelCount(
      transparentPixels
    )} (${formatAlphaChannelPercent(
      result.extraction.analysis.transparentPercent
    )})`,
    `Fully transparent pixels: ${formatAlphaChannelCount(
      result.extraction.analysis.fullyTransparentPixels
    )} (${formatAlphaChannelPercent(fullyTransparentPercent)})`,
    `Semi-transparent pixels: ${formatAlphaChannelCount(
      result.extraction.analysis.semiTransparentPixels
    )} (${formatAlphaChannelPercent(
      result.extraction.analysis.semiTransparentPercent
    )})`,
    `Opaque pixels: ${formatAlphaChannelCount(
      result.extraction.analysis.opaquePixels
    )} (${formatAlphaChannelPercent(
      result.extraction.analysis.opaquePercent
    )})`,
    `Mask PNG: ${result.maskUrl ? result.downloadName : "Not generated"}`,
    `Container evidence: ${result.extraction.containerInfo.evidence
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

function createDownloadName(fileName: string) {
  const baseName = fileName.replace(/\.[^.]+$/, "") || "image";
  return `${baseName}-alpha-mask.png`;
}
