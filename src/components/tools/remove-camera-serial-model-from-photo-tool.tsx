"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  countCameraIdentityFields,
  getCameraIdentityFields,
} from "@/lib/camera-identity-metadata";
import {
  detectExifRemoverFileSupport,
  exifRemoverSupportedFileTypes,
  getExifRemoverAcceptValue,
  getExifRemoverOutputInfo,
  type ExifRemoverOutputInfo,
} from "@/lib/exif-remover";
import { readExifViewerMetadata } from "@/lib/exif-viewer";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  FileImage,
  FileWarning,
  Image as ImageIcon,
  Loader2,
  Lock,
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

type ToolState = "idle" | "reading" | "ready" | "missing" | "error" | "locked";

type CleanPhotoResult = {
  afterCameraFields?: number;
  beforeCameraFields: number;
  cameraFieldLabels: string[];
  cleanFileUrl: string;
  inputFileName: string;
  inputSize: number;
  outputInfo: ExifRemoverOutputInfo;
  outputSize: number;
  previewUrl: string;
};

const acceptValue = getExifRemoverAcceptValue();
const maxCanvasPixels = 60_000_000;
const maxFileSize = 25 * 1024 * 1024;
const toolSlug = "remove-camera-serial-model-from-photo";

export function RemoveCameraSerialModelFromPhotoTool() {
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
  const [result, setResult] = useState<CleanPhotoResult | null>(null);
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

      const outputInfo = getExifRemoverOutputInfo(file, "camera-info-removed");
      if (!outputInfo || !detectExifRemoverFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, JPEG, PNG, WebP, or AVIF photo file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose a photo smaller than 25 MB.");
        return;
      }

      setState("reading");
      setMessage(null);
      setResult((current) => {
        revokeResultUrls(current);
        return null;
      });

      try {
        const beforeMetadata = await readMetadataSafely(file);
        const beforeCameraFields = countCameraIdentityFields(beforeMetadata);
        const cameraFieldLabels = getCameraIdentityFields(beforeMetadata).map(
          (field) => field.label
        );

        if (beforeCameraFields === 0) {
          setState("missing");
          setMessage(
            "No camera serial, camera model, lens model, or device model metadata was found in this file."
          );
          return;
        }

        const cleanBlob = await reencodeImageWithoutMetadata(file, outputInfo);
        const cleanFile = new File([cleanBlob], outputInfo.outputFileName, {
          lastModified: Date.now(),
          type: outputInfo.outputMimeType,
        });
        const afterMetadata = await readMetadataSafely(cleanFile);
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage(
            "Camera identity metadata was removed. Sign in to download it."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Camera identity metadata was removed. Upgrade to download more files."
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
          afterCameraFields: countCameraIdentityFields(afterMetadata),
          beforeCameraFields,
          cameraFieldLabels: Array.from(new Set(cameraFieldLabels)).slice(0, 8),
          cleanFileUrl: URL.createObjectURL(cleanBlob),
          inputFileName: file.name,
          inputSize: file.size,
          outputInfo,
          outputSize: cleanBlob.size,
          previewUrl: URL.createObjectURL(cleanBlob),
        });
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This photo could not be cleaned in the browser."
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
          ariaLabel="Select a photo to remove camera serial and model metadata"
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
            <h2 className="text-xl font-semibold">Choose a photo</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              JPG, JPEG, PNG, WebP, and AVIF files up to 25 MB.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileImage className="h-4 w-4" />
              Select photo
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
            The original photo stays on this device; the clean copy is created
            locally.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">
                Camera identity removal result
              </h2>
              <p className="text-sm text-muted-foreground">
                Download a clean copy without original camera model or serial
                metadata.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Removing camera identity metadata"
                text="Checking for camera make, model, serial, lens, and device fields, then exporting a clean image copy."
              />
            ) : null}

            {state === "ready" && result ? (
              <div className="space-y-5">
                <StatusMessage
                  icon={
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  }
                  title="Ready to download"
                  text="The clean photo copy was created without the original camera identity metadata. This browser export also removes other original image metadata."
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
                    label="Camera fields before"
                    value={String(result.beforeCameraFields)}
                  />
                  <ResultItem
                    label="Camera fields after"
                    value={
                      typeof result.afterCameraFields === "number"
                        ? String(result.afterCameraFields)
                        : "Not available"
                    }
                  />
                </div>

                {result.cameraFieldLabels.length > 0 ? (
                  <div className="rounded-md border bg-muted/20 p-3 text-sm">
                    <div className="font-medium">Detected camera fields</div>
                    <p className="mt-1 text-muted-foreground">
                      {result.cameraFieldLabels.join(", ")}
                    </p>
                  </div>
                ) : null}

                {result.outputInfo.changedFormat ? (
                  <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">
                    {result.outputInfo.supportedType.extension.toUpperCase()} is
                    exported as{" "}
                    {result.outputInfo.outputExtension.toUpperCase()} for
                    reliable browser-local camera metadata removal.
                  </div>
                ) : null}

                <div className="overflow-hidden rounded-md border bg-muted/20">
                  <img
                    src={result.previewUrl}
                    alt="Clean photo preview after camera serial and model metadata removal"
                    className="max-h-72 w-full object-contain"
                  />
                </div>

                <Button asChild>
                  <a
                    href={result.cleanFileUrl}
                    download={result.outputInfo.outputFileName}
                  >
                    <Download className="h-4 w-4" />
                    Download photo without camera info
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
                  title="No camera identity metadata found"
                  text={
                    message || "No camera serial or model fields were found."
                  }
                />
                <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                  <li>The file may already have been cleaned or exported.</li>
                  <li>
                    Some social and messaging apps strip camera identity fields
                    before download.
                  </li>
                  <li>
                    Some formats or camera maker notes may hide fields this
                    browser parser cannot identify.
                  </li>
                </ul>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not remove camera info"
                text={message || "Try another supported photo file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to download this photo."}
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
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported photo types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Camera identity removal is done by creating a new browser export. This
        removes camera make, model, serial, lens, and other embedded metadata
        from supported formats.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-5">
        {exifRemoverSupportedFileTypes.map((fileType) => (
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
      Select a supported photo to remove camera serial, model, lens, and device
      metadata and download a clean copy.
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

async function readMetadataSafely(file: File) {
  try {
    return await readExifViewerMetadata(file);
  } catch {
    return undefined;
  }
}

async function reencodeImageWithoutMetadata(
  file: File,
  outputInfo: ExifRemoverOutputInfo
) {
  if (typeof createImageBitmap !== "function") {
    throw new Error(
      "This browser cannot decode images for camera info removal."
    );
  }

  const bitmap = await createImageBitmap(file);

  try {
    if (bitmap.width * bitmap.height > maxCanvasPixels) {
      throw new Error(
        "This image is too large to clean safely in the browser. Try a smaller export."
      );
    }

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("This browser could not create an image export canvas.");
    }

    context.drawImage(bitmap, 0, 0);
    return await canvasToBlob(canvas, outputInfo.outputMimeType);
  } finally {
    bitmap.close();
  }
}

async function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string) {
  const quality = mimeType === "image/png" ? undefined : 0.92;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }

        reject(new Error("This browser could not export the clean photo."));
      },
      mimeType,
      quality
    );
  });
}

function revokeResultUrls(result: CleanPhotoResult | null) {
  if (!result) return;

  URL.revokeObjectURL(result.cleanFileUrl);
  URL.revokeObjectURL(result.previewUrl);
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
