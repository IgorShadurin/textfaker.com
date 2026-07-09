"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  type AverageColorMode,
  type AverageColorResult,
  calculateAverageColor,
  detectAverageColorFinderFileSupport,
  getAverageColorFinderAcceptValue,
  parseHexColor,
} from "@/lib/average-color-finder";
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

type ToolState = "idle" | "loading" | "ready" | "empty" | "error" | "locked";

type ResultState = {
  fileName: string;
  fileSize: number;
  height: number;
  previewUrl: string;
  result: AverageColorResult;
  width: number;
};

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

const acceptValue = getAverageColorFinderAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxAnalysisDimension = 1800;
const toolSlug = "average-color-finder";

export function AverageColorFinderTool() {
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
  } = useToolAccess(toolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [mode, setMode] = useState<AverageColorMode>("ignore-transparent");
  const [compositeHex, setCompositeHex] = useState("#FFFFFF");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resultState, setResultState] = useState<ResultState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const resetResult = useCallback(() => {
    setResultState((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    previewUrlRef.current = null;
    setCopiedValue(null);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setCopiedValue(null);
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setMessage(null);
      setCopiedValue(null);

      if (!detectAverageColorFinderFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setSelectedFile(file);
      setState("idle");
    },
    [resetResult, resetTool, setPaymentNotice]
  );

  const findAverageColor = useCallback(async () => {
    if (!selectedFile) return;

    setState("loading");
    setMessage(null);
    setCopiedValue(null);
    resetResult();

    try {
      const decoded = await decodeImageFile(selectedFile);
      const analysis = readImagePixels(decoded);
      decoded.close?.();
      const result = calculateAverageColor(analysis.pixels, {
        mode,
        compositeColor: parseHexColor(compositeHex) ?? undefined,
      });

      if (!result) {
        setState("empty");
        setMessage(
          "No visible pixels were found with the current transparency setting. Try including transparent pixels or compositing on a background."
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
        setMessage("Average color was calculated. Sign in to view it.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "Average color was calculated. Upgrade to view more results."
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

      const previewUrl = URL.createObjectURL(selectedFile);
      previewUrlRef.current = previewUrl;
      setResultState({
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        height: analysis.sourceHeight,
        previewUrl,
        result,
        width: analysis.sourceWidth,
      });
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be decoded for average color analysis."
      );
    }
  }, [
    compositeHex,
    fetchToolAccessStatus,
    mode,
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

  const copyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(label);
    } catch {
      setCopiedValue("Copy failed");
    }
  };

  const resultValues = useMemo(() => {
    const result = resultState?.result;
    if (!result) return [];

    return [
      { label: "HEX", value: result.hex },
      { label: "RGB", value: result.cssRgb },
      { label: "HSL", value: result.cssHsl },
      { label: "HEX8", value: result.hex8 },
    ];
  }, [resultState?.result]);

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,1.05fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select an image for average color finding"
            className="rounded-xl p-5"
            onFiles={handleFiles}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="rounded-full bg-primary/10 p-3 text-primary">
                <UploadCloud className="h-7 w-7" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  Drop an image here
                </p>
                <p className="text-sm text-muted-foreground">
                  JPG, PNG, WebP, GIF, BMP, or AVIF up to 50 MB.
                </p>
              </div>
              <Button type="button" onClick={() => inputRef.current?.click()}>
                <FileImage className="mr-2 h-4 w-4" />
                Choose Image
              </Button>
            </div>
          </ToolUploadDropZone>

          <div className="grid gap-3 rounded-xl border bg-muted/25 p-4">
            <FieldLabel>Transparency handling</FieldLabel>
            <div className="grid gap-2">
              <ModeButton
                active={mode === "ignore-transparent"}
                onClick={() => setMode("ignore-transparent")}
                title="Ignore fully transparent pixels"
              >
                Best for PNGs with empty canvas areas.
              </ModeButton>
              <ModeButton
                active={mode === "include-alpha"}
                onClick={() => setMode("include-alpha")}
                title="Include alpha in the average"
              >
                Keeps transparency in HEX8, RGBA, and HSLA output.
              </ModeButton>
              <ModeButton
                active={mode === "composite"}
                onClick={() => setMode("composite")}
                title="Composite on a background"
              >
                Blends transparent pixels onto a chosen background.
              </ModeButton>
            </div>
            {mode === "composite" ? (
              <label className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3 text-sm">
                <span className="font-medium text-foreground">Background</span>
                <span className="flex items-center gap-2">
                  <input
                    type="color"
                    value={compositeHex}
                    onChange={(event) => setCompositeHex(event.target.value)}
                    className="h-9 w-12 rounded border"
                  />
                  <input
                    value={compositeHex}
                    onChange={(event) => setCompositeHex(event.target.value)}
                    className="w-24 rounded-md border bg-background px-2 py-1 font-mono text-sm"
                    maxLength={7}
                  />
                </span>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={findAverageColor}
              disabled={!selectedFile || state === "loading"}
            >
              {state === "loading" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="mr-2 h-4 w-4" />
              )}
              Find Average Color
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>

          {selectedFile ? (
            <StatusNote icon={<CheckCircle2 className="h-4 w-4" />}>
              Selected {selectedFile.name} ({formatBytes(selectedFile.size)}).
            </StatusNote>
          ) : (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              Images are decoded and averaged locally in your browser.
            </StatusNote>
          )}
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

        <div className="rounded-xl border bg-background p-4">
          {resultState ? (
            <div className="space-y-4">
              <div
                className="flex min-h-44 items-end rounded-xl border p-4"
                style={{ backgroundColor: resultState.result.cssRgb }}
              >
                <div className="rounded-lg bg-background/90 p-3 shadow-sm backdrop-blur">
                  <p className="text-xs font-medium uppercase text-muted-foreground">
                    Average color
                  </p>
                  <p className="font-mono text-2xl font-semibold text-foreground">
                    {resultState.result.hex}
                  </p>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {resultValues.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => copyValue(item.label, item.value)}
                    className="rounded-lg border p-3 text-left transition hover:border-primary"
                  >
                    <span className="mb-1 flex items-center justify-between text-xs font-medium uppercase text-muted-foreground">
                      {item.label}
                      <Copy className="h-3.5 w-3.5" />
                    </span>
                    <span className="break-all font-mono text-sm text-foreground">
                      {item.value}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <Metric
                  label="Image size"
                  value={`${resultState.width} x ${resultState.height}px`}
                />
                <Metric
                  label="Analyzed pixels"
                  value={resultState.result.processedPixels.toLocaleString()}
                />
                <Metric
                  label="Skipped transparent"
                  value={resultState.result.skippedTransparentPixels.toLocaleString()}
                />
                <Metric
                  label="Average alpha"
                  value={`${Math.round(
                    (resultState.result.averageAlpha / 255) * 100
                  )}%`}
                />
              </div>

              <div className="flex items-center gap-3 rounded-lg border bg-muted/25 p-3">
                <img
                  src={resultState.previewUrl}
                  alt=""
                  className="h-16 w-16 rounded-md object-cover"
                />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-foreground">
                    {resultState.fileName}
                  </p>
                  <p className="text-muted-foreground">
                    {formatBytes(resultState.fileSize)}
                  </p>
                </div>
              </div>

              {copiedValue ? (
                <p className="text-sm text-muted-foreground">
                  {copiedValue === "Copy failed"
                    ? "Copy failed. Select the value manually."
                    : `${copiedValue} copied.`}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <ImageIcon className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Average color result appears here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload an image, choose how transparency should be treated, and
                calculate one representative color.
              </p>
            </div>
          )}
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

function ModeButton({
  active,
  children,
  onClick,
  title,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition ${
        active ? "border-primary bg-primary/5" : "bg-background"
      }`}
    >
      <span className="block text-sm font-semibold text-foreground">
        {title}
      </span>
      <span className="text-xs text-muted-foreground">{children}</span>
    </button>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold text-foreground">{children}</p>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-mono text-sm text-foreground">{value}</p>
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
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      close: () => bitmap.close(),
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be decoded in the browser."));
    };
    element.src = url;
  });

  return {
    height: image.naturalHeight,
    source: image,
    width: image.naturalWidth,
  };
}

function readImagePixels(image: DecodedImage) {
  if (!image.width || !image.height) {
    throw new Error("This image decoded with no readable pixel size.");
  }

  const scale = Math.min(
    1,
    maxAnalysisDimension / Math.max(image.width, image.height)
  );
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Canvas pixel analysis is not available in this browser.");
  }

  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image.source, 0, 0, width, height);

  return {
    pixels: ctx.getImageData(0, 0, width, height).data,
    sourceHeight: image.height,
    sourceWidth: image.width,
  };
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
