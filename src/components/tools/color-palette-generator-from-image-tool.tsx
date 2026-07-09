"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildPaletteCss,
  buildPaletteJson,
  extractPaletteFromPixels,
  getColorPaletteAcceptValue,
  isSupportedColorPaletteImage,
  type PaletteColor,
  type PaletteOptions,
} from "@/lib/color-palette-generator";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  Palette,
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

type ToolState =
  | "idle"
  | "selected"
  | "extracting"
  | "ready"
  | "empty"
  | "error"
  | "locked";

type PaletteResult = {
  colors: PaletteColor[];
  fileName: string;
  height: number;
  previewUrl: string;
  width: number;
};

const toolSlug = "color-palette-generator-from-image";
const acceptValue = getColorPaletteAcceptValue();
const maxFileSize = 40 * 1024 * 1024;
const maxAnalysisSize = 220;

export function ColorPaletteGeneratorFromImageTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedPreviewUrlRef = useRef<string | null>(null);
  const resultPreviewUrlRef = useRef<string | null>(null);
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
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(
    null
  );
  const [result, setResult] = useState<PaletteResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [colorCount, setColorCount] = useState(8);
  const [ignoreNearWhite, setIgnoreNearWhite] = useState(false);
  const [ignoreNearBlack, setIgnoreNearBlack] = useState(false);
  const [ignoreLowSaturation, setIgnoreLowSaturation] = useState(false);

  useEffect(() => {
    selectedPreviewUrlRef.current = selectedPreviewUrl;
  }, [selectedPreviewUrl]);

  useEffect(() => {
    resultPreviewUrlRef.current = result?.previewUrl ?? null;
  }, [result?.previewUrl]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrlRef.current) {
        URL.revokeObjectURL(selectedPreviewUrlRef.current);
      }
      if (resultPreviewUrlRef.current) {
        URL.revokeObjectURL(resultPreviewUrlRef.current);
      }
    };
  }, []);

  const options = useMemo<PaletteOptions>(
    () => ({
      colorCount,
      ignoreNearWhite,
      ignoreNearBlack,
      ignoreLowSaturation,
    }),
    [colorCount, ignoreLowSaturation, ignoreNearBlack, ignoreNearWhite]
  );

  const resetResult = useCallback(() => {
    setResult((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    setCopiedLabel(null);
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setCopiedLabel(null);
    setSelectedFile(null);
    setSelectedPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setResult((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setMessage(null);

      if (!isSupportedColorPaletteImage(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 40 MB.");
        return;
      }

      setSelectedFile(file);
      setSelectedPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setState("selected");
    },
    [resetResult, resetTool, setPaymentNotice]
  );

  const generatePalette = useCallback(async () => {
    if (!selectedFile) return;

    setState("extracting");
    setMessage(null);
    setCopiedLabel(null);
    resetResult();

    try {
      const image = await decodeImage(selectedFile);
      const analysis = readImagePixels(image);
      releaseDecodedImage(image);
      const colors = extractPaletteFromPixels(analysis.pixels, options);

      if (colors.length === 0) {
        setState("empty");
        setMessage(
          "No usable color swatches were found after the current filters. Try turning off the white, black, or low-saturation filters."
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
        setMessage("Palette colors were generated. Sign in to view them.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "Palette colors were generated. Upgrade to view more results."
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
        colors,
        fileName: selectedFile.name,
        height: analysis.sourceHeight,
        previewUrl: URL.createObjectURL(selectedFile),
        width: analysis.sourceWidth,
      });
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be decoded for color palette extraction."
      );
    }
  }, [
    fetchToolAccessStatus,
    options,
    recordToolUse,
    resetResult,
    selectedFile,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
  ]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) selectFile(file);
  };

  const copyText = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedLabel(label);
    window.setTimeout(() => setCopiedLabel(null), 1800);
  };

  const downloadText = (fileName: string, text: string, type: string) => {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPalettePng = () => {
    if (!result) return;

    const canvas = document.createElement("canvas");
    const swatchWidth = 180;
    const swatchHeight = 160;
    canvas.width = swatchWidth * result.colors.length;
    canvas.height = swatchHeight;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    result.colors.forEach((color, index) => {
      const x = index * swatchWidth;
      context.fillStyle = color.hex;
      context.fillRect(x, 0, swatchWidth, 104);
      context.fillStyle = "#111827";
      context.font = "18px sans-serif";
      context.fillText(color.hex, x + 16, 132);
      context.font = "13px sans-serif";
      context.fillText(color.rgbText, x + 16, 152);
    });

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "color-palette-from-image.png";
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  const hexList = result?.colors.map((color) => color.hex).join("\n") ?? "";
  const cssOutput = result ? buildPaletteCss(result.colors) : "";
  const jsonOutput = result ? buildPaletteJson(result.colors) : "";

  return (
    <>
      <div className="mb-4 space-y-3">
        {paymentNotice ? (
          <StatusNotice tone={paymentNotice.tone}>
            {paymentNotice.text}
          </StatusNotice>
        ) : null}

        {isProcessingPayment ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        ) : null}
      </div>

      <div className="rounded-lg border bg-muted/30 p-4 md:p-5">
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2 text-foreground">
            <ShieldCheck className="h-4 w-4" />
            Browser-local image analysis
          </span>
          <span>
            JPG, PNG, WebP, GIF, BMP, and AVIF when your browser supports them
          </span>
          <span>HEX, RGB, HSL, CSS, JSON, and PNG export</span>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(360px,1.15fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select an image for color palette generation"
            onFiles={handleFiles}
          >
            {selectedPreviewUrl ? (
              <img
                src={selectedPreviewUrl}
                alt=""
                className="mb-4 max-h-48 max-w-full rounded-md border object-contain"
              />
            ) : (
              <div className="mb-4 rounded-full bg-background p-4 shadow-sm">
                <UploadCloud className="h-8 w-8" />
              </div>
            )}

            <h2 className="text-xl font-semibold">
              {selectedFile ? selectedFile.name : "Drop an image here"}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              The image is decoded in this browser, sampled on a local canvas,
              and never uploaded for palette extraction.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button onClick={() => inputRef.current?.click()}>
                <FileImage className="mr-2 h-4 w-4" />
                Choose Image
              </Button>
              {selectedFile ? (
                <Button
                  variant="outline"
                  onClick={() => void generatePalette()}
                  disabled={state === "extracting"}
                >
                  {state === "extracting" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Palette className="mr-2 h-4 w-4" />
                  )}
                  Generate Palette
                </Button>
              ) : null}
              {state !== "idle" ? (
                <Button variant="ghost" onClick={resetTool}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              ) : null}
            </div>
          </ToolUploadDropZone>

          <div className="rounded-lg border bg-background p-4">
            <h3 className="inline-flex items-center gap-2 font-semibold">
              <SlidersHorizontal className="h-4 w-4" />
              Palette Controls
            </h3>
            <label className="mt-4 block text-sm font-medium">
              Swatches: {colorCount}
            </label>
            <input
              type="range"
              min={4}
              max={12}
              step={1}
              value={colorCount}
              onChange={(event) => setColorCount(Number(event.target.value))}
              className="mt-2 w-full"
            />
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <Toggle
                checked={ignoreNearWhite}
                label="Ignore near white"
                onChange={setIgnoreNearWhite}
              />
              <Toggle
                checked={ignoreNearBlack}
                label="Ignore near black"
                onChange={setIgnoreNearBlack}
              />
              <Toggle
                checked={ignoreLowSaturation}
                label="Ignore low saturation"
                onChange={setIgnoreLowSaturation}
              />
            </div>
          </div>
        </div>

        <section className="rounded-lg border bg-background p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold">Palette Result</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Copy one value or export the whole palette.
              </p>
            </div>
            {result ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void copyText("HEX list", hexList)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  HEX
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void copyText("CSS", cssOutput)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  CSS
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadText(
                      "color-palette-from-image.json",
                      jsonOutput,
                      "application/json"
                    )
                  }
                >
                  <Download className="mr-2 h-4 w-4" />
                  JSON
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={downloadPalettePng}
                >
                  <Download className="mr-2 h-4 w-4" />
                  PNG
                </Button>
              </div>
            ) : null}
          </div>

          {copiedLabel ? (
            <StatusNotice tone="success">Copied {copiedLabel}.</StatusNotice>
          ) : null}

          {message ? (
            <StatusNotice tone={state === "locked" ? "info" : "error"}>
              {state === "locked" ? <Lock className="h-4 w-4" /> : null}
              {message}
            </StatusNotice>
          ) : null}

          {!result && state === "idle" ? (
            <EmptyResult
              icon={<ImageIcon className="h-8 w-8" />}
              title="No image selected"
              text="Choose an image to generate dominant palette swatches with HEX, RGB, and HSL values."
            />
          ) : null}

          {state === "extracting" ? (
            <EmptyResult
              icon={<Loader2 className="h-8 w-8 animate-spin" />}
              title="Sampling image colors"
              text="Large images are scaled down before clustering so the browser stays responsive."
            />
          ) : null}

          {result ? (
            <div className="mt-5 space-y-5">
              <div className="grid gap-3 rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground sm:grid-cols-3">
                <span>
                  <strong className="text-foreground">File:</strong>{" "}
                  {result.fileName}
                </span>
                <span>
                  <strong className="text-foreground">Pixels:</strong>{" "}
                  {result.width} x {result.height}
                </span>
                <span>
                  <strong className="text-foreground">Swatches:</strong>{" "}
                  {result.colors.length}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {result.colors.map((color, index) => (
                  <article
                    key={`${color.hex}-${index}`}
                    className="overflow-hidden rounded-lg border"
                  >
                    <div
                      className="h-24"
                      style={{ backgroundColor: color.hex }}
                      aria-label={`Palette color ${index + 1} ${color.hex}`}
                    />
                    <div className="space-y-3 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold">Color {index + 1}</h3>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void copyText(color.hex, color.hex)}
                        >
                          <Copy className="mr-2 h-3.5 w-3.5" />
                          Copy
                        </Button>
                      </div>
                      <ValueRow
                        label="HEX"
                        value={color.hex}
                        onCopy={() => void copyText(color.hex, color.hex)}
                      />
                      <ValueRow
                        label="RGB"
                        value={color.rgbText}
                        onCopy={() =>
                          void copyText(color.rgbText, color.rgbText)
                        }
                      />
                      <ValueRow
                        label="HSL"
                        value={color.hslText}
                        onCopy={() =>
                          void copyText(color.hslText, color.hslText)
                        }
                      />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}
        </section>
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

function Toggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function ValueRow({
  label,
  onCopy,
  value,
}: {
  label: string;
  onCopy: () => void;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-muted/40 px-2 py-1.5 text-sm">
      <span className="font-medium text-muted-foreground">{label}</span>
      <code className="min-w-0 truncate text-xs">{value}</code>
      <button
        type="button"
        onClick={onCopy}
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        aria-label={`Copy ${label} value`}
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function StatusNotice({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "success" | "error" | "info";
}) {
  return (
    <div
      className={`mt-4 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : tone === "error"
          ? "border-red-200 bg-red-50 text-red-900"
          : "border-blue-200 bg-blue-50 text-blue-900"
      }`}
    >
      {tone === "success" ? <CheckCircle2 className="h-4 w-4" /> : null}
      {tone === "error" ? <AlertTriangle className="h-4 w-4" /> : null}
      {children}
    </div>
  );
}

function EmptyResult({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="rounded-full bg-background p-4 shadow-sm">{icon}</div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {text}
      </p>
    </div>
  );
}

async function decodeImage(file: File) {
  if ("createImageBitmap" in window) {
    return createImageBitmap(file);
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error("The browser could not decode this image."));
      img.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function releaseDecodedImage(image: ImageBitmap | HTMLImageElement) {
  if ("close" in image) image.close();
}

function readImagePixels(image: ImageBitmap | HTMLImageElement) {
  const sourceWidth =
    "naturalWidth" in image ? image.naturalWidth : image.width;
  const sourceHeight =
    "naturalHeight" in image ? image.naturalHeight : image.height;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("The image has no readable pixel dimensions.");
  }

  const scale = Math.min(
    1,
    maxAnalysisSize / Math.max(sourceWidth, sourceHeight)
  );
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error(
      "This browser could not create a canvas for color analysis."
    );
  }

  context.drawImage(image, 0, 0, width, height);

  return {
    pixels: context.getImageData(0, 0, width, height).data,
    sourceHeight,
    sourceWidth,
  };
}
