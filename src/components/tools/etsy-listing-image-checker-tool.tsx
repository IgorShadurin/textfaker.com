/* eslint-disable @next/next/no-img-element */
"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeEtsyListingImageBatch,
  detectEtsyListingImageFileSupport,
  etsyListingImageAcceptValue,
  etsyListingImageToolSlug,
  etsyListingMaxImages,
  getEtsyListingStatusLabel,
  getEtsyListingStatusTone,
  hasAnimatedGifFrames,
  type EtsyListingBatchAnalysis,
  type EtsyListingImageAnalysis,
  type EtsyListingImageIssue,
} from "@/lib/etsy-listing-image-checker";
import { parseTransparencyContainerInfo } from "@/lib/image-transparency-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Images,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToolState = "error" | "idle" | "locked" | "reading" | "ready";

type DecodedListingImage = {
  file: File;
  hasTransparency?: boolean;
  height: number;
  isAnimated?: boolean;
  previewUrl: string;
  width: number;
};

const maxProcessingFileSize = 100 * 1024 * 1024;
const maxPixels = 80_000_000;

export function EtsyListingImageCheckerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [batch, setBatch] = useState<EtsyListingBatchAnalysis | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(etsyListingImageToolSlug);

  const clearPreviews = useCallback(() => {
    for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
    previewUrlsRef.current = [];
    setPreviews({});
  }, []);

  useEffect(() => clearPreviews, [clearPreviews]);

  const resetTool = useCallback(() => {
    clearPreviews();
    setBatch(null);
    setCopied(false);
    setMessage(null);
    setState("idle");
    if (inputRef.current) inputRef.current.value = "";
  }, [clearPreviews]);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      setPaymentNotice(null);
      clearPreviews();
      setBatch(null);
      setCopied(false);
      setMessage(null);

      const files = Array.from(fileList ?? []).slice(0, etsyListingMaxImages);
      if (files.length === 0) {
        setState("idle");
        return;
      }

      setState("reading");

      try {
        const decodedImages: DecodedListingImage[] = [];
        const errors: string[] = [];

        for (const file of files) {
          const support = detectEtsyListingImageFileSupport(file);
          if (support.isEmpty) {
            errors.push(`${file.name}: empty file.`);
            continue;
          }
          if (!support.isSupportedForChecking) {
            errors.push(
              support.isHeic
                ? `${file.name}: HEIC is listed by Etsy, but this browser cannot decode dimensions for this local check.`
                : `${file.name}: choose a JPG, PNG, GIF, SVG, WebP, AVIF, or BMP image that the browser can decode.`
            );
            continue;
          }
          if (file.size > maxProcessingFileSize) {
            errors.push(`${file.name}: choose a file up to 100 MB.`);
            continue;
          }

          const decoded = await decodeListingImage(file);
          if (decoded.width * decoded.height > maxPixels) {
            URL.revokeObjectURL(decoded.previewUrl);
            errors.push(`${file.name}: choose an image up to 80 megapixels.`);
            continue;
          }
          decodedImages.push(decoded);
        }

        if (decodedImages.length === 0) {
          setState("error");
          setMessage(errors[0] ?? "No readable Etsy listing images found.");
          return;
        }

        const nextBatch = analyzeEtsyListingImageBatch(
          decodedImages.map((decoded, index) => ({
            fileName: decoded.file.name,
            fileSize: decoded.file.size,
            fileType: decoded.file.type,
            hasTransparency: decoded.hasTransparency,
            height: decoded.height,
            imageIndex: index + 1,
            isAnimated: decoded.isAnimated,
            width: decoded.width,
          }))
        );

        const accessSnapshot = await fetchToolAccessStatus();
        if (!accessSnapshot) {
          decodedImages.forEach((decoded) =>
            URL.revokeObjectURL(decoded.previewUrl)
          );
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }
        if (accessSnapshot.access === "needs_login") {
          decodedImages.forEach((decoded) =>
            URL.revokeObjectURL(decoded.previewUrl)
          );
          setState("locked");
          setMessage("Etsy listing image report is ready. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }
        if (accessSnapshot.access === "needs_payment") {
          decodedImages.forEach((decoded) =>
            URL.revokeObjectURL(decoded.previewUrl)
          );
          setState("locked");
          setMessage(
            "Etsy listing image report is ready. Upgrade to keep checking files."
          );
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();
        if (!recordedUse) {
          decodedImages.forEach((decoded) =>
            URL.revokeObjectURL(decoded.previewUrl)
          );
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        previewUrlsRef.current = decodedImages.map(
          (decoded) => decoded.previewUrl
        );
        setPreviews(
          Object.fromEntries(
            decodedImages.map((decoded) => [
              decoded.file.name,
              decoded.previewUrl,
            ])
          )
        );
        setBatch(nextBatch);
        setMessage(
          errors.length > 0
            ? `${errors.length} file${
                errors.length === 1 ? "" : "s"
              } skipped. ${errors[0]}`
            : null
        );
        setState("ready");
      } catch (error) {
        clearPreviews();
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image set could not be checked in the browser."
        );
      }
    },
    [
      clearPreviews,
      fetchToolAccessStatus,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const copyResults = async () => {
    if (!batch) return;
    await navigator.clipboard.writeText(batch.copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <ToolUploadDropZone
          accept={etsyListingImageAcceptValue}
          ariaLabel="Choose Etsy listing images"
          inputRef={inputRef}
          multiple
          onFiles={handleFiles}
        >
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Choose listing images
          </h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            JPG, PNG, GIF, SVG, WebP, AVIF, BMP, or HEIC files up to 100 MB
            each.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button type="button" size="lg" disabled={state === "reading"}>
              <FileImage className="mr-2 h-5 w-5" />
              Select images
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={state === "reading"}
              onClick={resetTool}
            >
              <RotateCcw className="mr-2 h-5 w-5" />
              Reset
            </Button>
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Files are checked locally in your browser for this Etsy listing
            preflight.
          </div>
        </ToolUploadDropZone>

        <div className="space-y-4">
          {state === "idle" && (
            <StatusCard
              icon={<Images className="h-6 w-6" />}
              title="No listing images checked yet"
              text="Upload one product photo or a full listing set to see size, crop, transparency, animation, and filename checks."
            />
          )}

          {state === "reading" && (
            <StatusCard
              icon={<Loader2 className="h-6 w-6 animate-spin" />}
              title="Checking listing images"
              text="Reading dimensions, file facts, PNG transparency, and GIF animation markers locally."
            />
          )}

          {(state === "error" || state === "locked") && message && (
            <StatusCard
              icon={
                state === "locked" ? (
                  <Lock className="h-6 w-6" />
                ) : (
                  <AlertTriangle className="h-6 w-6" />
                )
              }
              title={state === "locked" ? "Report locked" : "Check failed"}
              text={message}
            />
          )}

          {state === "ready" && batch && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-emerald-950">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-emerald-700" />
                  <div>
                    <h2 className="text-xl font-semibold">
                      Etsy listing image report ready
                    </h2>
                    <p className="mt-2 text-emerald-900">{batch.summary}</p>
                    <p className="mt-1 text-sm text-emerald-800">
                      {batch.passCount} ready, {batch.warnCount} review,{" "}
                      {batch.failCount} fix needed
                    </p>
                  </div>
                </div>
                <Button type="button" variant="outline" onClick={copyResults}>
                  <Copy className="mr-2 h-4 w-4" />
                  {copied ? "Copied" : "Copy report"}
                </Button>
              </div>
            </div>
          )}

          {message && state === "ready" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {message}
            </div>
          )}
        </div>
      </div>

      {batch && (
        <div className="space-y-4">
          {batch.analyses.map((analysis) => (
            <ListingImageCard
              key={`${analysis.imageIndex}-${analysis.fileName}`}
              analysis={analysis}
              previewUrl={previews[analysis.fileName]}
            />
          ))}
        </div>
      )}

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
    </div>
  );
}

function ListingImageCard({
  analysis,
  previewUrl,
}: {
  analysis: EtsyListingImageAnalysis;
  previewUrl?: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="grid gap-4 md:grid-cols-[140px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-md border bg-muted">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={`${analysis.fileName} preview`}
              className="aspect-square h-full w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center">
              <FileImage className="h-10 w-10 text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-semibold">
                {analysis.imageIndex}. {analysis.fileName}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {analysis.width} x {analysis.height}px, {analysis.aspectRatio},{" "}
                {analysis.fileSizeLabel}, suggested name {analysis.tidyFileName}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-sm font-medium ${getEtsyListingStatusTone(
                analysis.overallStatus
              )}`}
            >
              {getEtsyListingStatusLabel(analysis.overallStatus)}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Fact
              label="4:3 crop keeps"
              value={`${analysis.thumbnail43.keepPercent}%`}
            />
            <Fact
              label="Square crop keeps"
              value={`${analysis.thumbnailSquare.keepPercent}%`}
            />
          </div>

          <div className="grid gap-2">
            {analysis.issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/25 p-3">
      <div className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-mono text-lg">{value}</div>
    </div>
  );
}

function IssueRow({ issue }: { issue: EtsyListingImageIssue }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getEtsyListingStatusTone(
            issue.level
          )}`}
        >
          {getEtsyListingStatusLabel(issue.level)}
        </span>
        <span className="font-medium">{issue.label}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{issue.detail}</p>
    </div>
  );
}

function StatusCard({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-muted-foreground">{icon}</div>
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-2 text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

async function decodeListingImage(file: File): Promise<DecodedListingImage> {
  const previewUrl = URL.createObjectURL(file);
  try {
    const dimensions = await readImageDimensions(previewUrl);
    const bytes =
      file.type === "image/png" ||
      file.type === "image/gif" ||
      /\.(png|gif)$/i.test(file.name)
        ? new Uint8Array(await file.arrayBuffer())
        : null;
    const transparencyInfo =
      bytes && /\.(png)$/i.test(file.name)
        ? parseTransparencyContainerInfo(bytes.buffer, file.type, file.name)
        : null;

    return {
      file,
      hasTransparency: transparencyInfo?.hasAlphaChannel ?? undefined,
      height: dimensions.height,
      isAnimated:
        bytes && /\.(gif)$/i.test(file.name)
          ? hasAnimatedGifFrames(bytes)
          : false,
      previewUrl,
      width: dimensions.width,
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}

function readImageDimensions(
  url: string
): Promise<{ height: number; width: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({
        height: image.naturalHeight,
        width: image.naturalWidth,
      });
    };
    image.onerror = () => reject(new Error("This image could not be decoded."));
    image.src = url;
  });
}
