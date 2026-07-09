"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getRemoveGpsFromVideoAcceptValue,
  getRemoveGpsFromVideoOutputInfo,
  removeGpsFromVideoBuffer,
  removeGpsFromVideoSupportedFileTypes,
  type RemoveGpsFromVideoOutputInfo,
} from "@/lib/remove-gps-from-video";
import type { VideoGpsResult } from "@/lib/video-gps-metadata";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileVideo,
  FileWarning,
  Loader2,
  Lock,
  MapPinOff,
  RotateCcw,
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

type ToolState = "idle" | "cleaning" | "ready" | "missing" | "error" | "locked";

type CleanVideoResult = {
  cleanFileUrl: string;
  firstLocation: VideoGpsResult;
  inputFileName: string;
  inputSize: number;
  outputInfo: RemoveGpsFromVideoOutputInfo;
  outputSize: number;
  patchedByteRanges: number;
  previewUrl: string;
  removedGpsValues: string[];
};

const acceptValue = getRemoveGpsFromVideoAcceptValue();
const maxFileSize = 200 * 1024 * 1024;
const toolSlug = "remove-gps-from-video";

export function RemoveGpsFromVideoTool() {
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
  const [result, setResult] = useState<CleanVideoResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => revokeResultUrls(result);
  }, [result]);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setResult((current) => {
      revokeResultUrls(current);
      return null;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const cleanFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);

      const outputInfo = getRemoveGpsFromVideoOutputInfo(file);
      if (!outputInfo) {
        resetTool();
        setState("error");
        setMessage("Choose a MOV, MP4, M4V, 3GP, 3G2, or QT video file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose a video smaller than 200 MB.");
        return;
      }

      setState("cleaning");
      setMessage(null);
      setResult((current) => {
        revokeResultUrls(current);
        return null;
      });

      try {
        const removalResult = await removeGpsFromVideoBuffer(
          await file.arrayBuffer()
        );

        if (!removalResult) {
          setState("missing");
          setMessage(
            "No readable QuickTime or ISO 6709 GPS location value was found in this video."
          );
          return;
        }

        const cleanBlob = new Blob([removalResult.cleanedBuffer], {
          type: outputInfo.outputMimeType,
        });
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage("Video GPS data was removed. Sign in to download it.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Video GPS data was removed. Upgrade to download more files."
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

        setResult({
          cleanFileUrl: URL.createObjectURL(cleanBlob),
          firstLocation: removalResult.firstLocation,
          inputFileName: file.name,
          inputSize: file.size,
          outputInfo,
          outputSize: cleanBlob.size,
          patchedByteRanges: removalResult.patchedByteRanges,
          previewUrl: URL.createObjectURL(cleanBlob),
          removedGpsValues: removalResult.removedGpsValues,
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This video could not be cleaned in the browser."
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

  const sizeChange = useMemo(() => {
    if (!result) return undefined;

    const difference = result.outputSize - result.inputSize;
    const percentage = Math.abs((difference / result.inputSize) * 100);

    if (difference === 0) return "same size";
    return `${difference < 0 ? "smaller" : "larger"} by ${percentage.toFixed(
      1
    )}%`;
  }, [result]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void cleanFile(file);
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

      <SupportedFormats />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select a video to remove GPS metadata"
          onFiles={handleFiles}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "cleaning" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose a video</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              MOV, MP4, M4V, 3GP, 3G2, or QT files up to 200 MB.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileVideo className="h-4 w-4" />
              Select video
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
            The original video stays on this device; the clean copy is created
            locally.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <MapPinOff className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">GPS removal result</h2>
              <p className="text-sm text-muted-foreground">
                Download a same-container copy without readable video GPS
                coordinates.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "cleaning" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Removing video GPS data"
                text="Scanning the video for readable QuickTime and ISO 6709 location strings, then creating a clean same-container copy."
              />
            ) : null}

            {state === "ready" && result ? (
              <div className="space-y-5">
                <StatusMessage
                  icon={
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  }
                  title="Ready to download"
                  text="The clean video copy was created without the readable GPS coordinate values found in the original file."
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <ResultItem label="Original" value={result.inputFileName} />
                  <ResultItem
                    label="Clean file"
                    value={result.outputInfo.outputFileName}
                  />
                  <ResultItem
                    label="Original size"
                    value={formatBytes(result.inputSize)}
                  />
                  <ResultItem
                    label="Clean size"
                    value={`${formatBytes(result.outputSize)}${
                      sizeChange ? ` (${sizeChange})` : ""
                    }`}
                  />
                  <ResultItem
                    label="Latitude removed"
                    value={formatCoordinate(result.firstLocation.latitude)}
                  />
                  <ResultItem
                    label="Longitude removed"
                    value={formatCoordinate(result.firstLocation.longitude)}
                  />
                  {typeof result.firstLocation.altitude === "number" ? (
                    <ResultItem
                      label="Altitude removed"
                      value={`${result.firstLocation.altitude.toFixed(2)} m`}
                    />
                  ) : null}
                  <ResultItem
                    label="GPS values removed"
                    value={String(result.removedGpsValues.length)}
                  />
                  <ResultItem
                    label="Patched byte ranges"
                    value={String(result.patchedByteRanges)}
                  />
                  <ResultItem
                    label="Source"
                    value={result.firstLocation.source}
                  />
                </div>

                {result.outputInfo.changedFormat ? (
                  <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">
                    QT input is saved with a MOV extension for a clearer
                    QuickTime download filename.
                  </div>
                ) : null}

                <div className="overflow-hidden rounded-md border bg-muted/20">
                  <video
                    src={result.previewUrl}
                    className="max-h-72 w-full object-contain"
                    controls
                    muted
                    playsInline
                  />
                </div>

                <Button asChild>
                  <a
                    href={result.cleanFileUrl}
                    download={result.outputInfo.outputFileName}
                  >
                    <Download className="h-4 w-4" />
                    Download video without GPS
                  </a>
                </Button>
              </div>
            ) : null}

            {state === "missing" ? (
              <div className="space-y-5">
                <StatusMessage
                  icon={
                    <FileWarning className="h-5 w-5 text-red-600 dark:text-red-400" />
                  }
                  title="No GPS metadata found"
                  text={message || "No readable location tags were found."}
                />
                <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                  <li>
                    Location services may have been off when the video was
                    recorded.
                  </li>
                  <li>
                    The video may already have been exported, compressed, or
                    shared without metadata.
                  </li>
                  <li>
                    Some cameras store GPS in timed tracks, sidecar files, or
                    proprietary structures this browser cleaner does not edit.
                  </li>
                </ul>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not remove GPS data"
                text={message || "Try another supported original video file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to download this video."}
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

function SupportedFormats() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <FileVideo className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported video types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        GPS removal targets readable QuickTime and ISO 6709 coordinate values in
        common phone and camera video containers. It does not re-encode the
        video stream.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-6">
        {removeGpsFromVideoSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
            className="rounded-md border bg-muted/20 p-3"
          >
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-sm font-medium">{fileType.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select a supported original video to remove readable GPS location
      coordinates and download a clean copy.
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

function ResultItem({ label, value }: { label: string; value: string }) {
  return (
    <dl className="rounded-md border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-mono text-sm">{value}</dd>
    </dl>
  );
}

function formatCoordinate(value: number) {
  return value.toFixed(7);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function revokeResultUrls(result: CleanVideoResult | null) {
  if (!result) return;

  URL.revokeObjectURL(result.cleanFileUrl);
  URL.revokeObjectURL(result.previewUrl);
}
