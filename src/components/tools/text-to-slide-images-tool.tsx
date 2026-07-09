"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildSlideRenderModels,
  estimateFontSize,
  estimateLineHeight,
  fitCoverRect,
  getSlideImageFileName,
  splitTextToSlides,
  textToSlideImageFormats,
  textToSlideImageStyles,
  textToSlideImagesDefaultText,
  type SlideImageFormatId,
  type SlideImageStyleId,
  type SlideRenderModel,
  type TextSlide,
} from "@/lib/text-to-slide-images";
import { zipSync } from "fflate";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  ImageIcon,
  Loader2,
  RefreshCcw,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type BackgroundFile = {
  id: string;
  name: string;
  url: string;
};

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

const toolSlug = "text-to-slide-images";
const backgroundAccept =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

export function TextToSlideImagesTool() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [text, setText] = useState(textToSlideImagesDefaultText);
  const [formatId, setFormatId] = useState<SlideImageFormatId>("square");
  const [styleId, setStyleId] = useState<SlideImageStyleId>("editorial");
  const [backgrounds, setBackgrounds] = useState<BackgroundFile[]>([]);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [exportAccessGranted, setExportAccessGranted] = useState(false);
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

  const slides = useMemo(() => splitTextToSlides(text), [text]);
  const models = useMemo(
    () =>
      buildSlideRenderModels({
        backgroundUrls: backgrounds.map((background) => background.url),
        formatId,
        slides,
        styleId,
      }),
    [backgrounds, formatId, slides, styleId]
  );

  const selectedFormat = textToSlideImageFormats.find(
    (format) => format.id === formatId
  )!;
  const selectedStyle = textToSlideImageStyles.find(
    (style) => style.id === styleId
  )!;
  const isBusy =
    state === "loading" || isCreatingCheckoutSession || isProcessingPayment;

  useEffect(() => {
    return () => {
      for (const background of backgrounds) URL.revokeObjectURL(background.url);
    };
  }, [backgrounds]);

  const resetTool = useCallback(() => {
    setBackgrounds((current) => {
      for (const background of current) URL.revokeObjectURL(background.url);
      return [];
    });
    setText(textToSlideImagesDefaultText);
    setFormatId("square");
    setStyleId("editorial");
    setState("idle");
    setMessage(null);
    setExportAccessGranted(false);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const handleBackgrounds = (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;

    const unsupported = files.find((file) => !isSupportedBackground(file));
    if (unsupported) {
      setState("error");
      setMessage(
        `${unsupported.name} is not supported. Choose JPG, PNG, or WebP backgrounds.`
      );
      return;
    }

    const nextBackgrounds = files.slice(0, 12).map((file, index) => ({
      id: `${file.name}-${file.lastModified}-${index}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }));

    setBackgrounds((current) => {
      for (const background of current) URL.revokeObjectURL(background.url);
      return nextBackgrounds;
    });
    setState("idle");
    setMessage(
      `${nextBackgrounds.length} background image${
        nextBackgrounds.length === 1 ? "" : "s"
      } loaded.`
    );
  };

  const clearBackgrounds = () => {
    setBackgrounds((current) => {
      for (const background of current) URL.revokeObjectURL(background.url);
      return [];
    });
    if (inputRef.current) inputRef.current.value = "";
    setMessage("Backgrounds removed.");
  };

  const ensureExportAccess = async () => {
    if (exportAccessGranted) return true;

    const accessSnapshot = await fetchToolAccessStatus();
    if (!accessSnapshot) {
      setState("error");
      setMessage("Failed to check tool access. Please try again.");
      return false;
    }
    if (accessSnapshot.access === "needs_login") {
      setState("locked");
      setMessage("Slides are ready. Sign in to download them.");
      setShowLoginRequiredModal(true);
      return false;
    }
    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("Slides are ready. Upgrade to keep downloading.");
      setShowPaymentRequiredModal(true);
      return false;
    }

    const recordedUse = await recordToolUse();
    if (!recordedUse) {
      setState("error");
      setMessage("Failed to record this tool use. Please try again.");
      return false;
    }

    setExportAccessGranted(true);
    return true;
  };

  const downloadSlide = async (model: SlideRenderModel) => {
    if (!(await ensureExportAccess())) return;
    setState("loading");
    setMessage(null);

    try {
      const blob = await renderSlidePng(model);
      downloadBlob(blob, getSlideImageFileName(model.slide));
      setState("ready");
      setMessage(`Downloaded ${getSlideImageFileName(model.slide)}.`);
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error ? error.message : "Could not export this slide."
      );
    }
  };

  const downloadZip = async () => {
    if (models.length === 0) {
      setState("error");
      setMessage("Write at least one slide before exporting.");
      return;
    }
    if (!(await ensureExportAccess())) return;
    setState("loading");
    setMessage(null);

    try {
      const files: Record<string, Uint8Array> = {};
      for (const model of models) {
        const blob = await renderSlidePng(model);
        files[getSlideImageFileName(model.slide)] = new Uint8Array(
          await blob.arrayBuffer()
        );
      }
      const zipBytes = zipSync(files, { level: 6 });
      downloadBlob(
        new Blob([zipBytes], { type: "application/zip" }),
        "text-to-slide-images.zip"
      );
      setState("ready");
      setMessage(
        `Downloaded ${models.length} slide${
          models.length === 1 ? "" : "s"
        } as a ZIP.`
      );
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not export the ZIP archive."
      );
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <section className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="text-to-slide-images-input"
                className="text-sm font-medium"
              >
                Slide text
              </label>
              <textarea
                id="text-to-slide-images-input"
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setState("idle");
                  setMessage(null);
                }}
                className="min-h-72 w-full resize-y rounded-lg border bg-background p-4 text-sm leading-6 outline-none transition focus:border-foreground/50 focus:ring-2 focus:ring-ring"
                spellCheck
              />
              <p className="text-sm leading-6 text-muted-foreground">
                Use a blank line between blocks of text. Each block becomes a
                separate image slide.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Canvas</legend>
                <div className="grid gap-2">
                  {textToSlideImageFormats.map((format) => (
                    <label
                      key={format.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition hover:bg-muted/40 has-[:checked]:border-foreground has-[:checked]:bg-muted/50"
                    >
                      <input
                        type="radio"
                        name="text-to-slide-images-format"
                        value={format.id}
                        checked={formatId === format.id}
                        onChange={() => setFormatId(format.id)}
                        className="mt-1"
                      />
                      <span>
                        <span className="block font-medium">
                          {format.label}
                        </span>
                        <span className="block text-muted-foreground">
                          {format.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Style</legend>
                <div className="grid gap-2">
                  {textToSlideImageStyles.map((style) => (
                    <label
                      key={style.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition hover:bg-muted/40 has-[:checked]:border-foreground has-[:checked]:bg-muted/50"
                    >
                      <input
                        type="radio"
                        name="text-to-slide-images-style"
                        value={style.id}
                        checked={styleId === style.id}
                        onChange={() => setStyleId(style.id)}
                        className="mt-1"
                      />
                      <span>
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            aria-hidden
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: style.accent }}
                          />
                          {style.label}
                        </span>
                        <span className="block text-muted-foreground">
                          {style.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <ToolUploadDropZone
              accept={backgroundAccept}
              ariaLabel="Choose or drop background images"
              className="min-h-52"
              disabled={isBusy}
              inputRef={inputRef}
              multiple
              onFiles={handleBackgrounds}
            >
              <div className="flex max-w-lg flex-col items-center gap-3">
                <div className="rounded-full bg-background p-4 shadow-sm">
                  <UploadCloud className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-lg font-semibold">
                    Upload optional backgrounds
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    Choose JPG, PNG, or WebP images. They are assigned to slides
                    in order and reused if there are fewer backgrounds than
                    slides.
                  </p>
                </div>
              </div>
            </ToolUploadDropZone>

            {backgrounds.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {backgrounds.map((background, index) => (
                  <span
                    key={background.id}
                    className="rounded-full border bg-muted/40 px-3 py-1 text-xs"
                  >
                    {index + 1}. {background.name}
                  </span>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearBackgrounds}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear
                </Button>
              </div>
            ) : null}
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Live slides</h2>
                <p className="text-sm text-muted-foreground">
                  {models.length} slide{models.length === 1 ? "" : "s"} at{" "}
                  {selectedFormat.width} x {selectedFormat.height}px using{" "}
                  {selectedStyle.label}.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetTool}
                  className="gap-2"
                  disabled={isBusy}
                >
                  <RefreshCcw className="h-4 w-4" />
                  Reset
                </Button>
                <Button
                  type="button"
                  onClick={downloadZip}
                  className="gap-2"
                  disabled={isBusy || models.length === 0}
                >
                  {state === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileArchive className="h-4 w-4" />
                  )}
                  Download ZIP
                </Button>
              </div>
            </div>

            <StatusMessage
              state={state}
              message={paymentNotice?.text ?? message}
            />

            {models.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {models.map((model) => (
                  <SlidePreview
                    key={model.slide.id}
                    model={model}
                    onDownload={() => void downloadSlide(model)}
                    busy={isBusy}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center">
                <ImageIcon className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-3 text-sm text-muted-foreground">
                  Write a sentence or two to create your first slide.
                </p>
              </div>
            )}
          </section>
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

function SlidePreview({
  busy,
  model,
  onDownload,
}: {
  busy: boolean;
  model: SlideRenderModel;
  onDownload: () => void;
}) {
  const backgroundImage = model.backgroundUrl
    ? `url(${model.backgroundUrl})`
    : model.style.background;
  const text = displayText(model.slide, model.style.textTransform);

  return (
    <article className="overflow-hidden rounded-lg border bg-background">
      <div
        className="relative grid place-items-center overflow-hidden"
        style={{
          aspectRatio: `${model.format.width} / ${model.format.height}`,
          backgroundImage,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: model.backgroundUrl
              ? "linear-gradient(135deg, rgba(0,0,0,0.18), rgba(255,255,255,0.08))"
              : "transparent",
          }}
        />
        <div
          className="relative m-[8%] flex h-[78%] w-[78%] flex-col justify-between rounded-md border p-[7%]"
          style={{
            backgroundColor: model.style.overlay,
            borderColor: `${model.style.accent}66`,
            color: model.style.foreground,
            fontFamily: model.style.fontFamily,
            textShadow: model.style.textShadow,
          }}
        >
          <Sparkles className="h-5 w-5" style={{ color: model.style.accent }} />
          <p
            className="whitespace-pre-line text-balance text-[clamp(1.25rem,6vw,3.25rem)] font-bold leading-[1.08]"
            style={{ letterSpacing: 0 }}
          >
            {text}
          </p>
          <p
            className="text-xs font-semibold uppercase tracking-normal"
            style={{ color: model.style.muted, letterSpacing: 0 }}
          >
            Slide {model.slide.index + 1}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{model.slide.title}</p>
          <p className="text-xs text-muted-foreground">
            {getSlideImageFileName(model.slide)}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDownload}
          disabled={busy}
          className="shrink-0 gap-2"
        >
          <Download className="h-4 w-4" />
          PNG
        </Button>
      </div>
    </article>
  );
}

function StatusMessage({
  message,
  state,
}: {
  message: string | null;
  state: ToolState;
}) {
  if (!message) return null;

  const isError = state === "error" || state === "locked";
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        isError
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-emerald-300 bg-emerald-50 text-emerald-950"
      }`}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-4 w-4" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4" />
      )}
      <span>{message}</span>
    </div>
  );
}

async function renderSlidePng(model: SlideRenderModel) {
  const canvas = document.createElement("canvas");
  canvas.width = model.format.width;
  canvas.height = model.format.height;
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Canvas export is not available in this browser.");

  if (model.backgroundUrl) {
    const image = await loadImage(model.backgroundUrl);
    const rect = fitCoverRect(
      image.naturalWidth,
      image.naturalHeight,
      canvas.width,
      canvas.height
    );
    context.drawImage(image, rect.x, rect.y, rect.width, rect.height);
    context.fillStyle = "rgba(0, 0, 0, 0.12)";
    context.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    drawFallbackBackground(context, model);
  }

  drawSlideText(context, model);
  return canvasToBlob(canvas, "image/png");
}

function drawFallbackBackground(
  context: CanvasRenderingContext2D,
  model: SlideRenderModel
) {
  const gradient = context.createLinearGradient(
    0,
    0,
    model.format.width,
    model.format.height
  );
  const palette = paletteForStyle(model.style.id);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(1, palette[1]);
  context.fillStyle = gradient;
  context.fillRect(0, 0, model.format.width, model.format.height);

  context.fillStyle = model.style.accent;
  context.globalAlpha = 0.12;
  context.beginPath();
  context.arc(
    model.format.width * 0.82,
    model.format.height * 0.2,
    model.format.width * 0.18,
    0,
    Math.PI * 2
  );
  context.fill();
  context.globalAlpha = 1;
}

function drawSlideText(
  context: CanvasRenderingContext2D,
  model: SlideRenderModel
) {
  const margin = Math.round(
    Math.min(model.format.width, model.format.height) * 0.08
  );
  const panelX = margin;
  const panelY = margin;
  const panelWidth = model.format.width - margin * 2;
  const panelHeight = model.format.height - margin * 2;
  const radius = Math.round(
    Math.min(model.format.width, model.format.height) * 0.025
  );

  context.fillStyle = model.style.overlay;
  roundedRect(context, panelX, panelY, panelWidth, panelHeight, radius);
  context.fill();

  context.strokeStyle = `${model.style.accent}99`;
  context.lineWidth = Math.max(4, Math.round(model.format.width * 0.006));
  context.stroke();

  const fontSize = estimateFontSize(model.slide.text, model.format);
  const lineHeight = estimateLineHeight(fontSize);
  const text = displayText(model.slide, model.style.textTransform);
  const maxWidth = panelWidth * 0.78;
  const lines = wrapText(
    context,
    text,
    maxWidth,
    fontSize,
    model.style.fontFamily
  );
  const textHeight = lines.length * lineHeight;
  const startY = panelY + panelHeight / 2 - textHeight / 2 + lineHeight * 0.78;

  context.font = `700 ${fontSize}px ${model.style.fontFamily}`;
  context.fillStyle = model.style.foreground;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  if (model.style.textShadow !== "none") {
    context.shadowColor = "rgba(0, 0, 0, 0.22)";
    context.shadowBlur = Math.round(fontSize * 0.16);
    context.shadowOffsetY = Math.round(fontSize * 0.04);
  }

  const textX = panelX + panelWidth * 0.11;
  lines.forEach((line, index) => {
    context.fillText(line, textX, startY + index * lineHeight);
  });

  context.shadowColor = "transparent";
  context.fillStyle = model.style.accent;
  context.fillRect(
    textX,
    panelY + panelHeight * 0.12,
    panelWidth * 0.18,
    Math.max(8, model.format.height * 0.006)
  );

  context.font = `600 ${Math.round(fontSize * 0.26)}px ${
    model.style.fontFamily
  }`;
  context.fillStyle = model.style.muted;
  context.fillText(
    `SLIDE ${model.slide.index + 1}`,
    textX,
    panelY + panelHeight * 0.9
  );
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontSize: number,
  fontFamily: string
) {
  context.font = `700 ${fontSize}px ${fontFamily}`;
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= maxWidth || !line) {
        line = candidate;
        continue;
      }
      lines.push(line);
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines.slice(0, 10);
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height
  );
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function paletteForStyle(styleId: SlideImageStyleId) {
  if (styleId === "bold") return ["#101820", "#2e3d34"];
  if (styleId === "calm") return ["#eaf3f8", "#f7f0df"];
  if (styleId === "poster") return ["#f5f5f0", "#dfe7dd"];
  if (styleId === "minimal") return ["#fbfbf7", "#ecebe3"];
  return ["#f7efe4", "#e7f0ec"];
}

function displayText(slide: TextSlide, transform: "none" | "uppercase") {
  return transform === "uppercase" ? slide.text.toUpperCase() : slide.text;
}

function isSupportedBackground(file: File) {
  const lowerName = file.name.toLowerCase();
  return (
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    file.type === "image/webp" ||
    /\.(jpe?g|png|webp)$/.test(lowerName)
  );
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Could not read one of the background images."));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("The browser could not export the image."));
      else resolve(blob);
    }, mimeType);
  });
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
