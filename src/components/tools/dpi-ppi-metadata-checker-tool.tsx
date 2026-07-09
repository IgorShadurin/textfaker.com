"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  detectDpiPpiFileSupport,
  dpiPpiSupportedFileTypes,
  getDpiPpiAcceptValue,
  readDpiPpiMetadata,
  type DpiPpiDensityRecord,
  type DpiPpiResult,
} from "@/lib/dpi-ppi-metadata";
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
  Ruler,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "found" | "missing" | "error" | "locked";

const acceptValue = getDpiPpiAcceptValue();
const maxFileSize = 100 * 1024 * 1024;
const toolSlug = "dpi-ppi-metadata-checker";

export function DpiPpiMetadataCheckerTool() {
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
  const [result, setResult] = useState<DpiPpiResult | null>(null);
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

      if (!detectDpiPpiFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, TIFF, or JPEG image file.");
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
        const metadata = await readDpiPpiMetadata(file);

        if (!metadata.hasDensityMetadata) {
          setResult(metadata);
          setState("missing");
          setMessage(
            "No readable DPI/PPI density metadata was found. The image still has pixel dimensions, but it may be untagged or rely on a default print/export setting."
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
          setMessage("DPI/PPI metadata was found. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "DPI/PPI metadata was found. Upgrade to view more results."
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

        setResult(metadata);
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be checked for DPI/PPI metadata."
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
    const primary = result.densityRecords.find(
      (record) => typeof record.xPpi === "number"
    );

    return [
      { label: "File type", value: result.fileTypeLabel },
      {
        label: "Pixel size",
        value:
          result.width && result.height
            ? `${result.width} x ${result.height} px`
            : "Not available",
      },
      {
        label: "Primary PPI",
        value:
          primary?.xPpi && primary?.yPpi
            ? `${formatNumber(primary.xPpi)} x ${formatNumber(primary.yPpi)}`
            : "Not set",
      },
      {
        label: "Density records",
        value: String(result.densityRecords.length),
      },
    ];
  }, [result]);

  const copySummary = async () => {
    if (!result) return;

    const density = result.densityRecords
      .map(
        (record) =>
          `${record.source}: ${formatRecordDensity(record)} (${record.note})`
      )
      .join("\n");
    const printSizes = result.printSizes
      .map(
        (size) =>
          `${size.label}: ${formatNumber(size.widthInches)} x ${formatNumber(
            size.heightInches
          )} in`
      )
      .join("\n");

    await navigator.clipboard.writeText(
      [
        `File: ${result.fileName}`,
        `Type: ${result.fileTypeLabel}`,
        `Pixels: ${
          result.width && result.height
            ? `${result.width} x ${result.height}`
            : "Not available"
        }`,
        density ? `Density metadata:\n${density}` : "Density metadata: none",
        printSizes ? `Print sizes:\n${printSizes}` : "",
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
          ariaLabel="Select an image for DPI/PPI metadata checking"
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
              JPG, JPEG, PNG, WebP, TIFF, and TIF files up to 100 MB.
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
            Images are read locally in the browser for this DPI/PPI check.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Ruler className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">DPI/PPI result</h2>
              <p className="text-sm text-muted-foreground">
                Pixel size, embedded density metadata, and print-size estimates.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Checking density metadata"
                text="Reading image headers for JFIF, EXIF/TIFF resolution tags, PNG pHYs, and WebP EXIF records."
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
                result={result}
                resultStats={resultStats}
                tone="missing"
                message={message || undefined}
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
                text={
                  message || "Sign in or upgrade to view this DPI/PPI result."
                }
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
        DPI/PPI metadata can come from different image containers. This checker
        reads density tags where the selected file format stores them.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-6">
        {dpiPpiSupportedFileTypes.map((fileType) => (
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
  result: DpiPpiResult;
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
        title={
          tone === "success"
            ? "DPI/PPI metadata found"
            : "No DPI/PPI metadata found"
        }
        text={
          message ||
          `${result.fileName} has ${result.densityRecords.length} density metadata record(s).`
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

      {result.densityRecords.length > 0 ? (
        <div className="space-y-3">
          {result.densityRecords.map((record) => (
            <DensityRecordView
              key={`${record.source}-${record.x}-${record.y}`}
              record={record}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-md border bg-muted/20 p-3 text-sm text-muted-foreground">
          Pixel dimensions alone do not set print DPI/PPI. A 3000 px wide image
          can print 10 inches wide at 300 PPI or 20 inches wide at 150 PPI.
        </div>
      )}

      {result.printSizes.length > 0 ? (
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="font-medium">Print-size estimates</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {result.printSizes.map((size) => (
              <div
                key={size.label}
                className="rounded-md border bg-background p-3"
              >
                <div className="text-xs font-medium uppercase text-muted-foreground">
                  {size.label}
                </div>
                <div className="mt-1 font-mono text-sm">
                  {formatNumber(size.widthInches)} x{" "}
                  {formatNumber(size.heightInches)} in
                </div>
              </div>
            ))}
          </div>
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
        {copied ? "Copied" : "Copy DPI/PPI summary"}
      </Button>
    </div>
  );
}

function DensityRecordView({ record }: { record: DpiPpiDensityRecord }) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-medium">{record.source}</div>
        <span className="rounded-md border bg-background px-2 py-1 text-xs font-medium text-muted-foreground">
          {record.unitLabel}
        </span>
      </div>
      <dl className="mt-3 grid gap-2 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium uppercase text-muted-foreground">
            Raw X/Y
          </dt>
          <dd className="mt-1 font-mono text-sm">
            {formatNumber(record.x)} x {formatNumber(record.y)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-muted-foreground">
            Converted PPI
          </dt>
          <dd className="mt-1 font-mono text-sm">
            {formatRecordDensity(record)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase text-muted-foreground">
            Meaning
          </dt>
          <dd className="mt-1 text-sm text-muted-foreground">{record.note}</dd>
        </div>
      </dl>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select a supported image to check whether it stores DPI/PPI metadata for
      print or export workflows.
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

function formatRecordDensity(record: DpiPpiDensityRecord) {
  if (record.xPpi && record.yPpi) {
    return `${formatNumber(record.xPpi)} x ${formatNumber(record.yPpi)} PPI`;
  }

  return "Not absolute DPI/PPI";
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
