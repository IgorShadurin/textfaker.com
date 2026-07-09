"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  clampImageCoordinate,
  detectImageColorPickerFileSupport,
  getImageColorPickerAcceptValue,
  imageColorPickerSupportedFileTypes,
  rgbToHex,
  rgbaToCssHsl,
  rgbaToCssRgb,
  rgbaToHex8,
  type ImageColorRgba,
} from "@/lib/image-color-picker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Crosshair,
  FileImage,
  FileSearch,
  Image as ImageIcon,
  Loader2,
  Lock,
  MousePointer2,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import {
  type ClipboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "loading" | "ready" | "picked" | "error" | "locked";

type LoadedImage = {
  fileName: string;
  height: number;
  previewUrl: string;
  width: number;
};

type PickedColor = {
  color: ImageColorRgba;
  cssHsl: string;
  cssRgb: string;
  hex: string;
  hex8: string;
  x: number;
  y: number;
};

type HoverSample = {
  color: ImageColorRgba;
  x: number;
  y: number;
};

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

const acceptValue = getImageColorPickerAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 32_000_000;
const toolSlug = "image-color-picker";

export function ImageColorPickerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewImageRef = useRef<HTMLImageElement>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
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
  const [loadedImage, setLoadedImage] = useState<LoadedImage | null>(null);
  const [pickedColor, setPickedColor] = useState<PickedColor | null>(null);
  const [hoverSample, setHoverSample] = useState<HoverSample | null>(null);
  const [recentColors, setRecentColors] = useState<PickedColor[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const loupe = loupeCanvasRef.current;
    const source = canvasRef.current;

    if (!loupe || !source || !hoverSample) return;

    const ctx = loupe.getContext("2d");
    if (!ctx) return;

    const sampleSize = 15;
    const half = Math.floor(sampleSize / 2);
    const sourceX = Math.min(
      Math.max(hoverSample.x - half, 0),
      Math.max(source.width - sampleSize, 0)
    );
    const sourceY = Math.min(
      Math.max(hoverSample.y - half, 0),
      Math.max(source.height - sampleSize, 0)
    );

    ctx.clearRect(0, 0, loupe.width, loupe.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      source,
      sourceX,
      sourceY,
      Math.min(sampleSize, source.width),
      Math.min(sampleSize, source.height),
      0,
      0,
      loupe.width,
      loupe.height
    );
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(loupe.width / 2 - 5, loupe.height / 2 - 5, 10, 10);
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.lineWidth = 1;
    ctx.strokeRect(loupe.width / 2 - 6, loupe.height / 2 - 6, 12, 12);
  }, [hoverSample]);

  const resetTool = useCallback(() => {
    setState("idle");
    setLoadedImage(null);
    setPickedColor(null);
    setHoverSample(null);
    setRecentColors([]);
    setMessage(null);
    setCopiedValue(null);

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const loadFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      setCopiedValue(null);
      setPickedColor(null);
      setHoverSample(null);
      setMessage(null);

      if (!detectImageColorPickerFileSupport(file)) {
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

      setState("loading");

      try {
        const decoded = await decodeImageFile(file);
        const width = decoded.width;
        const height = decoded.height;

        if (!width || !height) {
          decoded.close?.();
          throw new Error("This image decoded with no readable pixel size.");
        }

        if (width * height > maxCanvasPixels) {
          decoded.close?.();
          throw new Error(
            "This image is too large for reliable browser pixel sampling. Try an image under 32 megapixels."
          );
        }

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d", { willReadFrequently: true });

        if (!canvas || !ctx) {
          decoded.close?.();
          throw new Error("Canvas pixel sampling is not available.");
        }

        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(decoded.source, 0, 0);
        decoded.close?.();

        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const previewUrl = URL.createObjectURL(file);
        previewUrlRef.current = previewUrl;
        setLoadedImage({ fileName: file.name, height, previewUrl, width });
        setState("ready");
      } catch (error) {
        console.error(error);
        resetTool();
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded in the browser."
        );
      }
    },
    [resetTool, setPaymentNotice]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void loadFile(file);
  };

  const readSampleFromPointer = useCallback(
    (event: PointerEvent<HTMLImageElement>) => {
      const image = previewImageRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d", { willReadFrequently: true });

      if (!image || !canvas || !ctx || !loadedImage) {
        return null;
      }

      const rect = image.getBoundingClientRect();
      const x = clampImageCoordinate(
        ((event.clientX - rect.left) / rect.width) * loadedImage.width,
        loadedImage.width
      );
      const y = clampImageCoordinate(
        ((event.clientY - rect.top) / rect.height) * loadedImage.height,
        loadedImage.height
      );
      const data = ctx.getImageData(x, y, 1, 1).data;
      const color = {
        r: data[0] ?? 0,
        g: data[1] ?? 0,
        b: data[2] ?? 0,
        a: data[3] ?? 255,
      };

      return { color, x, y };
    },
    [loadedImage]
  );

  const handlePointerMove = (event: PointerEvent<HTMLImageElement>) => {
    const sample = readSampleFromPointer(event);
    if (sample) setHoverSample(sample);
  };

  const pickColor = useCallback(
    async (event: PointerEvent<HTMLImageElement>) => {
      const sample = readSampleFromPointer(event);
      if (!sample) return;

      setPaymentNotice(null);
      setCopiedValue(null);

      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage("Color was picked. Sign in to view the values.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage("Color was picked. Upgrade to keep picking colors.");
        setShowPaymentRequiredModal(true);
        return;
      }

      const picked = buildPickedColor(sample.color, sample.x, sample.y);
      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setPickedColor(picked);
      setRecentColors((current) =>
        [
          picked,
          ...current.filter(
            (item) =>
              item.hex8 !== picked.hex8 ||
              item.x !== picked.x ||
              item.y !== picked.y
          ),
        ].slice(0, 8)
      );
      setState("picked");
    },
    [
      fetchToolAccessStatus,
      readSampleFromPointer,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const copyValue = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedValue(label);
    window.setTimeout(() => setCopiedValue(null), 1500);
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const file = Array.from(event.clipboardData.files).find((item) =>
      item.type.startsWith("image/")
    );

    if (file) {
      event.preventDefault();
      void loadFile(file);
    }
  };

  const outputRows = useMemo(() => {
    if (!pickedColor) return [];

    return [
      { label: "HEX", value: pickedColor.hex },
      { label: "RGB", value: pickedColor.cssRgb },
      { label: "HSL", value: pickedColor.cssHsl },
      { label: "HEX8", value: pickedColor.hex8 },
      {
        label: "Coordinates",
        value: `x ${pickedColor.x}, y ${pickedColor.y}`,
      },
      { label: "Alpha", value: String(pickedColor.color.a) },
    ];
  }, [pickedColor]);

  return (
    <>
      <div className="mb-4 space-y-3">
        {paymentNotice ? (
          <Notice tone={paymentNotice.tone}>{paymentNotice.text}</Notice>
        ) : null}
        {isProcessingPayment ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        ) : null}
      </div>

      <SupportedFileTypes />

      <div
        className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]"
        onPaste={handlePaste}
      >
        <div className="space-y-4">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select an image for color picking"
            className="block min-h-0 rounded-lg border bg-background p-4 text-left md:p-5"
            onFiles={handleFiles}
          >
            <canvas ref={canvasRef} className="hidden" />

            {!loadedImage ? (
              <div className="flex min-h-96 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 p-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
                  {state === "loading" ? (
                    <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
                  ) : (
                    <UploadCloud className="h-9 w-9 text-muted-foreground" />
                  )}
                </div>
                <h2 className="mt-5 text-xl font-semibold">Choose an image</h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  Drag and drop, paste, or select a JPG, PNG, WebP, GIF, BMP, or
                  AVIF image up to 50 MB.
                </p>
                <Button
                  type="button"
                  className="mt-5"
                  onClick={() => inputRef.current?.click()}
                >
                  <FileSearch className="h-4 w-4" />
                  Select image
                </Button>
              </div>
            ) : (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Click or tap a pixel
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {loadedImage.fileName} - {loadedImage.width} x{" "}
                      {loadedImage.height} px
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => inputRef.current?.click()}
                    >
                      <FileImage className="h-4 w-4" />
                      Change image
                    </Button>
                    <Button type="button" variant="outline" onClick={resetTool}>
                      <RotateCcw className="h-4 w-4" />
                      Reset
                    </Button>
                  </div>
                </div>

                <div
                  data-upload-no-click
                  className="relative overflow-hidden rounded-lg border bg-muted/20"
                >
                  <img
                    ref={previewImageRef}
                    src={loadedImage.previewUrl}
                    alt=""
                    className="max-h-[70vh] w-full cursor-crosshair object-contain"
                    draggable={false}
                    onPointerDown={(event) => void pickColor(event)}
                    onPointerMove={handlePointerMove}
                    onPointerLeave={() => setHoverSample(null)}
                  />
                  {hoverSample ? (
                    <div className="pointer-events-none absolute left-3 top-3 rounded-lg border bg-background/95 p-2 shadow-sm">
                      <canvas
                        ref={loupeCanvasRef}
                        width={120}
                        height={120}
                        className="h-24 w-24 rounded-md border [image-rendering:pixelated]"
                      />
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <span
                          className="h-5 w-5 rounded border"
                          style={{
                            backgroundColor: rgbaToCssRgb(hoverSample.color),
                          }}
                        />
                        <span className="font-mono">
                          {rgbToHex(hoverSample.color)}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  Images are decoded and sampled locally in your browser.
                </div>
              </div>
            )}
          </ToolUploadDropZone>
        </div>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Picked color</h2>
              <p className="text-sm text-muted-foreground">
                HEX, RGB, HSL, alpha, and pixel coordinate.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<MousePointer2 className="h-5 w-5" />}
                title="No image selected"
                text="Choose an image, then click or tap a pixel to read its color values."
              />
            ) : null}

            {state === "loading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Loading image"
                text="Decoding the file locally and preparing the canvas for pixel sampling."
              />
            ) : null}

            {state === "ready" ? (
              <StatusMessage
                icon={<Crosshair className="h-5 w-5" />}
                title="Ready to pick"
                text="Click or tap the preview to sample the exact browser-rendered pixel under the pointer."
              />
            ) : null}

            {state === "picked" && pickedColor ? (
              <div className="space-y-5">
                <div className="overflow-hidden rounded-lg border">
                  <div
                    className="h-28"
                    style={{ backgroundColor: pickedColor.cssRgb }}
                  />
                  <div className="p-4">
                    <div className="font-mono text-2xl font-semibold">
                      {pickedColor.hex}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Pixel x {pickedColor.x}, y {pickedColor.y}
                    </p>
                  </div>
                </div>

                <div className="grid gap-2">
                  {outputRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid gap-2 rounded-md border bg-muted/20 p-3 sm:grid-cols-[92px_minmax(0,1fr)_auto]"
                    >
                      <div className="text-xs font-medium uppercase text-muted-foreground">
                        {row.label}
                      </div>
                      <div className="break-words font-mono text-sm">
                        {row.value}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void copyValue(row.label, row.value)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedValue === row.label ? "Copied" : "Copy"}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not pick a color"
                text={message || "Try another supported image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this color."}
              />
            ) : null}
          </div>

          {recentColors.length > 0 ? (
            <section className="mt-6">
              <h3 className="text-sm font-semibold">Recent picks</h3>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {recentColors.map((item) => (
                  <button
                    key={`${item.hex8}-${item.x}-${item.y}`}
                    type="button"
                    title={`${item.hex} at x ${item.x}, y ${item.y}`}
                    className="h-12 rounded-md border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ backgroundColor: item.cssRgb }}
                    onClick={() => setPickedColor(item)}
                  >
                    <span className="sr-only">
                      Select recent color {item.hex}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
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

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        The picker uses browser image decoding and canvas pixels, so support
        follows the image formats your browser can decode safely.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-6">
        {imageColorPickerSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
            className="rounded-md border bg-muted/20 p-3"
          >
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {fileType.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatusMessage({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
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

function Notice({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "success" | "error" | "info";
}) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 text-sm ${
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : tone === "error"
          ? "border-red-200 bg-red-50 text-red-900"
          : "border-blue-200 bg-blue-50 text-blue-900"
      }`}
    >
      <span className="inline-flex items-center gap-2 font-medium">
        {tone === "success" ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : (
          <AlertTriangle className="h-4 w-4" />
        )}
        {children}
      </span>
    </div>
  );
}

function buildPickedColor(
  color: ImageColorRgba,
  x: number,
  y: number
): PickedColor {
  return {
    color,
    cssHsl: rgbaToCssHsl(color),
    cssRgb: rgbaToCssRgb(color),
    hex: rgbToHex(color),
    hex8: rgbaToHex8(color),
    x,
    y,
  };
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await window.createImageBitmap(file);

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
      reject(new Error("This image could not be decoded by the browser."));
    };
    element.src = url;
  });

  return {
    height: image.naturalHeight,
    source: image,
    width: image.naturalWidth,
  };
}
