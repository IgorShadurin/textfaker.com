"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  detectPngLosslessOptimizerFileSupport,
  getPngLosslessOptimizerAcceptValue,
  optimizePngLossless,
  pngLosslessOptimizerSupportedFileTypes,
  type PngChunkSummary,
  type PngLosslessOptimizeResult,
} from "@/lib/png-lossless-optimizer";
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Copy,
  FileArchive,
  FileImage,
  FileSearch,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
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
  | "reading"
  | "optimized"
  | "unchanged"
  | "error"
  | "locked";

const acceptValue = getPngLosslessOptimizerAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const toolSlug = "png-lossless-optimizer";

export function PngLosslessOptimizerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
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
  const [result, setResult] = useState<PngLosslessOptimizeResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!result) {
      setDownloadUrl(null);
      return;
    }

    const blobBytes = Uint8Array.from(result.optimizedBytes);
    const blob = new Blob([blobBytes.buffer], { type: "image/png" });
    const objectUrl = URL.createObjectURL(blob);
    setDownloadUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [result]);

  const resetTool = useCallback(() => {
    setState("idle");
    setResult(null);
    setMessage(null);
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const readFile = useCallback(
    async (file: File) => {
      setCopied(false);
      setPaymentNotice(null);

      if (!detectPngLosslessOptimizerFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a PNG image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose a PNG image smaller than 100 MB.");
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);

      try {
        const optimization = await optimizePngLossless(file);

        if (optimization.hasSavings) {
          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("PNG optimization is ready. Sign in to download it.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("PNG optimization is ready. Upgrade to continue.");
            setShowPaymentRequiredModal(true);
            return;
          }

          const recordedUse = await recordToolUse();

          if (!recordedUse) {
            setState("error");
            setMessage("Failed to record this tool use. Please try again.");
            return;
          }
        }

        setResult(optimization);
        setState(optimization.hasSavings ? "optimized" : "unchanged");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This PNG could not be optimized losslessly."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void readFile(file);
  };

  const resultStats = useMemo(() => {
    if (!result) return [];

    return [
      { label: "Original", value: formatBytes(result.originalSize) },
      { label: "Optimized", value: formatBytes(result.optimizedSize) },
      {
        label: "Saved",
        value: result.hasSavings
          ? `${formatBytes(result.savingsBytes)} (${formatPercent(
              result.savingsPercent
            )})`
          : "0 B",
      },
      {
        label: "Pixel size",
        value: `${result.width} x ${result.height} px`,
      },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;

    await navigator.clipboard.writeText(
      [
        `File: ${result.fileName}`,
        `Output: ${result.outputFileName}`,
        `Pixels: ${result.width} x ${result.height}`,
        `Color type: ${result.colorTypeLabel}`,
        `Original size: ${formatBytes(result.originalSize)}`,
        `Optimized size: ${formatBytes(result.optimizedSize)}`,
        `Saved: ${formatBytes(result.savingsBytes)} (${formatPercent(
          result.savingsPercent
        )})`,
        `Chunks: ${result.chunkCountBefore} -> ${result.chunkCountAfter}`,
        `IDAT chunks: ${result.idatChunksBefore} -> ${result.idatChunksAfter}`,
        result.removedChunks.length
          ? `Removed chunks:\n${formatChunkList(result.removedChunks)}`
          : "Removed chunks: none",
      ].join("\n\n")
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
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

      <SupportedFileTypes />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select a PNG image for lossless optimization"
          onFiles={handleFiles}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose a PNG</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Static PNG files up to 100 MB.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select PNG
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
            PNG bytes are processed locally in the browser.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <FileArchive className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">PNG optimization result</h2>
              <p className="text-sm text-muted-foreground">
                File savings, chunk changes, and download output.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Optimizing PNG"
                text="Reading PNG chunks, preserving pixel data, combining IDAT chunks, and removing optional non-rendering metadata."
              />
            ) : null}

            {(state === "optimized" || state === "unchanged") && result ? (
              <ResultView
                copied={copied}
                downloadUrl={downloadUrl}
                result={result}
                resultStats={resultStats}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not optimize this PNG"
                text={message || "Try another static PNG image."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to download this PNG."}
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

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported file type</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        This tool accepts static PNG files and keeps image pixels unchanged. It
        does not rewrite JPEG, WebP, AVIF, SVG, or animated PNG files.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {pngLosslessOptimizerSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
            title={fileType.notes}
            className="rounded-md border bg-muted/20 p-3"
          >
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

function ResultView({
  copied,
  downloadUrl,
  onCopySummary,
  result,
  resultStats,
}: {
  copied: boolean;
  downloadUrl: string | null;
  onCopySummary: () => void;
  result: PngLosslessOptimizeResult;
  resultStats: { label: string; value: string }[];
}) {
  return (
    <div className="space-y-5">
      <StatusMessage
        icon={
          result.hasSavings ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <Sparkles className="h-5 w-5 text-amber-600" />
          )
        }
        title={result.hasSavings ? "PNG optimized" : "PNG already compact"}
        text={
          result.hasSavings
            ? `${result.fileName} was reduced by ${formatBytes(
                result.savingsBytes
              )} without changing PNG pixel data.`
            : `${result.fileName} had no removable metadata or split IDAT overhead for this lossless pass.`
        }
      />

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

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Color type
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.colorTypeLabel}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Bit depth {result.bitDepth}
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Chunks
          </div>
          <div className="mt-1 text-sm font-medium">
            {result.chunkCountBefore} {"->"} {result.chunkCountAfter}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            IDAT {result.idatChunksBefore} {"->"} {result.idatChunksAfter}
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            Metadata removed
          </div>
          <div className="mt-1 text-sm font-medium">
            {formatBytes(result.removedBytes)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Optional non-rendering chunks
          </div>
        </div>
      </div>

      <ChunkSummary
        emptyText="No non-rendering metadata chunks were removed."
        items={result.removedChunks}
        title="Removed chunks"
      />

      <ChunkSummary
        emptyText="No extra visual ancillary chunks were present."
        items={result.keptChunks}
        title="Preserved visual chunks"
      />

      {result.warnings.length > 0 ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            Notes
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {downloadUrl ? (
          <Button asChild>
            <a href={downloadUrl} download={result.outputFileName}>
              <ArrowDownToLine className="h-4 w-4" />
              Download optimized PNG
            </a>
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={onCopySummary}>
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy PNG summary"}
        </Button>
      </div>
    </div>
  );
}

function ChunkSummary({
  emptyText,
  items,
  title,
}: {
  emptyText: string;
  items: PngChunkSummary[];
  title: string;
}) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <div className="font-medium">{title}</div>
      {items.length > 0 ? (
        <dl className="mt-3 divide-y rounded-md border bg-background">
          {items.map((item) => (
            <div
              key={`${title}-${item.type}`}
              className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[120px_minmax(0,1fr)]"
            >
              <dt className="font-mono font-medium">{item.type}</dt>
              <dd className="text-muted-foreground">
                {item.count} chunk{item.count === 1 ? "" : "s"},{" "}
                {formatBytes(item.bytes)}
                {item.reason ? ` - ${item.reason}` : ""}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{emptyText}</p>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select a static PNG to remove optional metadata and create a lossless
      optimized download.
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

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;

  return `${formatNumber(value)} ${units[exponent]}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}

function formatPercent(value: number) {
  return `${formatNumber(value)}%`;
}

function formatChunkList(chunks: PngChunkSummary[]) {
  return chunks
    .map(
      (chunk) =>
        `${chunk.type}: ${chunk.count} chunk${
          chunk.count === 1 ? "" : "s"
        }, ${formatBytes(chunk.bytes)}`
    )
    .join("\n");
}
