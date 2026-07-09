"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeOpenGraphImage,
  detectOpenGraphImageFileSupport,
  formatOpenGraphImageAspectRatio,
  formatOpenGraphImageFileSize,
  getOpenGraphImageAcceptValue,
  getOpenGraphImageFileSizeStatusLabel,
  getOpenGraphImageFileSizeTone,
  getOpenGraphImageFormatLabel,
  getOpenGraphImageFormatTone,
  getOpenGraphImageMetaSnippet,
  getOpenGraphImageRecommendation,
  getOpenGraphImageRepairRecommendations,
  getOpenGraphImageStatusLabel,
  getOpenGraphImageStatusTone,
  openGraphImageSupportedFileTypes,
  openGraphImageTargets,
  openGraphImageToolSlug,
  type OpenGraphImageAnalysis,
  type OpenGraphImageFit,
} from "@/lib/open-graph-image";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  FileImage,
  FileSearch,
  Image as ImageIcon,
  Loader2,
  Lock,
  Ruler,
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

const acceptValue = getOpenGraphImageAcceptValue();
const maxLocalFileSize = 50 * 1024 * 1024;

export function OpenGraphImageCheckerTool() {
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
  } = useToolAccess(openGraphImageToolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [analysis, setAnalysis] = useState<OpenGraphImageAnalysis | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const setPreview = useCallback((url: string | null) => {
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      previewUrlRef.current = url;
      return url;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setAnalysis(null);
    setMessage(null);
    setCopied(false);
    setCopiedSnippet(false);
    setPreview(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [setPreview]);

  const readFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      setCopied(false);
      setCopiedSnippet(false);
      setAnalysis(null);
      setMessage(null);

      if (!detectOpenGraphImageFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage(
          "Choose a JPG, JPEG, PNG, WebP, GIF, AVIF, or BMP image file."
        );
        return;
      }

      if (file.size > maxLocalFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setState("reading");
      setPreview(URL.createObjectURL(file));

      try {
        const dimensions = await readImageDimensions(file);
        const nextAnalysis = analyzeOpenGraphImage({
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "unknown",
          height: dimensions.height,
          width: dimensions.width,
        });
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage(
            "Open Graph image result is ready. Sign in to view the full report."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Open Graph image result is ready. Upgrade to view more reports."
          );
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setAnalysis(nextAnalysis);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be checked in the browser."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setPreview,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void readFile(file);
  };

  const resultStats = useMemo(() => {
    if (!analysis) return [];

    return [
      {
        label: "Image",
        value: `${analysis.input.width} x ${analysis.input.height} px`,
      },
      {
        label: "Aspect",
        value: `${formatOpenGraphImageAspectRatio(
          analysis.input.width,
          analysis.input.height
        )} (${formatNumber(analysis.aspectRatio)}:1)`,
      },
      {
        label: "File size",
        value: formatOpenGraphImageFileSize(analysis.input.fileSize),
      },
      {
        label: "Best fit",
        value: analysis.bestFit.target.label,
      },
    ];
  }, [analysis]);

  const copySummary = async () => {
    if (!analysis) return;

    await navigator.clipboard.writeText(
      [
        "Tool: Open Graph Image Checker",
        `File: ${analysis.input.fileName}`,
        `Image size: ${analysis.input.width} x ${analysis.input.height} px`,
        `Aspect ratio: ${formatOpenGraphImageAspectRatio(
          analysis.input.width,
          analysis.input.height
        )}`,
        `File size: ${formatOpenGraphImageFileSize(analysis.input.fileSize)}`,
        `Format: ${analysis.formatType.label} - ${getOpenGraphImageFormatLabel(
          analysis.formatStatus
        )}`,
        `Best fit: ${analysis.bestFit.target.label}`,
        `Status: ${getOpenGraphImageStatusLabel(analysis.bestFit.status)}`,
        `Recommendation: ${getOpenGraphImageRecommendation(analysis)}`,
        "",
        "Meta tags:",
        getOpenGraphImageMetaSnippet(analysis),
      ].join("\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const copySnippet = async () => {
    if (!analysis) return;

    await navigator.clipboard.writeText(getOpenGraphImageMetaSnippet(analysis));
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1800);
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

      <OpenGraphTargets />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select an image for Open Graph checking"
          className="min-h-96"
          onFiles={handleFiles}
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Selected Open Graph image preview"
              className="max-h-64 w-full max-w-md rounded-md border bg-background object-contain"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              {state === "reading" ? (
                <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
              ) : (
                <UploadCloud className="h-9 w-9 text-muted-foreground" />
              )}
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">
              Choose an Open Graph image
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, PNG, WebP, GIF, AVIF, and BMP images up to 50 MB.
            </p>
          </div>

          <div className="mt-5 grid w-full max-w-md gap-2 sm:grid-cols-2">
            {openGraphImageSupportedFileTypes.slice(0, 6).map((fileType) => (
              <div
                key={fileType.extension}
                title={fileType.notes}
                className="rounded-md border bg-background px-3 py-2 text-left"
              >
                <div className="font-mono text-sm font-semibold">
                  {fileType.extension}
                </div>
                <div className="text-xs text-muted-foreground">
                  {fileType.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select image
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                Reset
              </Button>
            ) : null}
          </div>

          <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Images are checked locally in your browser and are not uploaded.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Ruler className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Open Graph result</h2>
              <p className="text-sm text-muted-foreground">
                Dimensions, file size, format risk, and meta tag guidance.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<ImageIcon className="h-5 w-5" />}
                title="Check an og:image asset"
                text="Select an image to compare it with Open Graph and common link-preview targets."
              />
            ) : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading image dimensions"
                text="Decoding the selected image locally and checking it against Open Graph preview rules."
              />
            ) : null}

            {state === "ready" && analysis ? (
              <ResultView
                analysis={analysis}
                copied={copied}
                copiedSnippet={copiedSnippet}
                resultStats={resultStats}
                onCopySnippet={copySnippet}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not check this image"
                text={message || "Try another supported image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this result."}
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

function OpenGraphTargets() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <FileImage className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Open Graph sizes checked</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        The main target is a 1200 x 630 px image, with related checks for
        Facebook, LinkedIn, X large cards, and chat unfurls that read Open Graph
        metadata.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {openGraphImageTargets.map((target) => (
          <div
            key={target.id}
            title={target.note}
            className="rounded-md border p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">{target.label}</div>
              <div className="rounded-md bg-muted px-2 py-1 font-mono text-xs">
                {formatOpenGraphImageAspectRatio(target.width, target.height)}
              </div>
            </div>
            <div className="mt-2 font-mono text-sm">
              {target.width} x {target.height} px
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Minimum: {target.minimumWidth} x {target.minimumHeight} px.
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ResultView({
  analysis,
  copied,
  copiedSnippet,
  onCopySnippet,
  onCopySummary,
  resultStats,
}: {
  analysis: OpenGraphImageAnalysis;
  copied: boolean;
  copiedSnippet: boolean;
  onCopySnippet: () => void;
  onCopySummary: () => void;
  resultStats: { label: string; value: string }[];
}) {
  const snippet = getOpenGraphImageMetaSnippet(analysis);
  const repairRecommendations =
    getOpenGraphImageRepairRecommendations(analysis);

  return (
    <div className="space-y-5">
      <BestFit fit={analysis.bestFit} />

      {repairRecommendations.length > 0 ? (
        <ToolRepairRecommendations
          recommendations={repairRecommendations}
          title="Need to fix this Open Graph image?"
        />
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        {resultStats.map((stat) => (
          <div key={stat.label} className="rounded-md border bg-muted/20 p-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">
              {stat.label}
            </div>
            <div className="mt-1 break-words text-sm font-medium">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <CompatibilityCard
          label="Format"
          tone={getOpenGraphImageFormatTone(analysis.formatStatus)}
          title={getOpenGraphImageFormatLabel(analysis.formatStatus)}
          text={analysis.formatType.notes}
        />
        <CompatibilityCard
          label="File size"
          tone={getOpenGraphImageFileSizeTone(analysis.fileSizeStatus)}
          title={getOpenGraphImageFileSizeStatusLabel(analysis.fileSizeStatus)}
          text="Aim for less than 300 KB when possible; keep important previews under the platform's practical fetch limit."
        />
      </div>

      <div className="overflow-hidden rounded-lg border">
        <div className="grid grid-cols-[1fr_auto_auto] gap-2 bg-muted/40 px-3 py-2 text-xs font-medium uppercase text-muted-foreground">
          <div>Preview target</div>
          <div>Size</div>
          <div>Status</div>
        </div>
        <div className="divide-y">
          {analysis.fits.map((fit) => (
            <FitRow key={fit.target.id} fit={fit} />
          ))}
        </div>
      </div>

      <div className="rounded-md border bg-muted/20 p-3 text-sm">
        <div className="font-medium">Recommendation</div>
        <p className="mt-1 leading-6 text-muted-foreground">
          {getOpenGraphImageRecommendation(analysis)}
        </p>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 font-medium">
            <Code2 className="h-4 w-4" />
            Meta tag snippet
          </div>
          <Button type="button" variant="outline" onClick={onCopySnippet}>
            <ClipboardCopy className="h-4 w-4" />
            {copiedSnippet ? "Copied" : "Copy tags"}
          </Button>
        </div>
        <pre className="overflow-x-auto rounded-md border bg-background p-3 text-xs leading-5 text-muted-foreground">
          <code>{snippet}</code>
        </pre>
      </div>

      <Button type="button" variant="outline" onClick={onCopySummary}>
        <ClipboardCopy className="h-4 w-4" />
        {copied ? "Copied" : "Copy full report"}
      </Button>
    </div>
  );
}

function BestFit({ fit }: { fit: OpenGraphImageFit }) {
  const tone = getOpenGraphImageStatusTone(fit.status);

  return (
    <div
      className={`rounded-lg border p-4 ${
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
          : tone === "warning"
          ? "border-amber-200 bg-amber-50 text-amber-950"
          : "border-red-200 bg-red-50 text-red-950"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium uppercase tracking-normal">
            Best Open Graph fit
          </div>
          <h3 className="mt-1 text-xl font-semibold">{fit.target.label}</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border bg-background/80 px-2 py-1 text-sm font-medium">
          {tone === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertTriangle
              className={`h-4 w-4 ${
                tone === "warning" ? "text-amber-600" : "text-red-600"
              }`}
            />
          )}
          {getOpenGraphImageStatusLabel(fit.status)}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6">
        Target: {fit.target.width} x {fit.target.height} px (
        {formatOpenGraphImageAspectRatio(fit.target.width, fit.target.height)}
        ). Aspect difference: {formatNumber(fit.aspectDeltaPercent)}%.
      </p>
    </div>
  );
}

function CompatibilityCard({
  label,
  text,
  title,
  tone,
}: {
  label: string;
  text: string;
  title: string;
  tone: "success" | "warning" | "danger";
}) {
  return (
    <div
      className={`rounded-md border p-3 ${
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
          : tone === "warning"
          ? "border-amber-200 bg-amber-50 text-amber-950"
          : "border-red-200 bg-red-50 text-red-950"
      }`}
    >
      <div className="text-xs font-medium uppercase">{label}</div>
      <div className="mt-1 font-semibold">{title}</div>
      <p className="mt-1 text-sm leading-6">{text}</p>
    </div>
  );
}

function FitRow({ fit }: { fit: OpenGraphImageFit }) {
  const tone = getOpenGraphImageStatusTone(fit.status);

  return (
    <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2 px-3 py-3 text-sm">
      <div className="min-w-0">
        <div className="font-medium">{fit.target.label}</div>
        <div className="mt-1 truncate text-xs text-muted-foreground">
          {fit.target.note}
        </div>
      </div>
      <div className="whitespace-nowrap font-mono text-xs text-muted-foreground">
        {fit.target.width} x {fit.target.height}
      </div>
      <div
        className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${
          tone === "success"
            ? "bg-emerald-100 text-emerald-800"
            : tone === "warning"
            ? "bg-amber-100 text-amber-800"
            : "bg-red-100 text-red-800"
        }`}
      >
        {getOpenGraphImageStatusLabel(fit.status)}
      </div>
    </div>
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
    <div className="rounded-md border bg-muted/30 p-5">
      <div className="flex items-center gap-2 font-medium">
        {icon}
        {title}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

async function readImageDimensions(file: File) {
  if (typeof createImageBitmap !== "function") {
    throw new Error("This browser does not support local image decoding.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    return {
      height: bitmap.height,
      width: bitmap.width,
    };
  } finally {
    bitmap.close();
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
