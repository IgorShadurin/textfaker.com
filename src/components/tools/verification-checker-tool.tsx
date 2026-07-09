"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  analyzeVerificationInput,
  getVerificationToolChecks,
  getVerificationToolSpec,
  type VerificationAnalysis,
  type VerificationInput,
} from "@/lib/verification-checker";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  FileCheck2,
  FileText,
  Info,
  Link as LinkIcon,
  Loader2,
  Lock,
  RotateCcw,
  UploadCloud,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

type ToolState = "error" | "idle" | "locked" | "ready" | "working";

type VerificationCheckerToolProps = {
  toolSlug: string;
};

export function VerificationCheckerTool({
  toolSlug,
}: VerificationCheckerToolProps) {
  const spec = getVerificationToolSpec(toolSlug);
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [fileName, setFileName] = useState("");
  const [fileSizeMb, setFileSizeMb] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [pageCount, setPageCount] = useState("");
  const [dpi, setDpi] = useState("");
  const [durationSeconds, setDurationSeconds] = useState("");
  const [bitrateKbps, setBitrateKbps] = useState("");
  const [contrastRatio, setContrastRatio] = useState("");
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VerificationAnalysis | null>(null);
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

  const checks = useMemo(
    () => (spec ? getVerificationToolChecks(spec) : []),
    [spec]
  );
  const fields = useMemo(
    () => getVisibleFields(checks, spec?.inputMode),
    [checks, spec?.inputMode]
  );

  const resetTool = useCallback(() => {
    setState("idle");
    setFileName("");
    setFileSizeMb("");
    setWidth("");
    setHeight("");
    setPageCount("");
    setDpi("");
    setDurationSeconds("");
    setBitrateKbps("");
    setContrastRatio("");
    setText("");
    setMessage(null);
    setAnalysis(null);
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;

      setPaymentNotice(null);
      setAnalysis(null);
      setCopied(false);
      setState("idle");
      setMessage(
        `Loaded ${file.name}. Add any missing fields, then run the preflight.`
      );
      setFileName(file.name);
      setFileSizeMb((file.size / 1024 / 1024).toFixed(3));

      try {
        if (file.type.startsWith("image/") || isImageName(file.name)) {
          const dimensions = await readImageDimensions(file);
          setWidth(String(dimensions.width));
          setHeight(String(dimensions.height));
        } else if (file.type.startsWith("video/") || isVideoName(file.name)) {
          const metadata = await readVideoMetadata(file);
          setWidth(metadata.width ? String(metadata.width) : "");
          setHeight(metadata.height ? String(metadata.height) : "");
          setDurationSeconds(
            metadata.durationSeconds
              ? String(Math.round(metadata.durationSeconds))
              : ""
          );
        } else if (file.type.startsWith("audio/") || isAudioName(file.name)) {
          const duration = await readAudioDuration(file);
          setDurationSeconds(duration ? String(Math.round(duration)) : "");
        }
      } catch {
        setMessage(
          `Loaded ${file.name}. Browser metadata was limited, so enter any missing fields manually.`
        );
      }
    },
    [setPaymentNotice]
  );

  const runPreflight = useCallback(async () => {
    if (!spec) return;

    setPaymentNotice(null);
    setCopied(false);
    setMessage(null);
    setAnalysis(null);

    const input = buildInput({
      bitrateKbps,
      contrastRatio,
      dpi,
      durationSeconds,
      fileName,
      fileSizeMb,
      height,
      pageCount,
      text,
      width,
    });

    if (!hasAnyInput(input)) {
      setState("error");
      setMessage(
        "Add a file, pasted text, or at least one measurable value before running the preflight."
      );
      return;
    }

    setState("working");
    const nextAnalysis = analyzeVerificationInput(spec, input);
    const accessSnapshot = await fetchToolAccessStatus();

    if (!accessSnapshot) {
      setState("error");
      setMessage("Failed to check tool access. Please try again.");
      return;
    }

    if (accessSnapshot.access === "needs_login") {
      setState("locked");
      setMessage("Preflight result is ready. Sign in to view the full report.");
      setShowLoginRequiredModal(true);
      return;
    }

    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("Preflight result is ready. Upgrade to keep checking files.");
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
  }, [
    bitrateKbps,
    contrastRatio,
    dpi,
    durationSeconds,
    fetchToolAccessStatus,
    fileName,
    fileSizeMb,
    height,
    pageCount,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    spec,
    text,
    width,
  ]);

  const copyResult = async () => {
    if (!analysis) return;
    await navigator.clipboard.writeText(analysis.copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  if (!spec) return null;

  return (
    <div className="space-y-6">
      {spec.requiresCaution && spec.cautionText ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <p className="text-sm leading-6">{spec.cautionText}</p>
          </div>
        </div>
      ) : null}

      <section className="grid gap-5 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.15fr)]">
        <ToolUploadDropZone
          accept={acceptForMode(spec.inputMode)}
          ariaLabel={`Choose a file for ${spec.name}`}
          className="min-h-64"
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <UploadCloud className="mb-4 h-10 w-10 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Choose a file</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            The browser fills file name, size, and available media dimensions
            locally. Add missing fields on the right.
          </p>
          <Button type="button" variant="outline" className="mt-5">
            <FileCheck2 className="mr-2 h-4 w-4" />
            Select file
          </Button>
        </ToolUploadDropZone>

        <section className="rounded-lg border bg-background p-4 md:p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Preflight fields</h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fields.fileName ? (
              <TextInput
                label="File name"
                onChange={setFileName}
                placeholder="upload.pdf"
                value={fileName}
              />
            ) : null}
            {fields.fileSize ? (
              <TextInput
                label="File size (MB)"
                onChange={setFileSizeMb}
                placeholder="4.5"
                type="number"
                value={fileSizeMb}
              />
            ) : null}
            {fields.dimensions ? (
              <>
                <TextInput
                  label="Width (px)"
                  onChange={setWidth}
                  placeholder="1280"
                  type="number"
                  value={width}
                />
                <TextInput
                  label="Height (px)"
                  onChange={setHeight}
                  placeholder="720"
                  type="number"
                  value={height}
                />
              </>
            ) : null}
            {fields.pageCount ? (
              <TextInput
                label="Page count"
                onChange={setPageCount}
                placeholder="12"
                type="number"
                value={pageCount}
              />
            ) : null}
            {fields.dpi ? (
              <TextInput
                label="DPI/PPI"
                onChange={setDpi}
                placeholder="300"
                type="number"
                value={dpi}
              />
            ) : null}
            {fields.duration ? (
              <TextInput
                label="Duration (seconds)"
                onChange={setDurationSeconds}
                placeholder="60"
                type="number"
                value={durationSeconds}
              />
            ) : null}
            {fields.bitrate ? (
              <TextInput
                label="Bitrate (kbps)"
                onChange={setBitrateKbps}
                placeholder="2500"
                type="number"
                value={bitrateKbps}
              />
            ) : null}
            {fields.contrast ? (
              <TextInput
                label="Contrast ratio"
                onChange={setContrastRatio}
                placeholder="4.5"
                type="number"
                value={contrastRatio}
              />
            ) : null}
          </div>

          {fields.text ? (
            <label className="mt-4 block text-sm font-medium">
              Text, markup, captions, or notes
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Paste HTML, subtitle text, robots.txt, CSV, or requirement notes."
                className="mt-2 min-h-36 w-full resize-y rounded-lg border bg-background p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                spellCheck={false}
              />
            </label>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={runPreflight}
              disabled={state === "working"}
            >
              {state === "working" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Run preflight
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </section>
      </section>

      {paymentNotice ? (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          {paymentNotice.text}
        </div>
      ) : null}

      {(state === "error" || state === "locked") && message ? (
        <StatusCard
          icon={
            state === "locked" ? (
              <Lock className="h-6 w-6" />
            ) : (
              <AlertTriangle className="h-6 w-6" />
            )
          }
          text={message}
          title={state === "locked" ? "Result locked" : "Preflight blocked"}
        />
      ) : null}

      {message && state === "idle" ? (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          {message}
        </div>
      ) : null}

      {analysis ? (
        <section className="space-y-4">
          <div
            className={
              analysis.status === "pass"
                ? "rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-emerald-950"
                : analysis.status === "warn"
                ? "rounded-lg border border-amber-300 bg-amber-50 p-5 text-amber-950"
                : "rounded-lg border border-red-300 bg-red-50 p-5 text-red-950"
            }
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {analysis.status === "pass" ? (
                  <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-emerald-700" />
                ) : analysis.status === "warn" ? (
                  <Info className="mt-1 h-7 w-7 shrink-0 text-amber-700" />
                ) : (
                  <XCircle className="mt-1 h-7 w-7 shrink-0 text-red-700" />
                )}
                <div>
                  <h2 className="text-xl font-semibold">
                    {analysis.status === "pass"
                      ? "Preflight passed"
                      : analysis.status === "warn"
                      ? "More data needed"
                      : "Fix before upload"}
                  </h2>
                  <p className="mt-2">{analysis.summary}</p>
                </div>
              </div>
              <Button type="button" variant="outline" onClick={copyResult}>
                <ClipboardCopy className="mr-2 h-4 w-4" />
                {copied ? "Copied" : "Copy result"}
              </Button>
            </div>
          </div>

          <div className="grid gap-3">
            {analysis.checks.map((check) => (
              <div
                key={check.key}
                className="rounded-lg border bg-background p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{check.label}</h3>
                  <span
                    className={
                      check.status === "pass"
                        ? "rounded-md border border-emerald-300 px-2 py-1 text-xs font-semibold text-emerald-700"
                        : check.status === "warn"
                        ? "rounded-md border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-700"
                        : "rounded-md border border-red-300 px-2 py-1 text-xs font-semibold text-red-700"
                    }
                  >
                    {check.status.toUpperCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {check.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-lg border bg-background p-4 md:p-5">
          <div className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-semibold">References</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm">
            {spec.requirementSources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="font-medium underline underline-offset-4"
                >
                  {source.label}
                </a>
                <p className="mt-1 leading-6 text-muted-foreground">
                  {source.description}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border bg-background p-4 md:p-5">
          <div className="flex items-center gap-2">
            <LinkIcon className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Repair links</h2>
          </div>
          {spec.repairLinks.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm">
              {spec.repairLinks.map((repair) => (
                <li key={repair.href}>
                  <Link
                    href={repair.href}
                    className="inline-flex items-center gap-2 font-medium underline underline-offset-4"
                  >
                    {repair.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              No local repair tool is mapped for this checker yet. Use the
              failed check labels to update the source file in your editor or
              platform export settings.
            </p>
          )}
        </div>
      </section>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        loginOpen={showLoginRequiredModal}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        paymentOpen={showPaymentRequiredModal}
      />
    </div>
  );
}

function TextInput({
  label,
  onChange,
  placeholder,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "number" | "text";
  value: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        min={type === "number" ? "0" : undefined}
        step={type === "number" ? "any" : undefined}
        className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>
  );
}

function StatusCard({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-5">
      <div className="flex items-start gap-3">
        <div className="text-muted-foreground">{icon}</div>
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-2 leading-6 text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

function getVisibleFields(
  checks: ReturnType<typeof getVerificationToolChecks>,
  inputMode: string | undefined
) {
  return {
    bitrate: checks.some((check) => check.kind === "max-bitrate"),
    contrast: checks.some((check) => check.kind === "min-contrast"),
    dimensions: checks.some((check) =>
      ["aspect-ratio", "min-dimensions", "target-dimensions"].includes(
        check.kind
      )
    ),
    dpi: checks.some((check) => check.kind === "min-dpi"),
    duration: checks.some((check) => check.kind === "max-duration"),
    fileName: checks.some(
      (check) =>
        check.kind === "allowed-extension" || check.kind === "max-name-length"
    ),
    fileSize: checks.some((check) => check.kind === "max-file-size"),
    pageCount: checks.some((check) => check.kind === "max-pages"),
    text:
      inputMode === "web" ||
      inputMode === "subtitle" ||
      inputMode === "text" ||
      checks.some(
        (check) =>
          check.kind === "text-pattern" || check.kind === "max-text-length"
      ),
  };
}

function buildInput(values: {
  bitrateKbps: string;
  contrastRatio: string;
  dpi: string;
  durationSeconds: string;
  fileName: string;
  fileSizeMb: string;
  height: string;
  pageCount: string;
  text: string;
  width: string;
}): VerificationInput {
  return {
    bitrateKbps: parseOptionalNumber(values.bitrateKbps),
    contrastRatio: parseOptionalNumber(values.contrastRatio),
    dpi: parseOptionalNumber(values.dpi),
    durationSeconds: parseOptionalNumber(values.durationSeconds),
    fileName: values.fileName.trim() || undefined,
    fileSizeBytes:
      parseOptionalNumber(values.fileSizeMb) !== undefined
        ? Math.round(Number(values.fileSizeMb) * 1024 * 1024)
        : undefined,
    height: parseOptionalNumber(values.height),
    pageCount: parseOptionalNumber(values.pageCount),
    text: values.text,
    width: parseOptionalNumber(values.width),
  };
}

function parseOptionalNumber(value: string) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

function hasAnyInput(input: VerificationInput) {
  return Boolean(
    input.fileName ||
      input.fileSizeBytes ||
      input.width ||
      input.height ||
      input.pageCount ||
      input.dpi ||
      input.durationSeconds ||
      input.bitrateKbps ||
      input.contrastRatio ||
      input.text?.trim()
  );
}

function acceptForMode(inputMode: string) {
  if (inputMode === "image" || inputMode === "print") {
    return "image/*,.pdf,.tif,.tiff";
  }
  if (inputMode === "pdf") return "application/pdf,.pdf";
  if (inputMode === "audio") return "audio/*,.mp3,.wav,.m4a";
  if (inputMode === "video" || inputMode === "media") {
    return "video/*,audio/*,image/*,.mp4,.mov,.mp3,.wav,.jpg,.jpeg,.png";
  }
  if (inputMode === "subtitle" || inputMode === "text" || inputMode === "web") {
    return ".txt,.srt,.vtt,.csv,.html,.xml,.json,.webmanifest";
  }
  return "*/*";
}

async function readImageDimensions(file: File) {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    const dimensions = { height: bitmap.height, width: bitmap.width };
    bitmap.close();
    return dimensions;
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = () => reject(new Error("Image metadata failed."));
      nextImage.src = url;
    });
    return { height: image.naturalHeight, width: image.naturalWidth };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readVideoMetadata(file: File) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<{
      durationSeconds: number;
      height: number;
      width: number;
    }>((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () =>
        resolve({
          durationSeconds: video.duration,
          height: video.videoHeight,
          width: video.videoWidth,
        });
      video.onerror = () => reject(new Error("Video metadata failed."));
      video.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readAudioDuration(file: File) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<number>((resolve, reject) => {
      const audio = document.createElement("audio");
      audio.preload = "metadata";
      audio.onloadedmetadata = () => resolve(audio.duration);
      audio.onerror = () => reject(new Error("Audio metadata failed."));
      audio.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function isImageName(fileName: string) {
  return /\.(avif|gif|heic|heif|jpeg|jpg|png|tif|tiff|webp)$/i.test(fileName);
}

function isVideoName(fileName: string) {
  return /\.(3gp|m4v|mov|mp4|mpeg|webm)$/i.test(fileName);
}

function isAudioName(fileName: string) {
  return /\.(aac|aif|aiff|flac|m4a|mp3|ogg|wav)$/i.test(fileName);
}
