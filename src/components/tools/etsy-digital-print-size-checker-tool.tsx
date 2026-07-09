"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeEtsyDigitalPrintDimensions,
  analyzeEtsyPdfFile,
  analyzeEtsyZipFile,
  detectEtsyDigitalPrintFileSupport,
  etsyDigitalPrintToolSlug,
  etsyInstantDownloadMaxFiles,
  formatEtsyDigitalPrintRatioStatus,
  getEtsyDigitalPrintAcceptValue,
  getEtsyOverallStatusLabel,
  getEtsyPrintStatusLabel,
  type EtsyDigitalPrintAnalysis,
  type EtsyFileStatus,
  type EtsyPdfAnalysis,
  type EtsyZipAnalysis,
} from "@/lib/etsy-digital-print-size-checker";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  FileImage,
  FileText,
  Loader2,
  Lock,
  Ruler,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

type ToolState = "error" | "idle" | "locked" | "reading" | "ready";

type DecodedImage = {
  close?: () => void;
  height: number;
  previewUrl: string;
  width: number;
};

type EtsyResult =
  | { kind: "image"; value: EtsyDigitalPrintAnalysis }
  | { kind: "manual"; value: EtsyDigitalPrintAnalysis }
  | { kind: "pdf"; value: EtsyPdfAnalysis }
  | { kind: "zip"; value: EtsyZipAnalysis };

const acceptValue = getEtsyDigitalPrintAcceptValue();
const maxProcessingFileSize = 100 * 1024 * 1024;
const maxPixels = 60_000_000;

export function EtsyDigitalPrintSizeCheckerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<EtsyResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [manualWidth, setManualWidth] = useState("");
  const [manualHeight, setManualHeight] = useState("");
  const [copied, setCopied] = useState(false);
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
  } = useToolAccess(etsyDigitalPrintToolSlug);

  const resetPreview = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
  }, []);

  const resetResult = useCallback(() => {
    resetPreview();
    setResult(null);
    setCopied(false);
  }, [resetPreview]);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const ensureAccessAndRecord = useCallback(
    async (lockedMessage: string) => {
      const accessSnapshot = await fetchToolAccessStatus();
      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return false;
      }
      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage(lockedMessage);
        setShowLoginRequiredModal(true);
        return false;
      }
      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "Etsy print size result is ready. Upgrade to keep checking files."
        );
        setShowPaymentRequiredModal(true);
        return false;
      }
      const recordedUse = await recordToolUse();
      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return false;
      }
      return true;
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const checkFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);

      const support = detectEtsyDigitalPrintFileSupport(file);
      if (!support.isSupported) {
        setState("error");
        setMessage(
          support.isEmpty
            ? "Choose a non-empty Etsy delivery file."
            : "Choose a JPG, PNG, WebP, AVIF, PDF, or ZIP file."
        );
        return;
      }
      if (file.size > maxProcessingFileSize) {
        setState("error");
        setMessage("Choose a file up to 100 MB for local browser analysis.");
        return;
      }

      try {
        if (support.isImage) {
          const decoded = await decodeImage(file);
          decoded.close?.();
          if (decoded.width * decoded.height > maxPixels) {
            URL.revokeObjectURL(decoded.previewUrl);
            setState("error");
            setMessage(
              "Choose an image up to 60 megapixels for local checking."
            );
            return;
          }
          const analysis = analyzeEtsyDigitalPrintDimensions({
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type || support.extension,
            height: decoded.height,
            sourceKind: "image",
            width: decoded.width,
          });
          if (!analysis) {
            URL.revokeObjectURL(decoded.previewUrl);
            setState("error");
            setMessage("This image decoded without readable pixel dimensions.");
            return;
          }
          if (
            !(await ensureAccessAndRecord(
              "Etsy print size result is ready. Sign in to view it."
            ))
          ) {
            URL.revokeObjectURL(decoded.previewUrl);
            return;
          }
          previewUrlRef.current = decoded.previewUrl;
          setPreviewUrl(decoded.previewUrl);
          setResult({ kind: "image", value: analysis });
          setState("ready");
          return;
        }

        const bytes = await file.arrayBuffer();
        if (support.isPdf) {
          const analysis = await analyzeEtsyPdfFile({
            bytes,
            name: file.name,
            size: file.size,
          });
          if (
            !(await ensureAccessAndRecord(
              "PDF page-size result is ready. Sign in to view it."
            ))
          ) {
            return;
          }
          setResult({ kind: "pdf", value: analysis });
          setState("ready");
          return;
        }

        const analysis = analyzeEtsyZipFile({
          bytes,
          name: file.name,
          size: file.size,
        });
        if (
          !(await ensureAccessAndRecord(
            "ZIP delivery check is ready. Sign in to view it."
          ))
        ) {
          return;
        }
        setResult({ kind: "zip", value: analysis });
        setState("ready");
      } catch (error) {
        console.error(error);
        resetPreview();
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This file could not be checked locally."
        );
      }
    },
    [ensureAccessAndRecord, resetPreview, resetResult, setPaymentNotice]
  );

  const checkManualDimensions = async () => {
    setPaymentNotice(null);
    resetResult();
    setMessage(null);
    const width = Number(manualWidth);
    const height = Number(manualHeight);
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0
    ) {
      setState("error");
      setMessage("Enter positive whole-pixel width and height values.");
      return;
    }
    const analysis = analyzeEtsyDigitalPrintDimensions({
      height,
      sourceKind: "manual",
      width,
    });
    if (!analysis) {
      setState("error");
      setMessage("Enter valid pixel dimensions.");
      return;
    }
    setState("reading");
    if (
      !(await ensureAccessAndRecord(
        "Manual print-size result is ready. Sign in to view it."
      ))
    ) {
      return;
    }
    setResult({ kind: "manual", value: analysis });
    setState("ready");
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void checkFile(file);
  };

  const copyText = useMemo(() => result?.value.copyText ?? "", [result]);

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
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(360px,1.05fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an Etsy digital print file to check"
              className="min-h-72 rounded-lg p-5"
              disabled={state === "reading"}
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
                    Drop one Etsy delivery file here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    JPG, PNG, WebP, AVIF, PDF, or ZIP up to 100 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={state === "reading"}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    Choose file
                  </Button>
                  {state !== "idle" ? (
                    <Button type="button" variant="outline" onClick={resetTool}>
                      Reset
                    </Button>
                  ) : null}
                </div>
              </div>
            </ToolUploadDropZone>

            <div className="rounded-lg border bg-muted/20 p-4">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4" />
                <p className="font-medium">Or check pixel dimensions</p>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <NumberInput
                  label="Width px"
                  value={manualWidth}
                  onChange={setManualWidth}
                />
                <NumberInput
                  label="Height px"
                  value={manualHeight}
                  onChange={setManualHeight}
                />
                <div className="flex items-end">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => void checkManualDimensions()}
                    disabled={state === "reading"}
                  >
                    Check
                  </Button>
                </div>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Manual mode checks print ratios and PPI only. Upload the actual
                file when you also need Etsy's 20 MB instant-download check.
              </p>
            </div>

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
                title="Could not check this file"
                text={message || "Try a supported Etsy delivery file."}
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
                previewUrl={previewUrl}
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
  previewUrl,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  previewUrl: string | null;
  result: EtsyResult;
}) {
  const status = getResultStatus(result);
  const success = status === "pass";

  return (
    <div className="space-y-5">
      <div
        className={`rounded-lg border p-4 ${
          success
            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
            : status === "warn"
            ? "border-amber-200 bg-amber-50 text-amber-950"
            : "border-red-200 bg-red-50 text-red-950"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              {success ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
              {getEtsyOverallStatusLabel(status)}
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {getResultSummaryValue(result)}
            </p>
            <p className="mt-1 text-sm">{getResultSummaryText(result)}</p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full Etsy print size result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      {previewUrl ? (
        <div className="overflow-hidden rounded-lg border bg-muted/20">
          {/* eslint-disable-next-line @next/next/no-img-element -- Blob URLs from user-selected images cannot be optimized by next/image. */}
          <img
            src={previewUrl}
            alt="Uploaded Etsy printable artwork preview"
            className="max-h-72 w-full object-contain"
          />
        </div>
      ) : null}

      {result.kind === "image" || result.kind === "manual" ? (
        <ImageDimensionResult analysis={result.value} />
      ) : null}
      {result.kind === "pdf" ? <PdfResult analysis={result.value} /> : null}
      {result.kind === "zip" ? <ZipResult analysis={result.value} /> : null}
    </div>
  );
}

function ImageDimensionResult({
  analysis,
}: {
  analysis: EtsyDigitalPrintAnalysis;
}) {
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-3">
        <Metric
          label="Dimensions"
          value={`${analysis.width.toLocaleString(
            "en-US"
          )} x ${analysis.height.toLocaleString("en-US")}`}
          status={analysis.overallStatus}
        />
        <Metric
          label="Aspect"
          value={analysis.aspectRatio}
          status={analysis.overallStatus}
        />
        <Metric
          label="File"
          value={analysis.fileSizeLabel}
          status={analysis.fileStatus}
        />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Best print-size matches</p>
        <div className="mt-3 space-y-2">
          {(analysis.bestMatches.length > 0
            ? analysis.bestMatches
            : analysis.printChecks.slice(0, 4)
          ).map((check) => (
            <div
              key={check.targetLabel}
              className="rounded-md border bg-background p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{check.targetLabel}</p>
                <span className="rounded-full bg-muted px-2 py-1 text-xs font-medium">
                  {getEtsyPrintStatusLabel(check.ppiStatus)}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {check.effectivePpi.toFixed(1)} effective PPI,{" "}
                {formatEtsyDigitalPrintRatioStatus(check.ratioStatus)} ratio,{" "}
                {check.ratioDeltaPercent.toFixed(2)}% ratio delta.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {check.fitAdvice}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Etsy delivery check</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="File name" value={analysis.fileName} />
          <DetailRow label="File type" value={analysis.fileType} />
          <DetailRow
            label="File-size status"
            value={analysis.fileStatusMessage}
          />
          <DetailRow
            label="Upload file limit"
            value={`Up to ${etsyInstantDownloadMaxFiles} files, 20 MB each.`}
          />
          <DetailRow label="Summary" value={analysis.summary} />
        </dl>
      </div>
    </>
  );
}

function PdfResult({ analysis }: { analysis: EtsyPdfAnalysis }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4" />
        <p className="font-medium">PDF page sizes</p>
      </div>
      <dl className="mt-3 divide-y rounded-md border bg-background">
        <DetailRow label="File name" value={analysis.fileName} />
        <DetailRow label="File size" value={analysis.fileSizeLabel} />
        <DetailRow
          label="File-size status"
          value={analysis.fileStatusMessage}
        />
        <DetailRow label="Pages" value={`${analysis.pageCount}`} />
        {analysis.pages.slice(0, 8).map((page) => (
          <DetailRow
            key={page.index}
            label={`Page ${page.index}`}
            value={`${page.widthIn} x ${page.heightIn} in (${page.widthPt} x ${page.heightPt} pt), ratio ${page.aspectRatio}`}
          />
        ))}
        <DetailRow label="Note" value={analysis.summary} />
      </dl>
    </div>
  );
}

function ZipResult({ analysis }: { analysis: EtsyZipAnalysis }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <div className="flex items-center gap-2">
        <Archive className="h-4 w-4" />
        <p className="font-medium">ZIP delivery contents</p>
      </div>
      <dl className="mt-3 divide-y rounded-md border bg-background">
        <DetailRow label="File name" value={analysis.fileName} />
        <DetailRow label="ZIP size" value={analysis.fileSizeLabel} />
        <DetailRow
          label="File-size status"
          value={analysis.fileStatusMessage}
        />
        <DetailRow label="Entries" value={`${analysis.entryCount}`} />
        <DetailRow
          label="Unsupported entries"
          value={`${analysis.unsupportedEntries.length}`}
        />
        <DetailRow label="Largest entry" value={analysis.largestEntryLabel} />
        {analysis.visibleEntries.slice(0, 8).map((entry) => (
          <DetailRow
            key={entry.name}
            label={entry.name}
            value={`${entry.sizeLabel}, ${
              entry.supported ? "delivery-friendly" : "review extension"
            }`}
          />
        ))}
      </dl>
    </div>
  );
}

function NumberInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className="h-10 w-full rounded-md border bg-background px-3"
        inputMode="numeric"
        min={1}
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Metric({
  label,
  status,
  value,
}: {
  label: string;
  status: EtsyFileStatus;
  value: string;
}) {
  const tone =
    status === "pass"
      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
      : status === "warn"
      ? "border-amber-200 bg-amber-50 text-amber-950"
      : "border-red-200 bg-red-50 text-red-950";

  return (
    <div className={`rounded-lg border p-3 ${tone}`}>
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[150px_1fr]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<Ruler className="h-5 w-5" />}
      title="No Etsy file checked"
      text="Choose a printable file or enter pixel dimensions to check common print sizes, PPI, ratios, and Etsy delivery limits."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Checking locally"
      text="The file is read in your browser for dimensions, PDF page size, ZIP contents, and Etsy delivery checks."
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
      <div className="rounded-full border bg-background p-3">{icon}</div>
      <p className="mt-4 font-semibold">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        {text}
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
  tone?: "error" | "info";
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-red-200 bg-red-50 text-red-950"
          : "border-border bg-muted/20"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImage(file: File): Promise<DecodedImage> {
  const imageUrl = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = "async";
  image.src = imageUrl;
  await image.decode();

  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) {
    URL.revokeObjectURL(imageUrl);
    throw new Error("This image has no readable width or height.");
  }

  return { height, previewUrl: imageUrl, width };
}

function getResultStatus(result: EtsyResult): EtsyFileStatus {
  if (result.kind === "image" || result.kind === "manual") {
    return result.value.overallStatus;
  }
  return result.value.fileStatus;
}

function getResultSummaryValue(result: EtsyResult) {
  if (result.kind === "image" || result.kind === "manual") {
    return `${result.value.width.toLocaleString(
      "en-US"
    )} x ${result.value.height.toLocaleString("en-US")} px`;
  }
  if (result.kind === "pdf") return `${result.value.pageCount} page(s)`;
  return `${result.value.entryCount} ZIP entries`;
}

function getResultSummaryText(result: EtsyResult) {
  if (result.kind === "image" || result.kind === "manual") {
    return result.value.summary;
  }
  return result.value.summary;
}
