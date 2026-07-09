"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  type AnimatedImageFrameAnalysis,
  analyzeAnimatedImageFrames,
  createAnimatedImageFrameCopyText,
  detectAnimatedImageFrameCounterFileSupport,
  formatAnimatedImageDuration,
  formatAnimatedImageFileSize,
  formatAnimatedImageStatus,
  formatLoopCount,
  getAnimatedImageFrameCounterAcceptValue,
  getAnimatedImageFrameRepairRecommendations,
} from "@/lib/animated-image-frame-counter";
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

type FrameCounterResult = {
  analysis: AnimatedImageFrameAnalysis;
  fileName: string;
  fileSize: number;
  fileType: string;
  previewUrl: string;
};

const acceptValue = getAnimatedImageFrameCounterAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const toolSlug = "animated-image-frame-counter";

export function AnimatedImageFrameCounterTool() {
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
  const [result, setResult] = useState<FrameCounterResult | null>(null);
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
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult, setPaymentNotice]);

  const checkFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      if (!detectAnimatedImageFrameCounterFileSupport(file)) {
        setState("error");
        setMessage("Choose a GIF, PNG/APNG, WebP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an animated image up to 100 MB.");
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const parsed = analyzeAnimatedImageFrames(buffer, {
          fileName: file.name,
          mimeType: file.type,
        });

        if (!parsed.ok) {
          setState("error");
          setMessage(parsed.error);
          return;
        }

        if (parsed.analysis.isSuccessfulAnimatedResult) {
          const accessSnapshot = await fetchToolAccessStatus();

          if (!accessSnapshot) {
            setState("error");
            setMessage("Failed to check tool access. Please try again.");
            return;
          }

          if (accessSnapshot.access === "needs_login") {
            setState("locked");
            setMessage("Frame count is ready. Sign in to view the result.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("Frame count is ready. Upgrade to view more results.");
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

        const previewUrl = URL.createObjectURL(file);
        previewUrlRef.current = previewUrl;
        setResult({
          analysis: parsed.analysis,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || parsed.analysis.formatLabel,
          previewUrl,
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be parsed for animation frames."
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
    return createAnimatedImageFrameCopyText(result.analysis, result);
  }, [result]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an animated image to count frames"
          className="min-h-[360px]"
          disabled={state === "reading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "reading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : result ? (
              <FileImage className="h-10 w-10" />
            ) : (
              <UploadCloud className="h-10 w-10" />
            )}
          </div>

          {result ? (
            <div className="mb-5 w-full max-w-sm overflow-hidden rounded-lg border bg-background">
              <img
                src={result.previewUrl}
                alt={`${result.fileName} preview`}
                className="mx-auto max-h-40 w-full object-contain"
              />
            </div>
          ) : null}

          <h2 className="text-2xl font-semibold text-foreground">
            Choose an animated image
          </h2>
          <p className="mt-2 text-muted-foreground">
            GIF, APNG, PNG, WebP, or AVIF files up to 100 MB.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={state === "reading"}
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
            Files are parsed locally in the browser. Static files and parser
            errors do not consume a tool use.
          </p>
          {result ? (
            <div className="mt-4 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-3 py-1">
                {result.fileName}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {formatAnimatedImageFileSize(result.fileSize)}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {result.fileType}
              </span>
            </div>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-4">
          {result ? (
            <ResultPanel
              copied={copied}
              fileSize={result.fileSize}
              onCopy={copyAll}
              result={result.analysis}
            />
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <FileImage className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Frame count appears here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload an animated image to see frame count, duration, loop
                signal, dimensions, and parser warnings.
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
  fileSize,
  onCopy,
  result,
}: {
  copied: boolean;
  fileSize: number;
  onCopy: () => void;
  result: AnimatedImageFrameAnalysis;
}) {
  const isAnimated = result.status === "animated";
  const isLimited = result.status === "limited";
  const repairRecommendations =
    getAnimatedImageFrameRepairRecommendations(result);

  return (
    <div className="space-y-4">
      <div
        className={`rounded-lg border p-4 ${
          isAnimated
            ? "border-emerald-500/40 bg-emerald-500/5"
            : isLimited
            ? "border-amber-500/40 bg-amber-500/5"
            : "border-muted-foreground/20 bg-muted/20"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {isAnimated ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-muted-foreground" />
              )}
              <p className="font-semibold text-foreground">
                {isAnimated
                  ? "Animated image frames found"
                  : isLimited
                  ? "Animation metadata is limited"
                  : "No animation frames detected"}
              </p>
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold text-foreground">
              {result.frameCount ?? "-"}
            </p>
            <p className="text-sm text-muted-foreground">
              {result.frameCount === 1 ? "frame" : "frames"} in{" "}
              {result.formatLabel}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all visible animated image frame results"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {repairRecommendations.length > 0 ? (
        <ToolRepairRecommendations
          recommendations={repairRecommendations}
          text="Open the extractor, export image frames, then return here if you need to verify timing."
          title="Need the frames?"
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric
          label="Status"
          value={formatAnimatedImageStatus(result.status)}
        />
        <Metric label="Format" value={result.formatLabel} />
        <Metric
          label="Dimensions"
          value={
            result.width && result.height
              ? `${result.width} x ${result.height}px`
              : "Not available"
          }
        />
        <Metric
          label="Total duration"
          value={
            result.totalDurationMs === null
              ? "Not available"
              : formatAnimatedImageDuration(result.totalDurationMs)
          }
        />
        <Metric
          label="Average delay"
          value={
            result.averageFrameDelayMs === null
              ? "Not available"
              : `${formatMetricNumber(result.averageFrameDelayMs)} ms`
          }
        />
        <Metric label="Loop count" value={formatLoopCount(result.loopCount)} />
        <Metric
          label="File size"
          value={formatAnimatedImageFileSize(fileSize)}
        />
        <Metric
          label="Timing frames"
          value={`${result.timingFrameCount} of ${result.frameCount ?? 0}`}
        />
      </div>

      {result.warnings.length > 0 ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          <p className="text-sm font-semibold text-foreground">Warnings</p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="text-sm font-semibold text-foreground">Parser signals</p>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {result.rawSignals.map((signal) => (
            <li key={signal}>{signal}</li>
          ))}
        </ul>
      </div>

      {copied ? (
        <p className="text-sm text-muted-foreground">
          All visible frame results copied.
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

function formatMetricNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
