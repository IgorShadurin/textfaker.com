"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  base64ToImageSupportedMimeTypes,
  createBase64ToImageCopyText,
  decodeBase64ImageInput,
  formatBase64ToImageBytes,
  formatBase64ToImageInteger,
  formatBase64ToImageMimeType,
  type Base64ToImageDecodedResult,
  type Base64ToImageSupportedMimeType,
} from "@/lib/base64-to-image-decoder";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

type ToolState = "idle" | "ready" | "error" | "locked";
type CopyTarget = "all" | "data-uri" | null;
type PreviewStatus = "pending" | "rendered" | "unavailable";

const toolSlug = "base64-to-image-decoder";
const sampleDataUri =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l8b5LwAAAABJRU5ErkJggg==";

export function Base64ToImageDecoderTool() {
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
  const [input, setInput] = useState("");
  const [selectedMimeType, setSelectedMimeType] =
    useState<Base64ToImageSupportedMimeType>("image/png");
  const [state, setState] = useState<ToolState>("idle");
  const [result, setResult] = useState<Base64ToImageDecodedResult | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>("pending");

  const revokeObjectUrl = useCallback((url: string | null) => {
    if (url) URL.revokeObjectURL(url);
  }, []);

  const clearResult = useCallback(() => {
    setResult(null);
    setObjectUrl((previousUrl) => {
      revokeObjectUrl(previousUrl);
      return null;
    });
    setPreviewStatus("pending");
    setCopiedTarget(null);
  }, [revokeObjectUrl]);

  const resetTool = useCallback(() => {
    setInput("");
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    clearResult();
  }, [clearResult, setPaymentNotice]);

  const handleDecode = useCallback(async () => {
    setMessage(null);
    setPaymentNotice(null);
    clearResult();

    try {
      const decoded = decodeBase64ImageInput(input, selectedMimeType);
      const blobBytes = new ArrayBuffer(decoded.bytes.byteLength);
      new Uint8Array(blobBytes).set(decoded.bytes);
      const blob = new Blob([blobBytes], { type: decoded.result.mimeType });
      const nextObjectUrl = URL.createObjectURL(blob);
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        URL.revokeObjectURL(nextObjectUrl);
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        URL.revokeObjectURL(nextObjectUrl);
        setState("locked");
        setMessage("Image bytes decoded. Sign in to view the result.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        URL.revokeObjectURL(nextObjectUrl);
        setState("locked");
        setMessage("Image bytes decoded. Upgrade to view more tool results.");
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        URL.revokeObjectURL(nextObjectUrl);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setObjectUrl(nextObjectUrl);
      setResult(decoded.result);
      setPreviewStatus("pending");
      setState("ready");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This Base64 image could not be decoded in the browser."
      );
    }
  }, [
    clearResult,
    fetchToolAccessStatus,
    input,
    recordToolUse,
    selectedMimeType,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
  ]);

  const previewLabel =
    previewStatus === "rendered" ? "Preview rendered" : "Preview unavailable";
  const copyText = useMemo(
    () => (result ? createBase64ToImageCopyText(result, previewLabel) : ""),
    [previewLabel, result]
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

  const loadSample = () => {
    setInput(sampleDataUri);
    setMessage(null);
    setPaymentNotice(null);
    clearResult();
    setState("idle");
  };

  const showRawMimeSelector = !/^\s*data:/i.test(input);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <section className="rounded-lg border bg-background p-4">
          <div className="flex items-center gap-2">
            <FileImage className="h-5 w-5" />
            <h2 className="text-xl font-semibold">Paste Base64 image data</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Paste raw Base64 or a complete data:image/...;base64 URI. Decoding
            stays in this browser and does not create an upload request.
          </p>

          <textarea
            className="mt-4 min-h-[260px] w-full resize-y rounded-md border bg-muted/20 p-3 font-mono text-sm leading-6 text-foreground outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            spellCheck={false}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setMessage(null);
              if (result) {
                clearResult();
                setState("idle");
              }
            }}
            placeholder="Paste data:image/png;base64,... or raw Base64 here"
          />

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            {showRawMimeSelector ? (
              <label className="text-sm font-medium text-foreground">
                MIME type for raw Base64
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={selectedMimeType}
                  onChange={(event) =>
                    setSelectedMimeType(
                      event.target.value as Base64ToImageSupportedMimeType
                    )
                  }
                >
                  {base64ToImageSupportedMimeTypes.map((mimeType) => (
                    <option key={mimeType.mimeType} value={mimeType.mimeType}>
                      {mimeType.label} ({mimeType.mimeType})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
                MIME type will be read from the Data URI prefix.
              </div>
            )}

            <div className="flex flex-wrap items-end gap-2">
              <Button type="button" onClick={handleDecode}>
                <ImageIcon className="mr-2 h-4 w-4" />
                Decode image
              </Button>
              <Button type="button" variant="outline" onClick={loadSample}>
                Load sample
              </Button>
              {state !== "idle" || input ? (
                <Button type="button" variant="outline" onClick={resetTool}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              ) : null}
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4" />
              Decode only trusted image strings
            </div>
            <p className="mt-2">
              Base64 text is usually larger than the binary image. Paste SVG and
              Data URI content only when you trust its source.
            </p>
          </div>
        </section>

        <section className="rounded-lg border bg-background p-4">
          {state === "idle" ? (
            <EmptyState />
          ) : result && objectUrl ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              objectUrl={objectUrl}
              onCopyAll={() => copyValue(copyText, "all")}
              onCopyDataUri={() => copyValue(result.dataUri, "data-uri")}
              onPreviewError={() => setPreviewStatus("unavailable")}
              onPreviewLoad={() => setPreviewStatus("rendered")}
              previewStatus={previewStatus}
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
        </section>
      </div>

      <div className="mt-5 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Supported image outputs</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Decode PNG, JPEG, WebP, GIF, SVG, BMP, and AVIF Base64 payloads when
          the bytes are valid. Browser preview support can vary, but valid bytes
          still download as a safe image filename.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {base64ToImageSupportedMimeTypes.map((mimeType) => (
            <span
              key={mimeType.mimeType}
              className="rounded-md border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {mimeType.extension.toUpperCase()}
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
  objectUrl,
  onCopyAll,
  onCopyDataUri,
  onPreviewError,
  onPreviewLoad,
  previewStatus,
  result,
}: {
  copiedTarget: CopyTarget;
  objectUrl: string;
  onCopyAll: () => void;
  onCopyDataUri: () => void;
  onPreviewError: () => void;
  onPreviewLoad: () => void;
  previewStatus: PreviewStatus;
  result: Base64ToImageDecodedResult;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                Decoded image ready
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Copy all visible result text, copy the normalized Data URI, or
              download the decoded image file.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all Base64 to Image Decoder result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="MIME type" value={formatBase64ToImageMimeType(result)} />
        <Metric
          label="Raw Base64 length"
          value={`${formatBase64ToImageInteger(
            result.rawBase64Length
          )} characters`}
        />
        <Metric
          label="Decoded byte size"
          value={formatBase64ToImageBytes(result.decodedByteSize)}
        />
        <Metric label="Download file" value={result.downloadFileName} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            Image preview
          </h3>
          <span className="text-xs text-muted-foreground">
            {previewStatus === "rendered"
              ? "Preview rendered"
              : previewStatus === "unavailable"
              ? "Preview unavailable"
              : "Checking preview"}
          </span>
        </div>
        <div className="mt-3 flex min-h-[220px] items-center justify-center rounded-md border bg-background p-3">
          {previewStatus === "unavailable" ? (
            <p className="max-w-sm text-center text-sm text-muted-foreground">
              The bytes decoded and can be downloaded, but this browser could
              not render a preview for the selected MIME type.
            </p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="Decoded Base64 image preview"
              className="max-h-[360px] max-w-full rounded-md object-contain"
              src={objectUrl}
              onError={onPreviewError}
              onLoad={onPreviewLoad}
            />
          )}
        </div>
      </div>

      <OutputBlock
        copied={copiedTarget === "data-uri"}
        label="Normalized Data URI"
        onCopy={onCopyDataUri}
        value={result.dataUri}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" asChild>
          <a href={objectUrl} download={result.downloadFileName}>
            <Download className="mr-2 h-4 w-4" />
            Download image
          </a>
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
        <ImageIcon className="h-7 w-7" />
      </div>
      <p className="font-semibold text-foreground">
        Decoded image appears here
      </p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Paste Base64 or a Data URI to validate image bytes, preview the image,
        copy a normalized Data URI, and download the decoded file.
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
