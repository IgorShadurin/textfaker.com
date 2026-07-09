"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createPrintBleedJsonReport,
  createPrintBleedResult,
  defaultPrintBleedSettings,
  formatStatus,
  getPrintBleedAcceptValue,
  getPrintBleedPreset,
  isSupportedPrintBleedFile,
  measureLightBorderFromImageData,
  printBleedPresets,
  type PrintBleedResult,
  type PrintBleedSettings,
  type PrintBleedStatus,
} from "@/lib/print-bleed-border-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";

type DecodedImage = {
  canvas: HTMLCanvasElement;
  height: number;
  width: number;
};

const toolSlug = "print-bleed-border-checker";
const acceptValue = getPrintBleedAcceptValue();
const maxFileSize = 75 * 1024 * 1024;
const maxPixels = 40_000_000;

export function PrintBleedBorderCheckerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const proofUrlRef = useRef<string | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<PrintBleedSettings>(
    defaultPrintBleedSettings
  );
  const [selectedPreset, setSelectedPreset] = useState("business-card-us");
  const [result, setResult] = useState<PrintBleedResult | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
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
  } = useToolAccess(toolSlug);

  const resetResult = useCallback(() => {
    if (proofUrlRef.current) {
      URL.revokeObjectURL(proofUrlRef.current);
      proofUrlRef.current = null;
    }
    setProofUrl(null);
    setResult(null);
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const updateSettings = (next: Partial<PrintBleedSettings>) => {
    setSettings((current) => ({ ...current, ...next }));
  };

  const applyPreset = (slug: string) => {
    setSelectedPreset(slug);
    const preset = getPrintBleedPreset(slug);
    if (!preset) return;
    setSettings((current) => ({
      ...current,
      bleed: preset.bleed,
      height: preset.height,
      safeMargin: preset.safeMargin,
      unit: preset.unit,
      width: preset.width,
    }));
  };

  const checkFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);

      if (!isSupportedPrintBleedFile(file)) {
        setState("error");
        setMessage(
          file.size <= 0
            ? "Choose a non-empty image file."
            : "Choose a PNG, JPG, WebP, GIF, BMP, or AVIF image."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 75 MB.");
        return;
      }

      try {
        const decoded = await decodeImage(file);
        if (decoded.width * decoded.height > maxPixels) {
          setState("error");
          setMessage(
            "Choose an image up to 40 megapixels for browser-local checking."
          );
          return;
        }

        const imageData = decoded.canvas
          .getContext("2d", { willReadFrequently: true })
          ?.getImageData(0, 0, decoded.width, decoded.height);
        if (!imageData) {
          setState("error");
          setMessage("This image decoded without readable pixel data.");
          return;
        }

        const edgePx = measureLightBorderFromImageData(
          imageData,
          settings.borderTolerance
        );
        const nextResult = createPrintBleedResult(
          {
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
            imageHeight: decoded.height,
            imageWidth: decoded.width,
            settings,
          },
          edgePx
        );

        if (!nextResult) {
          setState("error");
          setMessage("This image decoded without usable dimensions.");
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
          setMessage("Bleed report is ready. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }
        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage("Bleed report is ready. Upgrade to keep checking.");
          setShowPaymentRequiredModal(true);
          return;
        }
        const recordedUse = await recordToolUse();
        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        const proofBlob = await createProofPng(decoded.canvas, nextResult);
        const nextProofUrl = URL.createObjectURL(proofBlob);
        proofUrlRef.current = nextProofUrl;
        setProofUrl(nextProofUrl);
        setResult(nextResult);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for print bleed checking."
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
      settings,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void checkFile(file);
  };

  const copyText = useMemo(() => result?.copyText ?? "", [result]);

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

  const downloadJson = () => {
    if (!result) return;
    downloadBlob(
      new Blob([createPrintBleedJsonReport(result)], {
        type: "application/json",
      }),
      getOutputName(result.fileName, "bleed-report", "json")
    );
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(360px,1.05fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image for print bleed border checking"
              className="min-h-72 rounded-lg p-5"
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
                    Drop one print image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, JPG, WebP, GIF, BMP, or AVIF up to 75 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    Choose image
                  </Button>
                  {state !== "idle" ? (
                    <Button type="button" variant="outline" onClick={resetTool}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>
              </div>
            </ToolUploadDropZone>

            <SettingsPanel
              selectedPreset={selectedPreset}
              settings={settings}
              onPresetChange={applyPreset}
              onSettingsChange={updateSettings}
            />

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
                title="Could not check this image"
                text={message || "Try another supported image file."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this report."}
              />
            ) : null}
            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                proofUrl={proofUrl}
                result={result}
                onCopyAll={copyAllResults}
                onDownloadJson={downloadJson}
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

function SettingsPanel({
  onPresetChange,
  onSettingsChange,
  selectedPreset,
  settings,
}: {
  onPresetChange: (slug: string) => void;
  onSettingsChange: (settings: Partial<PrintBleedSettings>) => void;
  selectedPreset: string;
  settings: PrintBleedSettings;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <p className="font-medium">Print setup</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Preset</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3"
            value={selectedPreset}
            onChange={(event) => onPresetChange(event.target.value)}
          >
            {printBleedPresets.map((preset) => (
              <option key={preset.slug} value={preset.slug}>
                {preset.label}
              </option>
            ))}
            <option value="custom">Custom size</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Unit</span>
          <select
            className="h-10 w-full rounded-md border bg-background px-3"
            value={settings.unit}
            onChange={(event) =>
              onSettingsChange({ unit: event.target.value as "in" | "mm" })
            }
          >
            <option value="in">Inches</option>
            <option value="mm">Millimeters</option>
          </select>
        </label>
        <NumberField
          label="Trim width"
          min={0.1}
          step={settings.unit === "in" ? 0.01 : 0.1}
          value={settings.width}
          onChange={(width) => onSettingsChange({ width })}
        />
        <NumberField
          label="Trim height"
          min={0.1}
          step={settings.unit === "in" ? 0.01 : 0.1}
          value={settings.height}
          onChange={(height) => onSettingsChange({ height })}
        />
        <NumberField
          label="Bleed per side"
          min={0}
          step={settings.unit === "in" ? 0.005 : 0.1}
          value={settings.bleed}
          onChange={(bleed) => onSettingsChange({ bleed })}
        />
        <NumberField
          label="Safe margin"
          min={0}
          step={settings.unit === "in" ? 0.005 : 0.1}
          value={settings.safeMargin}
          onChange={(safeMargin) => onSettingsChange({ safeMargin })}
        />
        <NumberField
          label="DPI/PPI basis"
          min={72}
          step={1}
          value={settings.dpi}
          onChange={(dpi) => onSettingsChange({ dpi: Math.round(dpi) })}
        />
        <NumberField
          label="Light-border tolerance"
          min={180}
          max={255}
          step={1}
          value={settings.borderTolerance}
          onChange={(borderTolerance) =>
            onSettingsChange({ borderTolerance: Math.round(borderTolerance) })
          }
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        The DPI/PPI value is a conversion basis for print math. It does not read
        or prove embedded density metadata.
      </p>
    </div>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  label: string;
  max?: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className="h-10 w-full rounded-md border bg-background px-3"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}

function ResultView({
  copied,
  onCopyAll,
  onDownloadJson,
  proofUrl,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  onDownloadJson: () => void;
  proofUrl: string | null;
  result: PrintBleedResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Bleed report ready
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {formatStatus(result.overallStatus)}
            </p>
            <p className="mt-1 text-sm">
              Expected canvas{" "}
              {result.expectedFullBleedWidthPx.toLocaleString("en-US")} x{" "}
              {result.expectedFullBleedHeightPx.toLocaleString("en-US")} px.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full print bleed result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Metric label="Bleed canvas" status={result.bleedStatus} />
        <Metric
          label="Aspect delta"
          value={`${result.aspectDeltaPercent.toFixed(2)}%`}
          status={result.aspectDeltaPercent <= 1 ? "pass" : "fail"}
        />
        <Metric
          label="Edge border"
          value={`${Math.max(
            result.border.edgePx.top,
            result.border.edgePx.right,
            result.border.edgePx.bottom,
            result.border.edgePx.left
          ).toLocaleString("en-US")} px`}
          status={result.border.unevennessPx > 4 ? "warning" : "pass"}
        />
      </div>

      {result.issues.length > 0 ? (
        <div className="rounded-lg border bg-muted/20 p-3">
          <p className="font-medium">Validation messages</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {result.issues.map((issue) => (
              <li key={issue.code} className="flex gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                <span>{issue.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Measured boxes</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow
            label="Source size"
            value={`${result.imageWidth.toLocaleString(
              "en-US"
            )} x ${result.imageHeight.toLocaleString("en-US")} px`}
          />
          <DetailRow
            label="Trim size"
            value={`${result.printWidth} x ${result.printHeight}`}
          />
          <DetailRow label="DPI/PPI basis" value={`${result.settings.dpi}`} />
          <DetailRow
            label="Bleed per side"
            value={`${result.bleedPx.toLocaleString("en-US")} px`}
          />
          <DetailRow
            label="Safe margin"
            value={`${result.safeMarginPx.toLocaleString("en-US")} px`}
          />
          <DetailRow
            label="Trim box"
            value={`x ${result.trimBox.x.toLocaleString(
              "en-US"
            )}, y ${result.trimBox.y.toLocaleString(
              "en-US"
            )}, ${result.trimBox.width.toLocaleString(
              "en-US"
            )} x ${result.trimBox.height.toLocaleString("en-US")} px`}
          />
          <DetailRow
            label="Safe zone box"
            value={`x ${result.safeZoneBox.x.toLocaleString(
              "en-US"
            )}, y ${result.safeZoneBox.y.toLocaleString(
              "en-US"
            )}, ${result.safeZoneBox.width.toLocaleString(
              "en-US"
            )} x ${result.safeZoneBox.height.toLocaleString("en-US")} px`}
          />
          <DetailRow
            label="Likely light border"
            value={`top ${result.border.edgePx.top}px, right ${result.border.edgePx.right}px, bottom ${result.border.edgePx.bottom}px, left ${result.border.edgePx.left}px`}
          />
        </dl>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={onDownloadJson}>
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
        {proofUrl ? (
          <Button type="button" variant="outline" asChild>
            <a
              href={proofUrl}
              download={getOutputName(result.fileName, "bleed-proof", "png")}
              rel="nofollow noopener noreferrer"
            >
              <Download className="mr-2 h-4 w-4" />
              Download proof PNG
            </a>
          </Button>
        ) : null}
      </div>

      {proofUrl ? (
        <div className="overflow-hidden rounded-lg border">
          {/* eslint-disable-next-line @next/next/no-img-element -- local proof Blob from the selected image */}
          <img
            src={proofUrl}
            alt={`Print bleed proof overlay for ${result.fileName}`}
            className="max-h-[420px] w-full bg-muted/25 object-contain"
            data-upload-no-click
          />
        </div>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  status,
  value,
}: {
  label: string;
  status: PrintBleedStatus;
  value?: string;
}) {
  return (
    <div className="rounded-md border bg-background p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold">
        {value ?? formatStatus(status)}
      </p>
      <p className="text-xs text-muted-foreground">{formatStatus(status)}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[150px_1fr]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<FileImage className="h-5 w-5" />}
      title="Upload a print image"
      text="The report will show bleed canvas size, trim and safe-zone boxes, edge-border measurements, and downloads."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Checking bleed setup"
      text="The image is being decoded and measured locally in your browser."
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
      <div className="rounded-full bg-background p-3 text-muted-foreground">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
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
      className={
        tone === "error"
          ? "flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          : "flex gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImage(file: File): Promise<DecodedImage> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available in this browser.");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return { canvas, width: canvas.width, height: canvas.height };
}

async function createProofPng(
  source: HTMLCanvasElement,
  result: PrintBleedResult
) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available in this browser.");
  context.drawImage(source, 0, 0);
  drawBox(context, result.trimBox, "#ef4444", 4);
  drawBox(context, result.safeZoneBox, "#10b981", 4);
  drawBox(
    context,
    { x: 0, y: 0, width: source.width, height: source.height },
    "#2563eb",
    4
  );
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to create proof PNG."));
    }, "image/png");
  });
}

function drawBox(
  context: CanvasRenderingContext2D,
  box: { height: number; width: number; x: number; y: number },
  color: string,
  lineWidth: number
) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.setLineDash([18, 10]);
  context.strokeRect(box.x, box.y, box.width, box.height);
  context.restore();
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "nofollow noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getOutputName(fileName: string, suffix: string, extension: string) {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-");
  return `${base || "print-image"}-${suffix}.${extension}`;
}
