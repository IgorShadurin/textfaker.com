"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createImageToIcoCopyText,
  createImageToIcoFileBytes,
  detectImageToIcoFileSupport,
  formatImageToIcoBytes,
  getImageToIcoAcceptValue,
  imageToIcoDefaultSizes,
  imageToIcoSupportedFileTypes,
  imageToIcoSupportedSizes,
  normalizeImageToIcoFileName,
  normalizeImageToIcoSelectedSizes,
  normalizeImageToIcoSvgSourceForDecode,
  validateImageToIcoBytes,
  type ImageToIcoFitMode,
  type ImageToIcoResultSummary,
} from "@/lib/image-to-ico-converter";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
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

type ToolState = "idle" | "generating" | "ready" | "error" | "locked";
type CopyTarget = "all" | null;

type DecodedImage = {
  element: HTMLImageElement;
  objectUrl: string;
};

type IcoPreview = {
  size: number;
  url: string;
};

type GeneratedIco = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  previews: IcoPreview[];
  summary: ImageToIcoResultSummary;
};

const acceptValue = getImageToIcoAcceptValue();
const maxFileSize = 20 * 1024 * 1024;
const toolSlug = "image-to-ico-converter";

export function ImageToIcoConverterTool() {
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<GeneratedIco | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);
  const [selectedSizes, setSelectedSizes] = useState<number[]>(
    Array.from(imageToIcoDefaultSizes)
  );
  const [fitMode, setFitMode] = useState<ImageToIcoFitMode>("crop");
  const [keepTransparency, setKeepTransparency] = useState(true);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [fileName, setFileName] = useState("favicon.ico");

  useEffect(() => {
    return () => {
      cleanupResult(result);
    };
  }, [result]);

  const resetTool = useCallback(() => {
    setState("idle");
    setSelectedFile(null);
    setResult(null);
    setMessage(null);
    setCopiedTarget(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const generateIco = useCallback(
    async (file: File, outputFileName = fileName) => {
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);
      setResult(null);

      const sizes = normalizeImageToIcoSelectedSizes(selectedSizes);
      if (sizes.length === 0) {
        setState("error");
        setMessage("Choose at least one ICO size.");
        return;
      }

      if (!detectImageToIcoFileSupport(file)) {
        setState("error");
        setMessage("Choose a PNG, JPEG, WebP, SVG, or GIF image file.");
        return;
      }

      if (file.size === 0) {
        setState("error");
        setMessage("Choose an image file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose a source image smaller than 20 MB.");
        return;
      }

      setState("generating");

      let decoded: DecodedImage | null = null;

      try {
        decoded = await decodeImageFile(file);
        const sourceWidth = decoded.element.naturalWidth;
        const sourceHeight = decoded.element.naturalHeight;
        const largestSize = Math.max(...sizes);

        if (sourceWidth < largestSize || sourceHeight < largestSize) {
          setState("error");
          setMessage(
            `Use a source image at least ${largestSize} x ${largestSize} px for the selected ICO sizes.`
          );
          return;
        }

        const built = await buildIcoFromImage({
          backgroundColor,
          file,
          fileName: outputFileName,
          fitMode,
          image: decoded.element,
          keepTransparency,
          sizes,
        });

        if (!validateImageToIcoBytes(built.bytes, sizes.length)) {
          cleanupGeneratedIco(built.generated);
          setState("error");
          setMessage("The generated ICO file failed validation.");
          return;
        }

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          cleanupGeneratedIco(built.generated);
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          cleanupGeneratedIco(built.generated);
          setState("locked");
          setMessage("ICO generated. Sign in to download the file.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          cleanupGeneratedIco(built.generated);
          setState("locked");
          setMessage("ICO generated. Upgrade to keep generating.");
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          cleanupGeneratedIco(built.generated);
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setResult(built.generated);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded and converted in the browser."
        );
      } finally {
        if (decoded) URL.revokeObjectURL(decoded.objectUrl);
      }
    },
    [
      backgroundColor,
      fetchToolAccessStatus,
      fileName,
      fitMode,
      keepTransparency,
      recordToolUse,
      selectedSizes,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const normalizedFileName = normalizeImageToIcoFileName(
      file.name || fileName
    );
    setSelectedFile(file);
    setFileName(normalizedFileName);
    void generateIco(file, normalizedFileName);
  };

  const handleGenerateClick = () => {
    if (!selectedFile) {
      setState("error");
      setMessage("Choose an image file before generating the ICO.");
      return;
    }
    void generateIco(selectedFile);
  };

  const toggleSize = (size: number) => {
    setSelectedSizes((current) => {
      const next = current.includes(size)
        ? current.filter((currentSize) => currentSize !== size)
        : [...current, size];
      return normalizeImageToIcoSelectedSizes(next);
    });
  };

  const copyValue = async (text: string, target: CopyTarget) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
      setMessage("Copy failed. Select the visible text manually.");
    }
  };

  const downloadIco = () => {
    if (!result) return;
    downloadBlob(result.downloadUrl, result.summary.fileName);
  };

  const formatList = useMemo(
    () => imageToIcoSupportedFileTypes.map((fileType) => fileType.extension),
    []
  );

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            accept={acceptValue}
            ariaLabel="Choose or drop an image to convert to ICO"
            className="min-h-[320px]"
            disabled={state === "generating"}
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
              {state === "generating" ? (
                <Loader2 className="h-10 w-10 animate-spin" />
              ) : result ? (
                <FileImage className="h-10 w-10" />
              ) : (
                <UploadCloud className="h-10 w-10" />
              )}
            </div>
            <h2 className="text-2xl font-semibold text-foreground">
              Choose one image
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Drop a PNG, JPEG, WebP, SVG, or GIF. The converter renders the
              selected sizes locally and downloads one multi-size ICO file.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                disabled={state === "generating"}
                onClick={() => inputRef.current?.click()}
              >
                <FileImage className="mr-2 h-4 w-4" />
                Select image
              </Button>
              {state !== "idle" ? (
                <Button type="button" variant="outline" onClick={resetTool}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              ) : null}
            </div>
            <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
              Invalid files, unsafe SVGs, decode failures, and source images
              smaller than the largest selected size do not consume a use.
            </p>
          </ToolUploadDropZone>

          <div className="rounded-lg border bg-muted/20 p-4">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              <h2 className="text-xl font-semibold">ICO settings</h2>
            </div>
            <div className="mt-4 grid gap-4">
              <LabelledInput
                label="Output filename"
                name="image-to-ico-filename"
                value={fileName}
                onChange={setFileName}
                onBlur={() =>
                  setFileName((current) => normalizeImageToIcoFileName(current))
                }
              />

              <div>
                <p className="text-sm font-medium text-foreground">
                  Embedded sizes
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {imageToIcoSupportedSizes.map((size) => (
                    <label
                      key={size}
                      htmlFor={`image-to-ico-size-${size}`}
                      className="flex min-h-10 items-center justify-center gap-1 rounded-md border bg-background px-2 text-sm"
                    >
                      <input
                        id={`image-to-ico-size-${size}`}
                        name="image-to-ico-size"
                        type="checkbox"
                        checked={selectedSizes.includes(size)}
                        onChange={() => toggleSize(size)}
                      />
                      {size}
                    </label>
                  ))}
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-medium text-foreground">
                  Fit mode
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
                    <input
                      type="radio"
                      name="image-to-ico-fit-mode"
                      checked={fitMode === "crop"}
                      onChange={() => setFitMode("crop")}
                    />
                    Square center crop
                  </label>
                  <label className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
                    <input
                      type="radio"
                      name="image-to-ico-fit-mode"
                      checked={fitMode === "contain"}
                      onChange={() => setFitMode("contain")}
                    />
                    Contain and pad
                  </label>
                </div>
              </fieldset>

              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  id="image-to-ico-keep-transparency"
                  name="image-to-ico-keep-transparency"
                  type="checkbox"
                  checked={keepTransparency}
                  onChange={(event) =>
                    setKeepTransparency(event.target.checked)
                  }
                />
                Preserve transparent background where the source supports it.
              </label>

              <ColorInput
                label="Padding or matte color"
                name="image-to-ico-background-color"
                value={backgroundColor}
                onChange={setBackgroundColor}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={handleGenerateClick}
                  disabled={state === "generating"}
                >
                  {state === "generating" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon className="mr-2 h-4 w-4" />
                  )}
                  Generate ICO
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-background p-4">
          {state === "idle" ? (
            <EmptyState />
          ) : state === "generating" ? (
            <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
              Decoding the source image, rendering selected square canvases, and
              assembling the ICO binary locally.
            </StatusNote>
          ) : result ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              onCopyAll={() => copyValue(result.copyText, "all")}
              onDownloadIco={downloadIco}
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
        </div>
      </div>

      <div className="mt-5 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <FileImage className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Supported ICO input</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          This converter accepts common browser-readable image files and writes
          a real ICO container with PNG payload entries. GIF input uses the
          still frame that the browser decodes.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {formatList.map((extension) => (
            <span
              key={extension}
              className="rounded-md border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {extension.toUpperCase()}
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
  onCopyAll,
  onDownloadIco,
  result,
}: {
  copiedTarget: CopyTarget;
  onCopyAll: () => void;
  onDownloadIco: () => void;
  result: GeneratedIco;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                ICO file ready: {result.summary.fileName}
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {result.summary.entryCount} sizes,{" "}
              {formatImageToIcoBytes(result.summary.icoBytes)}, generated from{" "}
              {result.summary.source.width} x {result.summary.source.height}px.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all Image to ICO Converter result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onDownloadIco}>
          <Download className="mr-2 h-4 w-4" />
          Download ICO
        </Button>
      </div>

      {copiedTarget === "all" ? (
        <p className="text-sm text-muted-foreground">All result text copied.</p>
      ) : null}

      <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm">
        <ResultRow label="Output filename" value={result.summary.fileName} />
        <ResultRow
          label="Source"
          value={`${result.summary.source.fileName}, ${result.summary.source.width} x ${result.summary.source.height} px`}
        />
        <ResultRow
          label="ICO sizes"
          value={result.summary.selectedSizes
            .map((size) => `${size}x${size}`)
            .join(", ")}
        />
        <ResultRow
          label="Fit mode"
          value={
            result.summary.fitMode === "crop"
              ? "Square center crop"
              : "Contain with padding"
          }
        />
        <ResultRow
          label="Background"
          value={
            result.summary.keepTransparency
              ? "Transparent where possible"
              : result.summary.background
          }
        />
      </div>

      <div>
        <p className="text-sm font-medium text-foreground">
          Selected size previews
        </p>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {result.previews.map((preview) => (
            <div
              key={preview.size}
              className="rounded-lg border bg-muted/20 p-3 text-center"
              data-upload-no-click
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-md border bg-[linear-gradient(45deg,#ddd_25%,transparent_25%),linear-gradient(-45deg,#ddd_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ddd_75%),linear-gradient(-45deg,transparent_75%,#ddd_75%)] bg-[length:12px_12px] bg-[position:0_0,0_6px,6px_-6px,-6px_0px]">
                <img
                  src={preview.url}
                  alt={`${preview.size} pixel ICO preview`}
                  className="max-h-14 max-w-14"
                />
              </div>
              <p className="mt-2 text-xs font-medium text-foreground">
                {preview.size} x {preview.size}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)]">
      <span className="font-medium text-foreground">{label}</span>
      <span className="break-words text-muted-foreground">{value}</span>
    </div>
  );
}

function LabelledInput({
  label,
  name,
  onBlur,
  onChange,
  value,
}: {
  label: string;
  name: string;
  onBlur?: () => void;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <input
        id={name}
        name={name}
        value={value}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border bg-background px-3 py-2"
      />
    </label>
  );
}

function ColorInput({
  label,
  name,
  onChange,
  value,
}: {
  label: string;
  name: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <span className="flex items-center gap-2">
        <input
          id={`${name}-picker`}
          name={`${name}-picker`}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-12 rounded border"
        />
        <input
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 font-mono"
          maxLength={7}
        />
      </span>
    </label>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        <ImageIcon className="h-7 w-7" />
      </div>
      <h2 className="text-xl font-semibold">No ICO file yet</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Select one source image to create a downloadable ICO with the selected
        embedded sizes and preview each generated icon before saving.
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
      className={
        tone === "error"
          ? "mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
          : "mt-3 flex items-start gap-2 rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function buildIcoFromImage({
  backgroundColor,
  file,
  fileName,
  fitMode,
  image,
  keepTransparency,
  sizes,
}: {
  backgroundColor: string;
  file: File;
  fileName: string;
  fitMode: ImageToIcoFitMode;
  image: HTMLImageElement;
  keepTransparency: boolean;
  sizes: number[];
}) {
  const entries = [];
  const previews: IcoPreview[] = [];

  for (const size of sizes) {
    const pngBlob = await renderIconPng({
      backgroundColor,
      fitMode,
      image,
      keepTransparency,
      size,
    });
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
    entries.push({ size, pngBytes });
    previews.push({ size, url: URL.createObjectURL(pngBlob) });
  }

  const bytes = createImageToIcoFileBytes(entries);
  const blob = new Blob([bytes], { type: "image/x-icon" });
  const normalizedFileName = normalizeImageToIcoFileName(fileName);
  const summary: ImageToIcoResultSummary = {
    background: backgroundColor,
    entryCount: entries.length,
    fileName: normalizedFileName,
    fitMode,
    icoBytes: blob.size,
    keepTransparency,
    selectedSizes: sizes,
    source: {
      fileName: file.name || "selected image",
      width: image.naturalWidth,
      height: image.naturalHeight,
    },
  };
  const generated: GeneratedIco = {
    blob,
    copyText: createImageToIcoCopyText(summary),
    downloadUrl: URL.createObjectURL(blob),
    previews,
    summary,
  };

  return { bytes, generated };
}

async function renderIconPng({
  backgroundColor,
  fitMode,
  image,
  keepTransparency,
  size,
}: {
  backgroundColor: string;
  fitMode: ImageToIcoFitMode;
  image: HTMLImageElement;
  keepTransparency: boolean;
  size: number;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas rendering is not available in this browser.");
  }

  context.clearRect(0, 0, size, size);
  if (!keepTransparency) {
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, size, size);
  }

  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = 1;
  let drawWidth = size;
  let drawHeight = size;
  let drawX = 0;
  let drawY = 0;
  let sourceX = 0;
  let sourceY = 0;
  let cropWidth = sourceWidth;
  let cropHeight = sourceHeight;

  if (fitMode === "crop") {
    if (sourceRatio > targetRatio) {
      cropWidth = sourceHeight;
      sourceX = (sourceWidth - cropWidth) / 2;
    } else {
      cropHeight = sourceWidth;
      sourceY = (sourceHeight - cropHeight) / 2;
    }
  } else {
    const scale = Math.min(size / sourceWidth, size / sourceHeight);
    drawWidth = sourceWidth * scale;
    drawHeight = sourceHeight * scale;
    drawX = (size - drawWidth) / 2;
    drawY = (size - drawHeight) / 2;
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    drawX,
    drawY,
    drawWidth,
    drawHeight
  );

  return canvasToPngBlob(canvas);
}

function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not export an icon PNG from the canvas."));
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  let objectUrl: string;

  if (isSvgFile(file)) {
    const svg = normalizeImageToIcoSvgSourceForDecode(await file.text());
    objectUrl = URL.createObjectURL(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
    );
  } else {
    objectUrl = URL.createObjectURL(file);
  }

  const image = new Image();
  image.decoding = "async";

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () =>
      reject(new Error("This image could not be decoded by the browser."));
    image.src = objectUrl;
  });

  if (!image.naturalWidth || !image.naturalHeight) {
    URL.revokeObjectURL(objectUrl);
    throw new Error("This image did not report usable pixel dimensions.");
  }

  return { element: image, objectUrl };
}

function isSvgFile(file: File) {
  return (
    file.type.toLowerCase() === "image/svg+xml" ||
    file.name.toLowerCase().endsWith(".svg")
  );
}

function downloadBlob(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}

function cleanupResult(result: GeneratedIco | null) {
  if (!result) return;
  cleanupGeneratedIco(result);
}

function cleanupGeneratedIco(result: GeneratedIco) {
  URL.revokeObjectURL(result.downloadUrl);
  result.previews.forEach((preview) => URL.revokeObjectURL(preview.url));
}
