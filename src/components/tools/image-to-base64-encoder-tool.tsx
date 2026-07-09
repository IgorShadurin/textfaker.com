"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createImageToBase64CopyText,
  createImageToBase64EncodedResult,
  detectImageToBase64FileSupport,
  formatImageToBase64Bytes,
  formatImageToBase64Integer,
  formatImageToBase64MimeType,
  formatImageToBase64Percent,
  getImageToBase64AcceptValue,
  imageToBase64SupportedFileTypes,
  type ImageToBase64EncodedResult,
} from "@/lib/image-to-base64-encoder";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";
type CopyTarget = "all" | "base64" | "data-uri" | null;

const acceptValue = getImageToBase64AcceptValue();
const maxFileSize = 25 * 1024 * 1024;
const toolSlug = "image-to-base64-encoder";

export function ImageToBase64EncoderTool() {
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
  const [result, setResult] = useState<ImageToBase64EncodedResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);

  const resetTool = useCallback(() => {
    setState("idle");
    setResult(null);
    setMessage(null);
    setCopiedTarget(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const encodeFile = useCallback(
    async (file: File) => {
      setResult(null);
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);

      if (!detectImageToBase64FileSupport(file)) {
        setState("error");
        setMessage(
          "Choose a JPG, PNG, WebP, GIF, SVG, BMP, or AVIF image file."
        );
        return;
      }

      if (file.size === 0) {
        setState("error");
        setMessage("Choose an image file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage(
          "Choose an image smaller than 25 MB. Large Data URIs can freeze editors and make pages much heavier."
        );
        return;
      }

      setState("reading");

      try {
        const dataUrl = await readFileAsDataUrl(file);
        const encodedResult = createImageToBase64EncodedResult(file, dataUrl);
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Image encoded. Sign in to view the Base64 result.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Image encoded. Upgrade to view more tool results.");
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setResult(encodedResult);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be encoded in the browser."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void encodeFile(file);
  };

  const copyText = useMemo(
    () => (result ? createImageToBase64CopyText(result) : ""),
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
      setMessage("Copy failed. Select the generated text manually.");
    }
  };

  const downloadTextFile = () => {
    if (!result) return;

    const blob = new Blob([copyText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeBaseName =
      result.fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-") ||
      "image-base64";

    link.href = url;
    link.download = `${safeBaseName}-base64.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an image to encode as Base64"
          className="min-h-[340px]"
          disabled={state === "reading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "reading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : result ? (
              <FileCode2 className="h-10 w-10" />
            ) : (
              <UploadCloud className="h-10 w-10" />
            )}
          </div>

          <h2 className="text-2xl font-semibold text-foreground">
            Choose an image
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Select or drop a supported image up to 25 MB. The tool returns raw
            Base64 and the full data:image/...;base64 URI.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              disabled={state === "reading"}
              onClick={() => inputRef.current?.click()}
            >
              <FileImage className="mr-2 h-4 w-4" />
              Select image
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Unsupported files, empty files, read failures, and locked previews
            do not consume a tool use. A use is recorded only after a valid
            encoded output is ready.
          </p>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-4">
          {state === "idle" ? (
            <EmptyState />
          ) : state === "reading" ? (
            <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
              Reading the selected image locally with FileReader and preparing
              the Base64 data URI.
            </StatusNote>
          ) : result ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              copyText={copyText}
              onCopyAll={() => copyValue(copyText, "all")}
              onCopyBase64={() => copyValue(result.base64, "base64")}
              onCopyDataUri={() => copyValue(result.dataUri, "data-uri")}
              onDownload={downloadTextFile}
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

      <div className="mt-5 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Supported image files</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Encode JPG, PNG, WebP, GIF, SVG, BMP, and AVIF files when the browser
          and FileReader can read them. Files stay local and are not uploaded.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {imageToBase64SupportedFileTypes.map((fileType) => (
            <span
              key={fileType.extension}
              className="rounded-md border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {fileType.extension.toUpperCase()}
            </span>
          ))}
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
  copiedTarget,
  onCopyAll,
  onCopyBase64,
  onCopyDataUri,
  onDownload,
  result,
}: {
  copiedTarget: CopyTarget;
  copyText: string;
  onCopyAll: () => void;
  onCopyBase64: () => void;
  onCopyDataUri: () => void;
  onDownload: () => void;
  result: ImageToBase64EncodedResult;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                Encoded result ready
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Copy all visible result text or review the generated Base64 and
              Data URI below.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all Image to Base64 result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="MIME type" value={formatImageToBase64MimeType(result)} />
        <Metric
          label="Original file size"
          value={formatImageToBase64Bytes(result.fileSize)}
        />
        <Metric
          label="Raw Base64 length"
          value={`${formatImageToBase64Integer(
            result.base64Length
          )} characters`}
        />
        <Metric
          label="Data URI length"
          value={`${formatImageToBase64Integer(
            result.dataUriLength
          )} characters`}
        />
        <Metric
          label="Estimated HTML/CSS size"
          value={formatImageToBase64Bytes(result.estimatedCssHtmlBytes)}
        />
        <Metric
          label="Estimated size impact"
          value={formatImageToBase64Percent(result.sizeImpactPercent)}
        />
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4" />
          Large Data URIs increase page size
        </div>
        <p className="mt-2">
          Base64 is best for small inline assets. For large images, normal image
          files usually cache better and keep HTML or CSS easier to maintain.
        </p>
      </div>

      <OutputBlock
        copied={copiedTarget === "base64"}
        label="Raw Base64"
        onCopy={onCopyBase64}
        value={result.base64}
      />
      <OutputBlock
        copied={copiedTarget === "data-uri"}
        label="Full Data URI"
        onCopy={onCopyDataUri}
        value={result.dataUri}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onDownload}>
          <Download className="mr-2 h-4 w-4" />
          Download .txt
        </Button>
        {copiedTarget === "all" ? (
          <span className="inline-flex items-center text-sm text-muted-foreground">
            Result text copied.
          </span>
        ) : null}
      </div>
    </div>
  );
}

function OutputBlock({
  copied,
  label,
  onCopy,
  value,
}: {
  copied: boolean;
  label: string;
  onCopy: () => void;
  value: string;
}) {
  return (
    <section className="rounded-lg border bg-muted/20 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{label}</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Copy ${label}`}
          onClick={onCopy}
        >
          <Copy className="mr-2 h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-md bg-background p-3 font-mono text-xs leading-5 text-foreground">
        {value}
      </pre>
    </section>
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
    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        <FileCode2 className="h-7 w-7" />
      </div>
      <p className="font-semibold text-foreground">
        Base64 output appears here
      </p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Upload a browser-readable image to generate raw Base64, a full Data URI,
        MIME details, length metrics, and size-impact guidance.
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

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("The browser could not read this image file."));
    reader.onabort = () =>
      reject(new Error("The image read was cancelled before encoding."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("The browser returned an unsupported read result."));
        return;
      }

      resolve(reader.result);
    };

    reader.readAsDataURL(file);
  });
}
