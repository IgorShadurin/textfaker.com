"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createSvgOptimizerCopyText,
  createSvgOptimizerDownloadName,
  detectSvgOptimizerFileSupport,
  formatSvgOptimizerBytes,
  formatSvgOptimizerPercent,
  getSvgOptimizerAcceptValue,
  optimizeSvgText,
  type SvgOptimizeResult,
} from "@/lib/svg-optimizer";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  WandSparkles,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";
type CopyTarget = "all" | "svg" | null;

const acceptValue = getSvgOptimizerAcceptValue();
const maxFileSize = 2 * 1024 * 1024;
const toolSlug = "svg-optimizer";

export function SvgOptimizerTool() {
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
  const [inputText, setInputText] = useState("");
  const [result, setResult] = useState<SvgOptimizeResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);

  const resetTool = useCallback(() => {
    setState("idle");
    setInputText("");
    setResult(null);
    setMessage(null);
    setCopiedTarget(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const prepareResult = useCallback(
    async (svgText: string, fileName = "pasted-svg.svg") => {
      setResult(null);
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);

      let optimized: SvgOptimizeResult;

      try {
        optimized = optimizeSvgText(svgText, { fileName });
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This input could not be optimized as SVG."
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
        setMessage("Optimized SVG output is ready. Sign in to view it.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage("Optimized SVG output is ready. Upgrade to continue.");
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setResult(optimized);
      setState("ready");
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const optimizePastedSvg = () => {
    setState("reading");
    void prepareResult(inputText, "pasted-svg.svg");
  };

  const readFile = useCallback(
    async (file: File) => {
      setResult(null);
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);

      if (!detectSvgOptimizerFileSupport(file)) {
        setState("error");
        setMessage("Choose an SVG file with a .svg extension.");
        return;
      }

      if (file.size === 0) {
        setState("error");
        setMessage("Choose an SVG file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an SVG file smaller than 2 MB.");
        return;
      }

      setState("reading");

      try {
        const text = await file.text();
        setInputText(text);
        await prepareResult(text, file.name);
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The browser could not read this SVG file."
        );
      }
    },
    [prepareResult, setPaymentNotice]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void readFile(file);
  };

  const copyText = useMemo(
    () => (result ? createSvgOptimizerCopyText(result) : ""),
    [result]
  );

  const copyValue = async (text: string, target: CopyTarget) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
      setMessage("Copy failed. Select the optimized SVG manually.");
    }
  };

  const downloadSvg = () => {
    if (!result) return;

    const blob = new Blob([result.optimizedSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = createSvgOptimizerDownloadName(result.fileName);
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an SVG file to optimize"
          className="min-h-[260px]"
          disabled={state === "reading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-4 rounded-full border bg-background p-4 text-muted-foreground">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin" />
            ) : result ? (
              <FileCode2 className="h-9 w-9" />
            ) : (
              <UploadCloud className="h-9 w-9" />
            )}
          </div>
          <h2 className="text-2xl font-semibold text-foreground">
            Upload an SVG
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Select or drop one .svg file up to 2 MB. The file is read as text
            and optimized locally in your browser.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              disabled={state === "reading"}
              onClick={() => inputRef.current?.click()}
            >
              <FileCode2 className="mr-2 h-4 w-4" />
              Select SVG
            </Button>
            {state !== "idle" || inputText ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Empty input, invalid XML, non-SVG roots, unsupported files, and
            locked previews do not consume a use. A use is recorded only after
            valid optimized SVG output is produced.
          </p>
        </ToolUploadDropZone>

        <div className="space-y-4 rounded-lg border bg-background p-4">
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <WandSparkles className="h-5 w-5" />
              <h2 className="text-xl font-semibold">Paste SVG code</h2>
            </div>
            <textarea
              value={inputText}
              disabled={state === "reading"}
              onChange={(event) => {
                setInputText(event.target.value);
                setMessage(null);
                setResult(null);
                if (state !== "reading") setState("idle");
              }}
              placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">...</svg>'
              className="min-h-48 w-full resize-y rounded-md border bg-background p-3 font-mono text-sm leading-6 outline-none transition-colors focus:border-foreground focus:ring-2 focus:ring-ring"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={state === "reading"}
                onClick={optimizePastedSvg}
              >
                {state === "reading" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <WandSparkles className="mr-2 h-4 w-4" />
                )}
                Optimize SVG
              </Button>
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Clear
              </Button>
            </div>
          </section>

          {state === "idle" && !result ? (
            <EmptyState />
          ) : state === "reading" ? (
            <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
              Validating SVG/XML and preparing minified SVG text locally.
            </StatusNote>
          ) : result ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              onCopyAll={() => copyValue(copyText, "all")}
              onCopySvg={() => copyValue(result.optimizedSvg, "svg")}
              onDownload={downloadSvg}
              result={result}
            />
          ) : null}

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

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4" />
          Optimization is not SVG sanitization
        </div>
        <p className="mt-2 leading-6">
          This tool minifies SVG text and avoids injecting untrusted SVG markup
          into the page. It does not prove that an unknown SVG is safe to embed
          as trusted HTML.
        </p>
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
  copiedTarget,
  onCopyAll,
  onCopySvg,
  onDownload,
  result,
}: {
  copiedTarget: CopyTarget;
  onCopyAll: () => void;
  onCopySvg: () => void;
  onDownload: () => void;
  result: SvgOptimizeResult;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                Optimized SVG is ready
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Copy all visible result text or use the optimized SVG output
              below.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all SVG Optimizer result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric
          label="Original size"
          value={formatSvgOptimizerBytes(result.originalBytes)}
        />
        <Metric
          label="Optimized size"
          value={formatSvgOptimizerBytes(result.optimizedBytes)}
        />
        <Metric
          label="Bytes saved"
          value={formatSvgOptimizerBytes(result.bytesSaved)}
        />
        <Metric
          label="Percent saved"
          value={formatSvgOptimizerPercent(result.percentSaved)}
        />
      </div>

      <section className="rounded-lg border bg-muted/20 p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Optimized SVG
          </h3>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCopySvg}
            >
              <Copy className="mr-2 h-4 w-4" />
              {copiedTarget === "svg" ? "Copied" : "Copy SVG"}
            </Button>
            <Button type="button" size="sm" onClick={onDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download .svg
            </Button>
          </div>
        </div>
        <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md bg-background p-3 font-mono text-xs leading-5 text-foreground">
          {result.optimizedSvg}
        </pre>
        {copiedTarget === "all" ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Result text copied.
          </p>
        ) : null}
      </section>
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

function EmptyState() {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-5 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        <FileCode2 className="h-6 w-6" />
      </div>
      <p className="font-semibold text-foreground">
        Optimized SVG appears here
      </p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Paste SVG text or upload a .svg file to get minified markup, size
        savings, copy actions, and a local download.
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
