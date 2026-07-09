"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeVisaPhotoFileSize,
  buildVisaPhotoCopyText,
  createCustomVisaPhotoPreset,
  detectVisaPhotoFileSupport,
  getVisaPhotoAcceptValue,
  getVisaPhotoPresetById,
  getVisaPhotoRepairRecommendations,
  getVisaPhotoStatusLabel,
  visaPhotoPresets,
  visaPhotoSupportedFileTypes,
  visaPhotoToolSlug,
  type VisaPhotoAnalysis,
  type VisaPhotoPreset,
} from "@/lib/visa-photo-file-size-checker";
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
  SlidersHorizontal,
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

type DecodedImage = {
  close?: () => void;
  height: number;
  width: number;
};

type CheckedFile = {
  file: File;
  previewUrl: string;
};

const acceptValue = getVisaPhotoAcceptValue();
const maxFileSize = 25 * 1024 * 1024;

export function VisaPhotoFileSizeCheckerTool() {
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
  } = useToolAccess(visaPhotoToolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [checkedFile, setCheckedFile] = useState<CheckedFile | null>(null);
  const [analysis, setAnalysis] = useState<VisaPhotoAnalysis | null>(null);
  const [presetId, setPresetId] = useState(visaPhotoPresets[0].id);
  const [customMinKb, setCustomMinKb] = useState("");
  const [customMaxKb, setCustomMaxKb] = useState("240");
  const [customMinWidth, setCustomMinWidth] = useState("");
  const [customMaxWidth, setCustomMaxWidth] = useState("");
  const [customMinHeight, setCustomMinHeight] = useState("");
  const [customMaxHeight, setCustomMaxHeight] = useState("");
  const [customFormats, setCustomFormats] = useState("jpg,jpeg");
  const [customShape, setCustomShape] = useState<
    "none" | "portrait" | "square"
  >("square");
  const [copied, setCopied] = useState(false);

  const selectedPreset = useMemo(() => {
    if (presetId !== "custom") {
      return getVisaPhotoPresetById(presetId) ?? visaPhotoPresets[0];
    }

    return createCustomVisaPhotoPreset({
      allowedFormats: customFormats,
      maxHeight: toNumber(customMaxHeight),
      maxKb: toNumber(customMaxKb),
      maxWidth: toNumber(customMaxWidth),
      minHeight: toNumber(customMinHeight),
      minKb: toNumber(customMinKb),
      minWidth: toNumber(customMinWidth),
      requirePortrait: customShape === "portrait",
      requireSquare: customShape === "square",
    });
  }, [
    customFormats,
    customMaxHeight,
    customMaxKb,
    customMaxWidth,
    customMinHeight,
    customMinKb,
    customMinWidth,
    customShape,
    presetId,
  ]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const resetResult = useCallback(() => {
    setCheckedFile((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    previewUrlRef.current = null;
    setAnalysis(null);
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const runAnalysis = useCallback(
    async (nextFile: CheckedFile, preset: VisaPhotoPreset = selectedPreset) => {
      setPaymentNotice(null);
      setMessage(null);
      setCopied(false);
      setState("reading");

      try {
        const decoded = await decodeImage(nextFile.file);
        decoded.close?.();
        const nextAnalysis = analyzeVisaPhotoFileSize(preset, {
          fileName: nextFile.file.name,
          fileSize: nextFile.file.size,
          fileType: nextFile.file.type,
          height: decoded.height,
          width: decoded.width,
        });

        if (!nextAnalysis) {
          setState("error");
          setMessage("This image decoded without readable pixel dimensions.");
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
          setMessage(
            "Visa photo file size results are ready. Sign in to view the full report."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Visa photo file size results are ready. Upgrade to view more reports."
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
            : "This image could not be decoded for visa photo checking."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      selectedPreset,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const checkFile = useCallback(
    async (file: File) => {
      resetResult();
      setMessage(null);
      setCopied(false);

      const support = detectVisaPhotoFileSupport(file);
      if (!support.isSupported) {
        setState("error");
        setMessage(
          support.isEmpty
            ? "Choose a non-empty image file."
            : "Choose a JPG, JPEG, PNG, WebP, or AVIF image file."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 25 MB.");
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlRef.current = previewUrl;
      const nextFile = { file, previewUrl };
      setCheckedFile(nextFile);
      await runAnalysis(nextFile);
    },
    [resetResult, runAnalysis]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void checkFile(file);
  };

  const rerunWithCurrentPreset = () => {
    if (checkedFile) void runAnalysis(checkedFile, selectedPreset);
  };

  const copyText = useMemo(() => buildVisaPhotoCopyText(analysis), [analysis]);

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
        <PresetPicker value={presetId} onChange={setPresetId} />

        {presetId === "custom" ? (
          <CustomRulePanel
            customFormats={customFormats}
            customMaxHeight={customMaxHeight}
            customMaxKb={customMaxKb}
            customMaxWidth={customMaxWidth}
            customMinHeight={customMinHeight}
            customMinKb={customMinKb}
            customMinWidth={customMinWidth}
            customShape={customShape}
            onCustomFormatsChange={setCustomFormats}
            onCustomMaxHeightChange={setCustomMaxHeight}
            onCustomMaxKbChange={setCustomMaxKb}
            onCustomMaxWidthChange={setCustomMaxWidth}
            onCustomMinHeightChange={setCustomMinHeight}
            onCustomMinKbChange={setCustomMinKb}
            onCustomMinWidthChange={setCustomMinWidth}
            onCustomShapeChange={setCustomShape}
          />
        ) : null}

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,1.08fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select a visa photo for file size checking"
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
                    Drop one visa photo here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    JPG, PNG, WebP, or AVIF up to 25 MB. The file is checked
                    locally.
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

            <SupportedFileTypes />

            <div className="rounded-lg border bg-background p-4">
              <div className="flex items-center gap-2 font-medium">
                <SlidersHorizontal className="h-4 w-4" />
                Current rule
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedPreset.notes}
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-3"
                disabled={!checkedFile || state === "reading"}
                onClick={rerunWithCurrentPreset}
              >
                Recheck current file
              </Button>
            </div>

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {isProcessingPayment ? (
              <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
                Verifying payment...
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
                text={message || "Sign in or upgrade to view this result."}
              />
            ) : null}
            {state === "ready" && analysis ? (
              <ResultView
                analysis={analysis}
                copied={copied}
                previewUrl={checkedFile?.previewUrl ?? null}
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

function PresetPicker({
  onChange,
  value,
}: {
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <label className="block text-sm font-medium" htmlFor="visa-photo-preset">
        Visa photo preset
      </label>
      <select
        id="visa-photo-preset"
        className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {visaPhotoPresets.map((preset) => (
          <option key={preset.id} value={preset.id}>
            {preset.label}
          </option>
        ))}
        <option value="custom">Custom visa portal rule</option>
      </select>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose a preset or enter the exact KB, format, and pixel limits from
        your application instructions.
      </p>
    </div>
  );
}

function CustomRulePanel({
  customFormats,
  customMaxHeight,
  customMaxKb,
  customMaxWidth,
  customMinHeight,
  customMinKb,
  customMinWidth,
  customShape,
  onCustomFormatsChange,
  onCustomMaxHeightChange,
  onCustomMaxKbChange,
  onCustomMaxWidthChange,
  onCustomMinHeightChange,
  onCustomMinKbChange,
  onCustomMinWidthChange,
  onCustomShapeChange,
}: {
  customFormats: string;
  customMaxHeight: string;
  customMaxKb: string;
  customMaxWidth: string;
  customMinHeight: string;
  customMinKb: string;
  customMinWidth: string;
  customShape: "none" | "portrait" | "square";
  onCustomFormatsChange: (value: string) => void;
  onCustomMaxHeightChange: (value: string) => void;
  onCustomMaxKbChange: (value: string) => void;
  onCustomMaxWidthChange: (value: string) => void;
  onCustomMinHeightChange: (value: string) => void;
  onCustomMinKbChange: (value: string) => void;
  onCustomMinWidthChange: (value: string) => void;
  onCustomShapeChange: (value: "none" | "portrait" | "square") => void;
}) {
  return (
    <div className="mt-4 rounded-lg border bg-background p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField
          label="Minimum KB"
          value={customMinKb}
          onChange={onCustomMinKbChange}
        />
        <NumberField
          label="Maximum KB"
          value={customMaxKb}
          onChange={onCustomMaxKbChange}
        />
        <NumberField
          label="Minimum width"
          value={customMinWidth}
          onChange={onCustomMinWidthChange}
        />
        <NumberField
          label="Minimum height"
          value={customMinHeight}
          onChange={onCustomMinHeightChange}
        />
        <NumberField
          label="Maximum width"
          value={customMaxWidth}
          onChange={onCustomMaxWidthChange}
        />
        <NumberField
          label="Maximum height"
          value={customMaxHeight}
          onChange={onCustomMaxHeightChange}
        />
        <label className="space-y-1 text-sm">
          <span className="font-medium">Allowed formats</span>
          <input
            className="w-full rounded-md border bg-background px-3 py-2"
            value={customFormats}
            onChange={(event) => onCustomFormatsChange(event.target.value)}
            placeholder="jpg,jpeg,png"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Shape</span>
          <select
            className="w-full rounded-md border bg-background px-3 py-2"
            value={customShape}
            onChange={(event) =>
              onCustomShapeChange(
                event.target.value as "none" | "portrait" | "square"
              )
            }
          >
            <option value="square">Square</option>
            <option value="portrait">Portrait</option>
            <option value="none">No shape rule</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function NumberField({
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
        className="w-full rounded-md border bg-background px-3 py-2"
        inputMode="decimal"
        min="0"
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ResultView({
  analysis,
  copied,
  onCopyAll,
  previewUrl,
}: {
  analysis: VisaPhotoAnalysis;
  copied: boolean;
  onCopyAll: () => void;
  previewUrl: string | null;
}) {
  const repairRecommendations = getVisaPhotoRepairRecommendations(analysis);

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Visa photo file size result
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {getVisaPhotoStatusLabel(analysis.overallStatus)}
            </p>
            <p className="mt-1 text-sm">{analysis.summary}</p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full visa photo file size result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      {repairRecommendations.length > 0 ? (
        <ToolRepairRecommendations
          recommendations={repairRecommendations}
          title="Need to fix this visa photo?"
        />
      ) : null}

      {previewUrl ? (
        <div className="overflow-hidden rounded-lg border">
          <div className="flex min-h-64 items-center justify-center bg-muted/25 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview from a user-selected file */}
            <img
              src={previewUrl}
              alt={`Preview of ${analysis.fileName}`}
              className="max-h-[360px] max-w-full object-contain shadow-sm"
            />
          </div>
          <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
            Preview uses the selected local image; the file is not uploaded.
          </div>
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <Metric label="File size" value={analysis.fileSizeLabel} />
        <Metric
          label="Dimensions"
          value={`${analysis.width.toLocaleString(
            "en-US"
          )} x ${analysis.height.toLocaleString("en-US")} px`}
        />
        <Metric label="Aspect ratio" value={analysis.aspectRatio} />
        <Metric label="Format" value={analysis.formatLabel} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Detailed checks</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="Preset" value={analysis.preset.label} />
          <DetailRow label="File" value={analysis.fileName} />
          <DetailRow
            label="Decimal KB"
            value={`${analysis.decimalKb.toFixed(1)} KB`}
          />
          <DetailRow
            label="Binary KiB"
            value={`${(analysis.byteSize / 1024).toFixed(1)} KiB`}
          />
          {analysis.checks.map((check) => (
            <DetailRow
              key={check.label}
              label={check.label}
              value={`${getVisaPhotoStatusLabel(check.status)} - ${
                check.measured
              } (requires ${check.required})`}
            />
          ))}
        </dl>
      </div>
    </div>
  );
}

function SupportedFileTypes() {
  return (
    <div className="grid gap-2 sm:grid-cols-4">
      {visaPhotoSupportedFileTypes.map((fileType) => (
        <div
          key={fileType.extension}
          className="rounded-md border bg-background p-3"
        >
          <div className="font-mono text-sm font-semibold">
            {fileType.extension}
          </div>
          <div className="text-xs text-muted-foreground">{fileType.label}</div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<ImageIcon className="h-5 w-5" />}
      title="Check a visa photo file"
      text="Choose a preset and upload an image to compare file size, format, pixel dimensions, aspect ratio, and orientation rules."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Checking visa photo"
      text="Decoding the selected image locally and comparing it with the selected visa photo rule."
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
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{icon}</div>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <div className="text-xs uppercase tracking-normal text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 break-words font-semibold">{value}</div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[150px_minmax(0,1fr)]">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

function StatusNote({
  children,
  icon,
}: {
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border bg-background px-3 py-2 text-sm text-muted-foreground">
      <span className="mt-0.5">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

function toNumber(value: string) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      close: () => bitmap.close(),
      height: bitmap.height,
      width: bitmap.width,
    };
  }

  const url = URL.createObjectURL(file);
  try {
    return await new Promise<DecodedImage>((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        resolve({
          height: image.naturalHeight || image.height,
          width: image.naturalWidth || image.width,
        });
      };
      image.onerror = () =>
        reject(new Error("This image could not be decoded by the browser."));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
