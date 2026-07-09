"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createBarcodeReaderCopyText,
  createBarcodeReadResult,
  dedupeBarcodeResults,
  detectBarcodeReaderFileSupport,
  formatBarcodeCheckDigitStatus,
  formatBarcodeConfidence,
  formatBarcodeReaderFileSize,
  getBarcodeReaderAcceptValue,
  type BarcodeReadResult,
} from "@/lib/barcode-reader";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { BrowserMultiFormatReader } from "@zxing/browser";
import {
  AlertTriangle,
  Barcode,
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

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type DecodedBarcodeFile = {
  fileName: string;
  fileSize: number;
  fileType: string;
  imageHeight: number;
  imageWidth: number;
  previewUrl: string;
  results: BarcodeReadResult[];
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
      format: string;
      rawValue: string;
    }[]
  >;
};

type NativeBarcodeDetectorConstructor = {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

const acceptValue = getBarcodeReaderAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 32_000_000;
const toolSlug = "barcode-reader-from-image";

const nativeFormatCandidates = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "codabar",
  "qr_code",
  "data_matrix",
  "pdf417",
  "aztec",
];

const zxingFormats = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_93,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.PDF_417,
  BarcodeFormat.AZTEC,
];

export function BarcodeReaderFromImageTool() {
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
  const [decodedFile, setDecodedFile] = useState<DecodedBarcodeFile | null>(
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

      if (!detectBarcodeReaderFileSupport(file)) {
        setState("error");
        setMessage(
          "Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file with a visible barcode."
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
              "This image is too large for reliable browser barcode decoding. Try a crop under 32 megapixels."
            );
          }

          const canvas = drawImageToCanvas(image);
          const results = dedupeBarcodeResults([
            ...(await decodeWithNativeBarcodeDetector(canvas)),
            ...(await decodeWithZxing(canvas)),
          ]);

          if (results.length === 0) {
            setState("error");
            setMessage(
              "No readable barcode was found. Try a sharper image, crop closer to the barcode, or improve contrast."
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
            setMessage("Barcode decoded. Sign in to view the result.");
            setShowLoginRequiredModal(true);
            return;
          }

          if (accessSnapshot.access === "needs_payment") {
            setState("locked");
            setMessage("Barcode decoded. Upgrade to view more tool results.");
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
    return createBarcodeReaderCopyText(decodedFile.results, decodedFile);
  }, [decodedFile]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the decoded barcode text manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an image to read barcodes"
          className="min-h-[360px]"
          disabled={state === "loading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
            {state === "loading" ? (
              <Loader2 className="h-10 w-10 animate-spin" />
            ) : decodedFile ? (
              <Barcode className="h-10 w-10" />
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
                alt={`${decodedFile.fileName} barcode source preview`}
                className="mx-auto max-h-40 w-full object-contain"
              />
            </div>
          ) : null}

          <h2 className="text-2xl font-semibold text-foreground">
            Choose a barcode image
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
            Images are decoded locally in the browser. A tool use is counted
            only when at least one barcode is decoded.
          </p>
          {decodedFile ? (
            <div className="mt-4 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-3 py-1">
                {decodedFile.fileName}
              </span>
              <span className="rounded-md border bg-background px-3 py-1">
                {formatBarcodeReaderFileSize(decodedFile.fileSize)}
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
                Decoded barcodes appear here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload a product photo, shipping label, inventory tag, or
                screenshot to read common 1D barcodes and supported 2D codes.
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
  decodedFile: DecodedBarcodeFile;
  onCopy: () => void;
}) {
  const firstResult = decodedFile.results[0];
  const isCompactSingleResult =
    decodedFile.results.length === 1 &&
    firstResult.text.length <= 80 &&
    !firstResult.text.includes("\n");

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                {decodedFile.results.length === 1
                  ? "Barcode decoded"
                  : `${decodedFile.results.length} barcodes decoded`}
              </p>
            </div>
            {isCompactSingleResult ? (
              <p className="mt-3 break-words font-mono text-lg text-foreground">
                {firstResult.text}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Barcode results are ready. Copy all visible result text or
                review the full list below.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all decoded barcode results"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Barcodes decoded" value={decodedFile.results.length} />
        <Metric
          label="Image size"
          value={`${decodedFile.imageWidth} x ${decodedFile.imageHeight}px`}
        />
        <Metric
          label="File size"
          value={formatBarcodeReaderFileSize(decodedFile.fileSize)}
        />
        <Metric label="File type" value={decodedFile.fileType} />
      </div>

      <div className="space-y-3">
        {decodedFile.results.map((result, index) => (
          <div
            key={`${result.format}-${result.text}-${index}`}
            className="rounded-lg border bg-muted/20 p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Barcode {index + 1}: {result.format}
                </p>
                <p className="mt-2 break-words font-mono text-sm text-foreground">
                  {result.text}
                </p>
              </div>
            </div>
            <dl className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
              <div>
                <dt className="font-medium uppercase">Confidence</dt>
                <dd>
                  {typeof result.confidence === "number"
                    ? formatBarcodeConfidence(result.confidence)
                    : "Not reported"}
                </dd>
              </div>
              <div>
                <dt className="font-medium uppercase">Check digit</dt>
                <dd>
                  {formatBarcodeCheckDigitStatus(result.checkDigitStatus)}
                </dd>
              </div>
              <div>
                <dt className="font-medium uppercase">Decoder</dt>
                <dd>{result.source}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
        Barcode decoding reads the encoded value only. It does not look up
        product names, prices, owners, shipments, or inventory records.
      </div>

      {copied ? (
        <p className="text-sm text-muted-foreground">
          Decoded barcode results copied.
        </p>
      ) : null}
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
      : nativeFormatCandidates;
    const formats = nativeFormatCandidates.filter((format) =>
      supportedFormats.includes(format)
    );

    if (formats.length === 0) return [];

    const detector = new Detector({ formats });
    const detected = await detector.detect(canvas);

    return detected
      .filter((result) => result.rawValue)
      .map((result) =>
        createBarcodeReadResult({
          confidence: result.confidence,
          format: result.format,
          source: "BarcodeDetector",
          text: result.rawValue,
        })
      );
  } catch {
    return [];
  }
}

async function decodeWithZxing(canvas: HTMLCanvasElement) {
  const hints = new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, zxingFormats],
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const reader = new BrowserMultiFormatReader(hints);
  const attempts = createCanvasAttempts(canvas);
  const results: BarcodeReadResult[] = [];

  for (const attempt of attempts) {
    try {
      const decoded = reader.decodeFromCanvas(attempt);
      const barcodeFormat = BarcodeFormat[decoded.getBarcodeFormat()];

      results.push(
        createBarcodeReadResult({
          format: barcodeFormat,
          source: "ZXing",
          text: decoded.getText(),
        })
      );
    } catch {
      // Continue trying rotated and contrast-adjusted versions.
    }
  }

  return dedupeBarcodeResults(results);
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
