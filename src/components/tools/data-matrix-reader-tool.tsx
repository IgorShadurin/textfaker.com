"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createDataMatrixReaderCopyText,
  createDataMatrixReadResult,
  dedupeDataMatrixResults,
  detectDataMatrixReaderFileSupport,
  formatDataMatrixConfidence,
  formatDataMatrixPoints,
  formatDataMatrixReaderFileSize,
  formatDataMatrixVisibleValue,
  getDataMatrixReaderAcceptValue,
  type DataMatrixPoint,
  type DataMatrixReadResult,
} from "@/lib/data-matrix-reader";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  ScanLine,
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

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type DecodedDataMatrixFile = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageHeight: number;
  imageWidth: number;
  previewUrl: string;
  results: DataMatrixReadResult[];
};

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

type NativeBarcodeDetector = {
  detect: (source: HTMLCanvasElement) => Promise<
    {
      boundingBox?: DOMRectReadOnly;
      confidence?: number;
      cornerPoints?: { x: number; y: number }[];
      format: string;
      rawValue: string;
    }[]
  >;
};

type NativeBarcodeDetectorConstructor = {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

const acceptValue = getDataMatrixReaderAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 32_000_000;
const toolSlug = "data-matrix-reader";

export function DataMatrixReaderTool() {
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
  const [decodedFile, setDecodedFile] = useState<DecodedDataMatrixFile | null>(
    null
  );
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const resetResult = useCallback(() => {
    setDecodedFile((current) => {
      if (current?.previewUrl) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return null;
    });
    previewUrlRef.current = null;
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult, setPaymentNotice]);

  const decodeFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("loading");
      setMessage(null);
      setCopied(false);

      if (!detectDataMatrixReaderFileSupport(file)) {
        setState("error");
        setMessage(
          "Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file with a visible Data Matrix code."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        const image = await decodeImageFile(file);

        try {
          if (!image.width || !image.height) {
            throw new Error("This image decoded with no readable pixel size.");
          }

          if (image.width * image.height > maxCanvasPixels) {
            throw new Error(
              "This image is too large for reliable browser Data Matrix decoding. Try a crop under 32 megapixels."
            );
          }

          const canvas = drawImageToCanvas(image);
          const results = dedupeDataMatrixResults([
            ...(await decodeWithNativeBarcodeDetector(canvas)),
            ...(await decodeWithZxing(canvas)),
          ]);

          if (results.length === 0) {
            setState("error");
            setMessage(
              "No readable Data Matrix code was found. Try a sharper image, crop closer to the square code while keeping its quiet zone, or confirm the symbol is not a QR code or PDF417 label."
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
            setMessage("Data Matrix decoded. Sign in to view the result.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage(
              "Data Matrix decoded. Upgrade to view more tool results."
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

          const previewUrl = URL.createObjectURL(file);
          previewUrlRef.current = previewUrl;
          setDecodedFile({
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type || "Browser-decoded image",
            imageHeight: image.height,
            imageWidth: image.width,
            previewUrl,
            results,
          });
          setState("ready");
        } finally {
          image.close?.();
        }
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded in the browser."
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
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void decodeFile(file);
  };

  const copyText = useMemo(() => {
    if (!decodedFile) return "";
    return createDataMatrixReaderCopyText(decodedFile.results, decodedFile);
  }, [decodedFile]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the decoded Data Matrix text manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an image to read Data Matrix codes"
          className="min-h-[360px]"
          disabled={state === "loading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "loading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : decodedFile ? (
              <ScanLine className="h-10 w-10" />
            ) : (
              <UploadCloud className="h-10 w-10" />
            )}
          </div>

          {decodedFile ? (
            <div
              className="mb-5 w-full max-w-sm overflow-hidden rounded-lg border bg-background"
              data-upload-no-click
            >
              <img
                src={decodedFile.previewUrl}
                alt={`${decodedFile.fileName} Data Matrix source preview`}
                className="mx-auto max-h-40 w-full object-contain"
              />
            </div>
          ) : null}

          <h2 className="text-2xl font-semibold text-foreground">
            Choose a Data Matrix image
          </h2>
          <p className="mt-2 text-muted-foreground">
            JPG, PNG, WebP, GIF, BMP, or AVIF files up to 50 MB.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={state === "loading"}
            >
              <ImageIcon className="mr-2 h-4 w-4" />
              Select image
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Images are decoded locally in the browser. No code found,
            unsupported files, and decode failures do not consume a tool use.
          </p>
          {decodedFile ? (
            <div className="mt-4 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-3 py-1">
                {decodedFile.fileName}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {formatDataMatrixReaderFileSize(decodedFile.fileSize)}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {decodedFile.imageWidth} x {decodedFile.imageHeight}px
              </span>
            </div>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-4">
          {decodedFile ? (
            <ResultPanel
              copied={copied}
              onCopy={copyAll}
              decodedFile={decodedFile}
            />
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <FileImage className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Decoded Data Matrix values appear here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload a product label, device mark, inventory tag, or
                screenshot to read Data Matrix and GS1 DataMatrix values.
              </p>
            </div>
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
  copied,
  decodedFile,
  onCopy,
}: {
  copied: boolean;
  decodedFile: DecodedDataMatrixFile;
  onCopy: () => void;
}) {
  const firstResult = decodedFile.results[0];
  const visibleFirstValue = formatDataMatrixVisibleValue(firstResult.value);
  const isCompactSingleResult =
    decodedFile.results.length === 1 &&
    visibleFirstValue.length <= 120 &&
    !visibleFirstValue.includes("\n");

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                {decodedFile.results.length === 1
                  ? "Data Matrix decoded"
                  : `${decodedFile.results.length} Data Matrix codes decoded`}
              </p>
            </div>
            {isCompactSingleResult ? (
              <p className="mt-3 break-words font-mono text-lg text-foreground">
                {visibleFirstValue}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Data Matrix results are ready. Copy all visible result text or
                review the full list below.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all decoded Data Matrix results"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Data Matrix codes" value={decodedFile.results.length} />
        <Metric
          label="Image size"
          value={`${decodedFile.imageWidth} x ${decodedFile.imageHeight}px`}
        />
        <Metric
          label="File size"
          value={formatDataMatrixReaderFileSize(decodedFile.fileSize)}
        />
        <Metric label="File type" value={decodedFile.fileType} />
      </div>

      <div className="space-y-3">
        {decodedFile.results.map((result, index) => (
          <div
            key={`${result.value}-${index}`}
            className="rounded-lg border bg-muted/20 p-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Data Matrix {index + 1}
              </p>
              <p className="mt-2 break-words font-mono text-sm text-foreground">
                {formatDataMatrixVisibleValue(result.value)}
              </p>
            </div>
            <dl className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
              <Detail label="Format" value={result.format} />
              <Detail label="Decoder" value={result.decoderSource} />
              <Detail
                label="Confidence"
                value={
                  typeof result.confidence === "number"
                    ? formatDataMatrixConfidence(result.confidence)
                    : "Not reported"
                }
              />
              <Detail
                label="Raw bytes"
                value={
                  typeof result.rawByteLength === "number"
                    ? `${result.rawByteLength} bytes`
                    : "Not reported"
                }
              />
              <Detail
                label="Points"
                value={formatDataMatrixPoints(result.points)}
              />
            </dl>
            <div className="mt-3 rounded-md border bg-background p-3">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                GS1/FNC1 hints
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {result.gs1Hints.map((hint) => (
                  <li key={`${hint.label}-${hint.value}`}>
                    <span className="font-medium text-foreground">
                      {hint.label}:
                    </span>{" "}
                    {hint.value}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
        GS1 hints are conservative text-pattern hints, not full GS1 Application
        Identifier validation. The raw decoded value remains unchanged.
      </div>

      {copied ? (
        <p className="text-sm text-muted-foreground">
          Decoded Data Matrix results copied.
        </p>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="font-medium uppercase">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words font-mono text-sm text-foreground">
        {value}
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
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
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
    try {
      const bitmap = await createImageBitmap(file);
      return {
        close: () => bitmap.close(),
        height: bitmap.height,
        source: bitmap,
        width: bitmap.width,
      };
    } catch {
      // Fall back to HTMLImageElement for browsers that reject specific formats.
    }
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("This image could not be decoded in the browser."));
      element.src = previewUrl;
    });

    return {
      close: () => URL.revokeObjectURL(previewUrl),
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}

function drawImageToCanvas(image: DecodedImage) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;

  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  if (!context) {
    throw new Error("Canvas pixel decoding is not available.");
  }

  context.drawImage(image.source, 0, 0, image.width, image.height);
  return canvas;
}

async function decodeWithNativeBarcodeDetector(canvas: HTMLCanvasElement) {
  const Detector = (
    globalThis as typeof globalThis & {
      BarcodeDetector?: NativeBarcodeDetectorConstructor;
    }
  ).BarcodeDetector;

  if (!Detector) return [];

  try {
    const supportedFormats = Detector.getSupportedFormats
      ? await Detector.getSupportedFormats()
      : ["data_matrix"];

    if (!supportedFormats.includes("data_matrix")) return [];

    const detector = new Detector({ formats: ["data_matrix"] });
    const detected = await detector.detect(canvas);

    return detected
      .filter((result) => result.rawValue && result.format === "data_matrix")
      .map((result) =>
        createDataMatrixReadResult({
          confidence: result.confidence,
          decoderSource: "BarcodeDetector",
          points: normalizeNativePoints(result),
          value: result.rawValue,
        })
      );
  } catch {
    return [];
  }
}

async function decodeWithZxing(canvas: HTMLCanvasElement) {
  const hints = new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.DATA_MATRIX]],
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const reader = new BrowserMultiFormatReader(hints);
  const attempts = createCanvasAttempts(canvas);
  const results: DataMatrixReadResult[] = [];

  for (const attempt of attempts) {
    try {
      const decoded = reader.decodeFromCanvas(attempt);

      if (decoded.getBarcodeFormat() !== BarcodeFormat.DATA_MATRIX) {
        continue;
      }

      results.push(
        createDataMatrixReadResult({
          decoderSource: "ZXing",
          points: decoded.getResultPoints()?.map((point) => ({
            x: point.getX(),
            y: point.getY(),
          })),
          rawByteLength: decoded.getRawBytes()?.length,
          value: decoded.getText(),
        })
      );
    } catch {
      // Continue trying rotated and contrast-adjusted versions.
    }
  }

  return dedupeDataMatrixResults(results);
}

function normalizeNativePoints(result: {
  boundingBox?: DOMRectReadOnly;
  cornerPoints?: { x: number; y: number }[];
}): DataMatrixPoint[] | undefined {
  if (result.cornerPoints?.length) return result.cornerPoints;

  if (!result.boundingBox) return undefined;

  const box = result.boundingBox;
  return [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x + box.width, y: box.y + box.height },
    { x: box.x, y: box.y + box.height },
  ];
}

function createCanvasAttempts(canvas: HTMLCanvasElement) {
  return [
    canvas,
    createContrastCanvas(canvas),
    createRotatedCanvas(canvas, 90),
    createRotatedCanvas(canvas, 180),
    createRotatedCanvas(canvas, 270),
  ];
}

function createContrastCanvas(source: HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) return source;

  context.drawImage(source, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let index = 0; index < data.length; index += 4) {
    const luminance =
      0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
    const value = luminance >= 128 ? 255 : 0;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

function createRotatedCanvas(
  source: HTMLCanvasElement,
  degrees: 90 | 180 | 270
) {
  const canvas = document.createElement("canvas");
  const swapsAxes = degrees === 90 || degrees === 270;
  canvas.width = swapsAxes ? source.height : source.width;
  canvas.height = swapsAxes ? source.width : source.height;

  const context = canvas.getContext("2d");
  if (!context) return source;

  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(source, -source.width / 2, -source.height / 2);

  return canvas;
}
