"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  cmykRgbSupportedFileTypes,
  detectCmykRgbFileSupport,
  getCmykRgbAcceptValue,
  readCmykRgbMetadata,
  type CmykRgbColorFamily,
  type CmykRgbResult,
} from "@/lib/cmyk-rgb-detector";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  FileSearch,
  FileWarning,
  Image as ImageIcon,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "found" | "missing" | "error" | "locked";

const acceptValue = getCmykRgbAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const toolSlug = "cmyk-vs-rgb-detector";

export function CmykVsRgbDetectorTool() {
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
  const [result, setResult] = useState<CmykRgbResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

      if (!detectCmykRgbFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, TIFF, or JPEG image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 100 MB.");
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);

      try {
        const metadata = await readCmykRgbMetadata(file);

        if (!metadata.hasColorMode) {
          setResult(metadata);
          setState("missing");
          setMessage(
            "The image header was readable, but the color mode could not be classified as CMYK, RGB, grayscale, or Lab."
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
          setMessage("Color mode was found. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Color mode was found. Upgrade to view more results.");
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setResult(metadata);
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be checked for CMYK/RGB color mode."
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
      { label: "File type", value: result.fileTypeLabel },
      {
        label: "Pixel size",
        value:
          result.width && result.height
            ? `${result.width} x ${result.height} px`
            : "Not available",
      },
      { label: "Color mode", value: result.colorMode },
      { label: "Confidence", value: result.confidence },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;

    await navigator.clipboard.writeText(
      [
        `File: ${result.fileName}`,
        `Type: ${result.fileTypeLabel}`,
        `Pixels: ${
          result.width && result.height
            ? `${result.width} x ${result.height}`
            : "Not available"
        }`,
        `Color mode: ${result.colorMode}`,
        `Color family: ${result.colorFamily.toUpperCase()}`,
        `Channels/components: ${result.channels ?? "Not available"}`,
        `Confidence: ${result.confidence}`,
        `Recommendation: ${result.recommendation}`,
        result.evidence.length
          ? `Evidence:\n${result.evidence
              .map((item) => `${item.label}: ${item.value}`)
              .join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n")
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
          ariaLabel="Select an image for CMYK/RGB detection"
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
            <h2 className="text-xl font-semibold">Choose an image</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, JPEG, PNG, WebP, GIF, TIFF, and TIF files up to 100 MB.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select image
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
            Images are read locally in the browser for this CMYK/RGB check.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">CMYK/RGB result</h2>
              <p className="text-sm text-muted-foreground">
                Color family, channels/components, and header evidence.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Checking color mode"
                text="Reading image headers for JPEG components, Adobe APP14, PNG color type, WebP chunks, GIF palette data, or TIFF photometric tags."
              />
            ) : null}

            {state === "found" && result ? (
              <ResultView
                copied={copied}
                result={result}
                resultStats={resultStats}
                tone="success"
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "missing" && result ? (
              <ResultView
                copied={copied}
                message={message || undefined}
                result={result}
                resultStats={resultStats}
                tone="missing"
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
                text={message || "Sign in or upgrade to view this color mode."}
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
        <h2 className="text-xl font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        CMYK/RGB detection uses image headers and container metadata. JPEG and
        TIFF can expose CMYK directly; PNG, WebP, and GIF are RGB-oriented.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-7">
        {cmykRgbSupportedFileTypes.map((fileType) => (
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
  message,
  onCopySummary,
  result,
  resultStats,
  tone,
}: {
  copied: boolean;
  message?: string;
  onCopySummary: () => void;
  result: CmykRgbResult;
  resultStats: { label: string; value: string }[];
  tone: "success" | "missing";
}) {
  return (
    <div className="space-y-5">
      <StatusMessage
        icon={
          tone === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <FileWarning className="h-5 w-5 text-red-600" />
          )
        }
        title={tone === "success" ? "Color mode found" : "Color mode unclear"}
        text={
          message ||
          `${result.fileName} appears to be ${result.colorMode}. ${result.recommendation}`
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

      <div
        className={`rounded-md border p-3 ${familyToneClasses(
          result.colorFamily
        )}`}
      >
        <div className="text-xs font-medium uppercase">Detected family</div>
        <div className="mt-1 text-2xl font-semibold">
          {formatColorFamily(result.colorFamily)}
        </div>
        <p className="mt-2 text-sm">{result.recommendation}</p>
      </div>

      {result.evidence.length > 0 ? (
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="font-medium">Detection evidence</div>
          <dl className="mt-3 divide-y rounded-md border bg-background">
            {result.evidence.map((item) => (
              <div
                key={`${item.label}-${item.value}`}
                className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[190px_minmax(0,1fr)]"
              >
                <dt className="font-medium text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="break-words font-mono text-xs leading-5 sm:text-sm">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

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

      <Button type="button" onClick={onCopySummary}>
        <Copy className="h-4 w-4" />
        {copied ? "Copied" : "Copy CMYK/RGB summary"}
      </Button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select a supported image to check whether its file headers indicate CMYK,
      RGB, grayscale, Lab, or another color mode.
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

function formatColorFamily(family: CmykRgbColorFamily) {
  if (family === "cmyk") return "CMYK";
  if (family === "rgb") return "RGB";
  if (family === "grayscale") return "Grayscale";
  if (family === "lab") return "Lab";
  return "Unknown";
}

function familyToneClasses(family: CmykRgbColorFamily) {
  if (family === "cmyk") return "border-cyan-200 bg-cyan-50 text-cyan-950";
  if (family === "rgb")
    return "border-emerald-200 bg-emerald-50 text-emerald-950";
  if (family === "grayscale") return "border-zinc-200 bg-zinc-50 text-zinc-950";
  if (family === "lab") return "border-violet-200 bg-violet-50 text-violet-950";
  return "border-amber-200 bg-amber-50 text-amber-950";
}
