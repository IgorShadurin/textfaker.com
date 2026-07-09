"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildImageDimensionsCopyText,
  createImageDimensionsFacts,
  detectImageDimensionsFileSupport,
  getImageDimensionsAcceptValue,
  getImageDimensionsRepairRecommendations,
  imageDimensionsSupportedFileTypes,
  type ImageDimensionsFacts,
} from "@/lib/image-dimensions-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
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

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";

type DecodedDimensions = {
  close?: () => void;
  height: number;
  width: number;
};

type DimensionsResult = {
  facts: ImageDimensionsFacts;
  previewUrl: string;
};

const acceptValue = getImageDimensionsAcceptValue();
const maxFileSize = 75 * 1024 * 1024;
const toolSlug = "image-dimensions-checker";

export function ImageDimensionsCheckerTool() {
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
  const [result, setResult] = useState<DimensionsResult | null>(null);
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

      const support = detectImageDimensionsFileSupport(file);
      if (!support.isSupported) {
        setState("error");
        setMessage(
          support.isEmpty
            ? "Choose a non-empty image file."
            : "Choose a PNG, JPG, JPEG, WebP, GIF, AVIF, BMP, or SVG image."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 75 MB.");
        return;
      }

      try {
        const decoded = await decodeImageDimensions(file);
        decoded.close?.();
        const facts = createImageDimensionsFacts({
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          height: decoded.height,
          width: decoded.width,
        });

        if (!facts) {
          setState("error");
          setMessage("This image decoded without readable pixel dimensions.");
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
          setMessage("Image dimensions were checked. Sign in to view the result.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Image dimensions were checked. Upgrade to view more results.");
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
        setResult({ facts, previewUrl });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for dimension checking."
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

  const copyText = useMemo(
    () => buildImageDimensionsCopyText(result?.facts ?? null),
    [result]
  );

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
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image for dimension checking"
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
                    Drop one image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, JPG, WebP, GIF, AVIF, BMP, or SVG up to 75 MB.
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
  onCopyAll: () => void;
  result: DimensionsResult;
}) {
  const facts = result.facts;
  const repairRecommendations = getImageDimensionsRepairRecommendations(facts);

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Image dimensions
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {facts.dimensions}
            </p>
            <p className="mt-1 text-sm">
              {facts.aspectRatio} ratio, {facts.megapixels},{" "}
              {facts.orientation.toLowerCase()} image.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full image dimensions result"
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
          title="Need to change these dimensions?"
        />
      ) : null}

      <div className="overflow-hidden rounded-lg border">
        <div className="flex min-h-64 items-center justify-center bg-muted/25 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview from a user-selected file */}
          <img
            src={result.previewUrl}
            alt={`Preview of ${facts.fileName}`}
            className="max-h-[360px] max-w-full object-contain shadow-sm"
            data-upload-no-click
          />
        </div>
        <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
          Preview uses the selected local image; the file is not converted.
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Metric label="Aspect ratio" value={facts.aspectRatio} />
        <Metric label="Megapixels" value={facts.megapixels} />
        <Metric label="Orientation" value={facts.orientation} />
        <Metric label="File size" value={facts.fileSize} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Detailed image facts</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="File" value={facts.fileName} />
          <DetailRow label="Width" value={`${facts.width.toLocaleString("en-US")} px`} />
          <DetailRow label="Height" value={`${facts.height.toLocaleString("en-US")} px`} />
          <DetailRow label="Dimensions" value={facts.dimensions} />
          <DetailRow label="Aspect ratio" value={facts.aspectRatio} />
          <DetailRow label="Decimal ratio" value={facts.decimalRatio} />
          <DetailRow label="Megapixels" value={facts.megapixels} />
          <DetailRow label="Orientation" value={facts.orientation} />
          <DetailRow label="Total pixels" value={facts.totalPixels} />
          <DetailRow label="MIME type" value={facts.mimeType} />
          <DetailRow label="Extension" value={facts.extension} />
          <DetailRow label="File size" value={facts.fileSize} />
        </dl>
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
        The checker reads one browser-decodable still image and reports decoded
        display dimensions plus file facts. Animated formats are checked by
        their decoded image dimensions only.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {imageDimensionsSupportedFileTypes.map((fileType) => (
          <div key={fileType.extension} className="rounded-md border p-3">
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {fileType.label}: {fileType.notes}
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
      icon={<Info className="h-5 w-5" />}
      title="No image selected"
      text="Choose one image to see pixel dimensions, aspect ratio, megapixels, orientation, MIME type, extension, and file size."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Reading image dimensions"
      text="The selected image is being decoded locally in this browser."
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
    <div className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="rounded-full bg-background p-3 text-muted-foreground">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {text}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-semibold">{value}</dd>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[150px_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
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
      className={
        tone === "error"
          ? "flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          : "flex gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImageDimensions(file: File): Promise<DecodedDimensions> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        close: () => bitmap.close(),
        height: bitmap.height,
        width: bitmap.width,
      };
    } catch {
      // Fall back to HTMLImageElement for formats the browser can display but
      // createImageBitmap may reject, such as some SVG files.
    }
  }

  return decodeImageElementDimensions(file);
}

function decodeImageElementDimensions(file: File) {
  return new Promise<DecodedDimensions>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();

    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      URL.revokeObjectURL(url);

      if (width > 0 && height > 0) {
        resolve({ height, width });
        return;
      }

      reject(new Error("This image loaded without readable dimensions."));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This image could not be decoded by the browser. Try a supported still image file."
        )
      );
    };

    image.src = url;
  });
}
