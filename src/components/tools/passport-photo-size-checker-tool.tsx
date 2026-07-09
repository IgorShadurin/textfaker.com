"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolRepairRecommendations } from "@/components/tools/tool-repair-recommendations";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzePassportPhotoSize,
  buildPassportPhotoCopyText,
  detectPassportPhotoFileSupport,
  getPassportPhotoAcceptValue,
  getPassportPhotoPresetById,
  getPassportPhotoRepairRecommendations,
  getPassportPhotoStatusLabel,
  parsePassportPhotoDensity,
  passportPhotoPresets,
  passportPhotoSupportedFileTypes,
  passportPhotoToolSlug,
  type PassportPhotoAnalysis,
  type PassportPhotoDensity,
  type PassportPhotoHeadMarker,
} from "@/lib/passport-photo-size-checker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  Ruler,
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

type DecodedImage = {
  close?: () => void;
  height: number;
  width: number;
};

type CheckedFile = {
  bytes: ArrayBuffer;
  file: File;
  previewUrl: string;
};

const acceptValue = getPassportPhotoAcceptValue();
const maxFileSize = 25 * 1024 * 1024;

export function PassportPhotoSizeCheckerTool() {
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
  } = useToolAccess(passportPhotoToolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [checkedFile, setCheckedFile] = useState<CheckedFile | null>(null);
  const [analysis, setAnalysis] = useState<PassportPhotoAnalysis | null>(null);
  const [presetId, setPresetId] = useState(passportPhotoPresets[0].id);
  const [crownY, setCrownY] = useState("");
  const [chinY, setChinY] = useState("");
  const [copied, setCopied] = useState(false);

  const selectedPreset =
    getPassportPhotoPresetById(presetId) ?? passportPhotoPresets[0];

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
    setCrownY("");
    setChinY("");
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const buildMarker = useCallback((): PassportPhotoHeadMarker | undefined => {
    const crown = Number(crownY);
    const chin = Number(chinY);
    if (!Number.isFinite(crown) || !Number.isFinite(chin)) return undefined;
    if (crown < 0 || chin < 0 || crown === chin) return undefined;
    return { crownY: crown, chinY: chin };
  }, [chinY, crownY]);

  const runAnalysis = useCallback(
    async (nextFile: CheckedFile, marker = buildMarker()) => {
      setPaymentNotice(null);
      setMessage(null);
      setCopied(false);
      setState("reading");

      try {
        const decoded = await decodeImage(nextFile.file);
        decoded.close?.();
        const density = parsePassportPhotoDensity(nextFile.bytes);
        const nextAnalysis = analyzePassportPhotoSize(selectedPreset, {
          density,
          fileName: nextFile.file.name,
          fileSize: nextFile.file.size,
          fileType: nextFile.file.type,
          headMarker: marker,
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
            "Passport photo size results are ready. Sign in to view the full report."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Passport photo size results are ready. Upgrade to view more reports."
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
            : "This image could not be decoded for passport photo checking."
        );
      }
    },
    [
      buildMarker,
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

      const support = detectPassportPhotoFileSupport(file);
      if (!support.isSupported) {
        setState("error");
        setMessage(
          support.isEmpty
            ? "Choose a non-empty image file."
            : "Choose a JPG, JPEG, PNG, or WebP image file."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 25 MB.");
        return;
      }

      const bytes = await file.arrayBuffer();
      const previewUrl = URL.createObjectURL(file);
      previewUrlRef.current = previewUrl;
      const nextFile = { bytes, file, previewUrl };
      setCheckedFile(nextFile);
      await runAnalysis(nextFile);
    },
    [resetResult, runAnalysis]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void checkFile(file);
  };

  const rerunWithMarkers = () => {
    if (checkedFile) void runAnalysis(checkedFile, buildMarker());
  };

  const copyText = useMemo(
    () => buildPassportPhotoCopyText(analysis),
    [analysis]
  );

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

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(360px,1.08fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select a passport or visa photo for size checking"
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
                    Drop one passport photo here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    JPG, PNG, or WebP up to 25 MB. The file is checked locally.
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
                <Ruler className="h-4 w-4" />
                Optional head-height markers
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter the vertical pixel position for the top of head and chin
                if you want a deterministic chin-to-crown check.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Top of head Y</span>
                  <input
                    className="w-full rounded-md border bg-background px-3 py-2"
                    inputMode="numeric"
                    min="0"
                    type="number"
                    value={crownY}
                    onChange={(event) => setCrownY(event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Chin Y</span>
                  <input
                    className="w-full rounded-md border bg-background px-3 py-2"
                    inputMode="numeric"
                    min="0"
                    type="number"
                    value={chinY}
                    onChange={(event) => setChinY(event.target.value)}
                  />
                </label>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-3"
                disabled={!checkedFile || state === "reading"}
                onClick={rerunWithMarkers}
              >
                Recheck with markers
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
      <label className="block text-sm font-medium" htmlFor="passport-preset">
        Passport or visa preset
      </label>
      <select
        id="passport-preset"
        className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {passportPhotoPresets.map((preset) => (
          <option key={preset.id} value={preset.id}>
            {preset.label}
          </option>
        ))}
      </select>
      <p className="mt-2 text-sm text-muted-foreground">
        {passportPhotoPresets.find((preset) => preset.id === value)?.notes}
      </p>
    </div>
  );
}

function ResultView({
  analysis,
  copied,
  onCopyAll,
  previewUrl,
}: {
  analysis: PassportPhotoAnalysis;
  copied: boolean;
  onCopyAll: () => void;
  previewUrl: string | null;
}) {
  const repairRecommendations = getPassportPhotoRepairRecommendations(analysis);

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Passport photo size result
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-normal">
              {getPassportPhotoStatusLabel(analysis.overallStatus)}
            </p>
            <p className="mt-1 text-sm">{analysis.summary}</p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full passport photo size result"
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
          title="Need to fix this photo?"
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
        <Metric
          label="Dimensions"
          value={`${analysis.width.toLocaleString(
            "en-US"
          )} x ${analysis.height.toLocaleString("en-US")} px`}
        />
        <Metric label="Aspect ratio" value={analysis.aspectRatio} />
        <Metric label="File size" value={analysis.fileSizeLabel} />
        <Metric label="Head height" value={analysis.headHeightLabel} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Detailed checks</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="Preset" value={analysis.preset.label} />
          <DetailRow label="File" value={analysis.fileName} />
          <DetailRow label="Format" value={analysis.formatLabel} />
          <DetailRow
            label="DPI/PPI metadata"
            value={formatDensity(analysis.density)}
          />
          <DetailRow
            label="Calculated print size"
            value={analysis.printSizeLabel}
          />
          {analysis.checks.map((check) => (
            <DetailRow
              key={check.label}
              label={check.label}
              value={`${getPassportPhotoStatusLabel(check.status)} - ${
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
    <div className="grid gap-2 sm:grid-cols-3">
      {passportPhotoSupportedFileTypes.map((fileType) => (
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
      title="Check a passport photo"
      text="Choose a preset and upload an image to compare measurable size, format, file-size, print-size, and optional head-height rules."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Checking photo size"
      text="Decoding the selected image locally and comparing it with the selected passport or visa preset."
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

function formatDensity(density: PassportPhotoDensity) {
  if (!density.xDpi || !density.yDpi) return "Not found";
  return `${density.xDpi} x ${density.yDpi} DPI/PPI (${density.source})`;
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
