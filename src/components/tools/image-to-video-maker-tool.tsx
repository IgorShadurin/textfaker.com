"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createImageToVideoCopyText,
  detectImageToVideoFileSupport,
  formatImageToVideoBytes,
  formatImageToVideoDuration,
  getImageToVideoAcceptValue,
  getImageToVideoFormatByMimeType,
  getImageToVideoOutputFileName,
  getImageToVideoTotalDuration,
  getSupportedImageToVideoFormats,
  imageToVideoDefaultSettings,
  imageToVideoFormatCandidates,
  imageToVideoSizePresets,
  imageToVideoSupportedFileTypes,
  validateImageToVideoSettings,
  type ImageToVideoFormatOption,
  type ImageToVideoSettings,
} from "@/lib/image-to-video-maker";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileVideo,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Palette,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
  X,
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
  | "decoding"
  | "selected"
  | "encoding"
  | "ready"
  | "error"
  | "locked";

type ImageToVideoSlide = {
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  id: string;
  image: HTMLImageElement;
  previewUrl: string;
  supportLabel: string;
  width: number;
};

type ImageToVideoResult = {
  blob: Blob;
  fileName: string;
  format: ImageToVideoFormatOption;
  inputFileNames: string[];
  outputSize: number;
  settings: ImageToVideoSettings;
  totalDuration: number;
  videoUrl: string;
};

type EncodeVideoInput = {
  format: ImageToVideoFormatOption;
  onProgress: (progress: number) => void;
  settings: ImageToVideoSettings;
  slides: ImageToVideoSlide[];
};

const toolName = "Image to Video Maker";
const toolSlug = "image-to-video-maker";
const acceptValue = getImageToVideoAcceptValue();
const maxImageCount = 80;
const maxTotalDurationSeconds = 300;

export function ImageToVideoMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const slidesRef = useRef<ImageToVideoSlide[]>([]);
  const resultRef = useRef<ImageToVideoResult | null>(null);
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
  const [slides, setSlides] = useState<ImageToVideoSlide[]>([]);
  const [settings, setSettings] = useState<ImageToVideoSettings>(
    imageToVideoDefaultSettings
  );
  const [sizePresetId, setSizePresetId] = useState("hd720");
  const [supportedFormats, setSupportedFormats] = useState<
    ImageToVideoFormatOption[]
  >([]);
  const [result, setResult] = useState<ImageToVideoResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof MediaRecorder === "undefined") {
      setSupportedFormats([]);
      return;
    }

    const formats = getSupportedImageToVideoFormats((mimeType) =>
      MediaRecorder.isTypeSupported(mimeType)
    );
    setSupportedFormats(formats);
    setSettings((current) => {
      if (formats.some((format) => format.mimeType === current.mimeType)) {
        return current;
      }

      return {
        ...current,
        mimeType: formats[0]?.mimeType ?? current.mimeType,
      };
    });
  }, []);

  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      revokeSlides(slidesRef.current);
      revokeResultUrl(resultRef.current);
    };
  }, []);

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeResultUrl(current);
      return null;
    });
  }, []);

  const resetTool = useCallback(() => {
    clearResult();
    setSlides((current) => {
      revokeSlides(current);
      return [];
    });
    setState("idle");
    setMessage(null);
    setProgress(0);
    setCopied(false);
    setPaymentNotice(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [clearResult, setPaymentNotice]);

  const selectFiles = useCallback(
    async (files: File[]) => {
      setPaymentNotice(null);
      clearResult();
      setCopied(false);
      setProgress(0);
      setMessage(null);

      if (files.length === 0) return;

      if (files.length > maxImageCount) {
        resetTool();
        setState("error");
        setMessage(`Choose ${maxImageCount} images or fewer for one video.`);
        return;
      }

      const supportedFiles = files.filter((file) =>
        detectImageToVideoFileSupport(file)
      );
      const unsupportedCount = files.length - supportedFiles.length;

      if (supportedFiles.length === 0) {
        resetTool();
        setState("error");
        setMessage(
          "Choose JPG, JPEG, PNG, WebP, GIF, BMP, AVIF, or SVG images."
        );
        return;
      }

      setState("decoding");

      const decodedSlides: ImageToVideoSlide[] = [];
      const decodeErrors: string[] = [];

      for (let index = 0; index < supportedFiles.length; index += 1) {
        const file = supportedFiles[index]!;

        try {
          decodedSlides.push(await decodeImageSlide(file, index));
        } catch (error) {
          decodeErrors.push(
            `${file.name}: ${
              error instanceof Error
                ? error.message
                : "the browser could not decode this image"
            }`
          );
        }

        setProgress(Math.round(((index + 1) / supportedFiles.length) * 100));
      }

      setSlides((current) => {
        revokeSlides(current);
        return decodedSlides;
      });

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      if (decodedSlides.length === 0) {
        setState("error");
        setMessage(
          decodeErrors[0] ??
            "The browser could not decode the selected image files."
        );
        return;
      }

      const notes = [
        unsupportedCount > 0
          ? `${unsupportedCount} unsupported file${
              unsupportedCount === 1 ? "" : "s"
            } skipped.`
          : null,
        decodeErrors.length > 0
          ? `${decodeErrors.length} image${
              decodeErrors.length === 1 ? "" : "s"
            } could not be decoded.`
          : null,
      ].filter(Boolean);

      setMessage(notes.length > 0 ? notes.join(" ") : null);
      setState("selected");
      setProgress(0);
    },
    [clearResult, resetTool, setPaymentNotice]
  );

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void selectFiles(Array.from(files));
  };

  const updateSetting = <Key extends keyof ImageToVideoSettings>(
    key: Key,
    value: ImageToVideoSettings[Key]
  ) => {
    clearResult();
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
    if (slides.length > 0 && state === "ready") {
      setState("selected");
    }
  };

  const chooseSizePreset = (presetId: string) => {
    const preset = imageToVideoSizePresets.find((item) => item.id === presetId);
    if (!preset) return;

    setSizePresetId(presetId);
    if (preset.id !== "custom") {
      clearResult();
      setSettings((current) => ({
        ...current,
        height: preset.height,
        width: preset.width,
      }));
    }
  };

  const moveSlide = (slideId: string, direction: -1 | 1) => {
    const currentIndex = slides.findIndex((slide) => slide.id === slideId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= slides.length) {
      return;
    }

    const nextSlides = [...slides];
    const [slide] = nextSlides.splice(currentIndex, 1);
    nextSlides.splice(nextIndex, 0, slide!);
    setSlides(nextSlides);
    clearResult();
    setState("selected");
  };

  const removeSlide = (slideId: string) => {
    const removedSlide = slides.find((slide) => slide.id === slideId);
    if (removedSlide) URL.revokeObjectURL(removedSlide.previewUrl);

    const nextSlides = slides.filter((slide) => slide.id !== slideId);
    setSlides(nextSlides);
    clearResult();
    setState(nextSlides.length > 0 ? "selected" : "idle");
    setMessage(null);
  };

  const totalDuration = getImageToVideoTotalDuration({
    durationPerImage: settings.durationPerImage,
    imageCount: slides.length,
  });

  const selectedFormat = getImageToVideoFormatByMimeType(settings.mimeType);
  const estimatedFrames =
    slides.length > 0 ? Math.ceil(totalDuration * settings.fps) : 0;

  const generateVideo = async () => {
    setPaymentNotice(null);
    clearResult();
    setCopied(false);

    if (slides.length === 0) {
      setState("error");
      setMessage("Choose at least one image before generating a video.");
      return;
    }

    const format = supportedFormats.find(
      (candidate) => candidate.mimeType === settings.mimeType
    );

    if (!format) {
      setState("error");
      setMessage(
        supportedFormats.length === 0
          ? "This browser does not expose a supported local video recorder format."
          : "Choose one of the video formats supported by this browser."
      );
      return;
    }

    const validationErrors = validateImageToVideoSettings(settings);
    if (totalDuration > maxTotalDurationSeconds) {
      validationErrors.push(
        `Keep the total duration at ${formatImageToVideoDuration(
          maxTotalDurationSeconds
        )} or less for browser-local encoding.`
      );
    }

    if (validationErrors.length > 0) {
      setState("error");
      setMessage(validationErrors.join(" "));
      return;
    }

    const snapshotSettings = { ...settings };
    const outputFileName = getImageToVideoOutputFileName({
      firstFileName: slides[0]!.fileName,
      format,
    });

    setState("encoding");
    setProgress(0);
    setMessage(null);

    try {
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage(
          `${toolName} is ready to generate. Sign in to create the video.`
        );
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          `${toolName} is ready to generate. Upgrade to keep creating videos.`
        );
        setShowPaymentRequiredModal(true);
        return;
      }

      const blob = await encodeSlidesToVideo({
        format,
        onProgress: setProgress,
        settings: snapshotSettings,
        slides,
      });

      if (blob.size === 0) {
        setState("error");
        setMessage("The browser generated an empty video. Try another format.");
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      const videoUrl = URL.createObjectURL(blob);
      setResult({
        blob,
        fileName: outputFileName,
        format,
        inputFileNames: slides.map((slide) => slide.fileName),
        outputSize: blob.size,
        settings: snapshotSettings,
        totalDuration,
        videoUrl,
      });
      setState("ready");
      setProgress(100);
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not generate this video."
      );
    }
  };

  const copyText = useMemo(() => {
    if (!result) return "";
    return createImageToVideoCopyText({
      fileName: result.fileName,
      format: result.format,
      imageCount: result.inputFileNames.length,
      inputFileNames: result.inputFileNames,
      outputSize: result.outputSize,
      settings: result.settings,
      totalDuration: result.totalDuration,
    });
  }, [result]);

  const copySummary = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result details manually.");
    }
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

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.98fr)_minmax(360px,1.02fr)]">
        <div className="space-y-5">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select images to make a video"
            multiple
            onFiles={handleFiles}
          >
            {slides.length > 0 ? (
              <div className="grid w-full max-w-lg grid-cols-3 gap-2 sm:grid-cols-4">
                {slides.slice(0, 8).map((slide) => (
                  <img
                    key={slide.id}
                    src={slide.previewUrl}
                    alt={`Selected image ${slide.fileName}`}
                    className="aspect-square rounded-md border bg-background object-cover"
                  />
                ))}
                {slides.length > 8 ? (
                  <div className="flex aspect-square items-center justify-center rounded-md border bg-background text-sm font-medium text-muted-foreground">
                    +{slides.length - 8}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
                {state === "decoding" ? (
                  <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
                ) : (
                  <UploadCloud className="h-9 w-9 text-muted-foreground" />
                )}
              </div>
            )}

            <div className="mt-5 space-y-2">
              <h2 className="text-xl font-semibold">Choose images</h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                JPG, JPEG, PNG, WebP, GIF, BMP, AVIF, and SVG files. Select
                multiple images or drag them here to build a browser-local
                slideshow video.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button type="button" onClick={() => inputRef.current?.click()}>
                <ImageIcon className="h-4 w-4" />
                Select images
              </Button>
              {state !== "idle" ? (
                <Button type="button" variant="outline" onClick={resetTool}>
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </Button>
              ) : null}
            </div>

            {slides.length > 0 ? (
              <div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md border bg-background px-3 py-2">
                  {slides.length} image{slides.length === 1 ? "" : "s"}
                </span>
                <span className="rounded-md border bg-background px-3 py-2">
                  {formatImageToVideoDuration(totalDuration)}
                </span>
                <span className="rounded-md border bg-background px-3 py-2">
                  {estimatedFrames} frame{estimatedFrames === 1 ? "" : "s"}
                </span>
              </div>
            ) : null}

            {state === "decoding" ? (
              <ProgressBar label="Decoding images" progress={progress} />
            ) : null}

            <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              Images are decoded, arranged, encoded, previewed, and downloaded
              locally in your browser.
            </div>
          </ToolUploadDropZone>

          {slides.length > 0 ? (
            <ImageOrderList
              slides={slides}
              onMove={moveSlide}
              onRemove={removeSlide}
            />
          ) : null}

          <SettingsPanel
            settings={settings}
            sizePresetId={sizePresetId}
            supportedFormats={supportedFormats}
            onChooseSizePreset={chooseSizePreset}
            onUpdateSetting={updateSetting}
          />

          <div className="rounded-lg border bg-background p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Generate video</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {slides.length > 0
                    ? `${formatImageToVideoDuration(totalDuration)} total at ${
                        settings.width
                      } x ${settings.height}.`
                    : "Choose images to enable local video generation."}
                </p>
              </div>
              <Button
                type="button"
                disabled={slides.length === 0 || state === "encoding"}
                onClick={() => void generateVideo()}
              >
                {state === "encoding" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Make video
              </Button>
            </div>
            {selectedFormat ? (
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Output format: {selectedFormat.label}. {selectedFormat.notes}
              </p>
            ) : (
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Waiting for this browser to report a supported MediaRecorder
                video format.
              </p>
            )}
            {state === "encoding" ? (
              <ProgressBar label="Encoding video" progress={progress} />
            ) : null}
          </div>
        </div>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <FileVideo className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Video result</h2>
              <p className="text-sm text-muted-foreground">
                Preview, copy export details, and download the generated file.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "decoding" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading selected images"
                text="The browser is decoding each selected image before the video settings are applied."
              />
            ) : null}

            {state === "selected" ? (
              <StatusMessage
                icon={<SlidersHorizontal className="h-5 w-5" />}
                title="Ready to generate"
                text="Review order, duration, size, fit, transition, and output format, then make the video locally."
              />
            ) : null}

            {state === "encoding" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Encoding video"
                text="Canvas frames are being recorded with this browser's MediaRecorder support."
              />
            ) : null}

            {state === "ready" && result ? (
              <ResultView
                copied={copied}
                result={result}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not make a video"
                text={message || "Try another image set or output format."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to generate this video."}
              />
            ) : null}
          </div>

          {message && state !== "error" && state !== "locked" ? (
            <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
              <div className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-6">
        <SupportedFormats />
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

function SettingsPanel({
  onChooseSizePreset,
  onUpdateSetting,
  settings,
  sizePresetId,
  supportedFormats,
}: {
  onChooseSizePreset: (presetId: string) => void;
  onUpdateSetting: <Key extends keyof ImageToVideoSettings>(
    key: Key,
    value: ImageToVideoSettings[Key]
  ) => void;
  settings: ImageToVideoSettings;
  sizePresetId: string;
  supportedFormats: ImageToVideoFormatOption[];
}) {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Video settings</h2>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          Duration per image
          <input
            type="number"
            min="0.25"
            max="30"
            step="0.25"
            value={settings.durationPerImage}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) =>
              onUpdateSetting("durationPerImage", Number(event.target.value))
            }
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          FPS
          <input
            type="number"
            min="1"
            max="60"
            step="1"
            value={settings.fps}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) =>
              onUpdateSetting("fps", Number(event.target.value))
            }
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Fade transition
          <input
            type="number"
            min="0"
            max="3"
            step="0.1"
            value={settings.fadeSeconds}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) =>
              onUpdateSetting("fadeSeconds", Number(event.target.value))
            }
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Fit mode
          <select
            value={settings.fitMode}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) =>
              onUpdateSetting(
                "fitMode",
                event.target.value as ImageToVideoSettings["fitMode"]
              )
            }
          >
            <option value="contain">Contain</option>
            <option value="cover">Cover</option>
          </select>
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Output size
          <select
            value={sizePresetId}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) => onChooseSizePreset(event.target.value)}
          >
            {imageToVideoSizePresets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Output format
          <select
            value={settings.mimeType}
            disabled={supportedFormats.length === 0}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal disabled:opacity-60"
            onChange={(event) =>
              onUpdateSetting("mimeType", event.target.value)
            }
          >
            {supportedFormats.length === 0 ? (
              <option value={settings.mimeType}>No format detected</option>
            ) : (
              supportedFormats.map((format) => (
                <option key={format.mimeType} value={format.mimeType}>
                  {format.label}
                </option>
              ))
            )}
          </select>
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Width
          <input
            type="number"
            min="160"
            max="3840"
            step="1"
            value={settings.width}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) => {
              onChooseSizePreset("custom");
              onUpdateSetting("width", Number(event.target.value));
            }}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          Height
          <input
            type="number"
            min="160"
            max="3840"
            step="1"
            value={settings.height}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal"
            onChange={(event) => {
              onChooseSizePreset("custom");
              onUpdateSetting("height", Number(event.target.value));
            }}
          />
        </label>
      </div>

      <div className="mt-4 rounded-md border bg-muted/20 p-3">
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          <span className="inline-flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Background
          </span>
          <input
            type="color"
            value={settings.backgroundColor}
            className="h-9 w-16 cursor-pointer rounded border bg-background"
            onChange={(event) =>
              onUpdateSetting("backgroundColor", event.target.value)
            }
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Used for contain padding and transparent image pixels.
        </p>
      </div>
    </section>
  );
}

function ImageOrderList({
  onMove,
  onRemove,
  slides,
}: {
  onMove: (slideId: string, direction: -1 | 1) => void;
  onRemove: (slideId: string) => void;
  slides: ImageToVideoSlide[];
}) {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <Layers className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Image order</h2>
      </div>
      <div className="mt-4 space-y-2">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className="flex items-center gap-3 rounded-md border bg-muted/20 p-2"
          >
            <img
              src={slide.previewUrl}
              alt={`Slide ${index + 1} preview`}
              className="h-14 w-14 shrink-0 rounded border bg-background object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">
                {index + 1}. {slide.fileName}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {slide.width} x {slide.height} ·{" "}
                {formatImageToVideoBytes(slide.fileSize)} · {slide.supportLabel}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={index === 0}
                title="Move image up"
                onClick={() => onMove(slide.id, -1)}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={index === slides.length - 1}
                title="Move image down"
                onClick={() => onMove(slide.id, 1)}
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                title="Remove image"
                onClick={() => onRemove(slide.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ResultView({
  copied,
  onCopySummary,
  result,
}: {
  copied: boolean;
  onCopySummary: () => void;
  result: ImageToVideoResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-500/50 bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0 flex-1">
            <div className="font-medium">Video generated</div>
            <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
              {result.inputFileNames.length} image
              {result.inputFileNames.length === 1 ? "" : "s"} ·{" "}
              {formatImageToVideoDuration(result.totalDuration)} ·{" "}
              {result.settings.width} x {result.settings.height} ·{" "}
              {formatImageToVideoBytes(result.outputSize)}
            </p>
            {copied ? (
              <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                Copied video details.
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onCopySummary}
            title={copied ? "Copied video details" : "Copy video details"}
            aria-label={copied ? "Copied video details" : "Copy video details"}
            className="border-emerald-300 bg-white/70 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100 dark:hover:bg-emerald-900/40"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <video
        src={result.videoUrl}
        controls
        className="aspect-video w-full rounded-md border bg-black"
      />

      <div className="grid gap-2 sm:grid-cols-2">
        <ResultStat
          icon={<Clock className="h-4 w-4" />}
          label="Duration"
          value={formatImageToVideoDuration(result.totalDuration)}
        />
        <ResultStat
          icon={<FileVideo className="h-4 w-4" />}
          label="Format"
          value={result.format.label}
        />
        <ResultStat
          icon={<SlidersHorizontal className="h-4 w-4" />}
          label="FPS"
          value={String(result.settings.fps)}
        />
        <ResultStat
          icon={<ImageIcon className="h-4 w-4" />}
          label="Fit"
          value={result.settings.fitMode}
        />
      </div>

      <Button asChild className="w-full">
        <a href={result.videoUrl} download={result.fileName}>
          <Download className="h-4 w-4" />
          Download {result.fileName}
        </a>
      </Button>
    </div>
  );
}

function ResultStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-medium">{value}</div>
    </div>
  );
}

function SupportedFormats() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">
          Supported image and video types
        </h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        Image inputs are decoded by the browser. Video outputs are limited to
        MIME types that the current browser reports as recordable with
        MediaRecorder.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {imageToVideoSupportedFileTypes.map((fileType) => (
          <div
            key={fileType.extension}
            title={fileType.notes}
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
      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {imageToVideoFormatCandidates.map((format) => (
          <div
            key={format.mimeType}
            className="rounded-md border bg-muted/20 p-3"
          >
            <div className="text-sm font-semibold">{format.label}</div>
            <div className="mt-1 break-all font-mono text-xs text-muted-foreground">
              {format.mimeType}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              {format.notes}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <StatusMessage
      icon={<FileVideo className="h-5 w-5" />}
      title="No video generated"
      text="Choose images, set timing and output options, then generate a local video preview."
    />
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
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="flex gap-3">
        <div className="mt-0.5 text-muted-foreground">{icon}</div>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ label, progress }: { label: string; progress: number }) {
  const clampedProgress = Math.max(0, Math.min(100, progress));

  return (
    <div className="mt-4 w-full max-w-md" data-upload-no-click>
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <span>{clampedProgress}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-foreground transition-all"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </div>
  );
}

async function decodeImageSlide(
  file: File,
  index: number
): Promise<ImageToVideoSlide> {
  const supportedFileType = detectImageToVideoFileSupport(file);
  if (!supportedFileType) {
    throw new Error("unsupported file type");
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(previewUrl);

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("image dimensions could not be read");
    }

    return {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || supportedFileType.inputMimeTypes[0] || "image",
      height: image.naturalHeight,
      id: `${Date.now()}-${index}-${file.name}`,
      image,
      previewUrl,
      supportLabel: supportedFileType.label,
      width: image.naturalWidth,
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("the browser could not decode it"));
    image.src = src;
  });
}

async function encodeSlidesToVideo({
  format,
  onProgress,
  settings,
  slides,
}: EncodeVideoInput) {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("This browser does not support MediaRecorder.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = settings.width;
  canvas.height = settings.height;

  if (typeof canvas.captureStream !== "function") {
    throw new Error("This browser cannot capture a canvas as a video stream.");
  }

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("This browser could not create a video canvas.");
  }

  const stream = canvas.captureStream(settings.fps);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, { mimeType: format.mimeType });
  const totalDuration = getImageToVideoTotalDuration({
    durationPerImage: settings.durationPerImage,
    imageCount: slides.length,
  });
  const totalFrames = Math.max(1, Math.ceil(totalDuration * settings.fps));
  const frameDelay = 1000 / settings.fps;

  const recorderFinished = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      reject(new Error("The browser video recorder failed."));
    };
    recorder.onstop = () => {
      resolve(
        new Blob(chunks, {
          type: recorder.mimeType || format.mimeType,
        })
      );
    };
  });

  try {
    drawVideoFrame({
      context,
      elapsedSeconds: 0,
      settings,
      slides,
    });
    recorder.start(250);

    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
      const elapsedSeconds = frameIndex / settings.fps;
      drawVideoFrame({
        context,
        elapsedSeconds,
        settings,
        slides,
      });
      onProgress(Math.round(((frameIndex + 1) / totalFrames) * 100));
      await wait(frameDelay);
    }

    await wait(150);

    if (recorder.state !== "inactive") {
      recorder.stop();
    }

    return await recorderFinished;
  } catch (error) {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    throw error;
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

function drawVideoFrame({
  context,
  elapsedSeconds,
  settings,
  slides,
}: {
  context: CanvasRenderingContext2D;
  elapsedSeconds: number;
  settings: ImageToVideoSettings;
  slides: ImageToVideoSlide[];
}) {
  const slideIndex = Math.min(
    slides.length - 1,
    Math.floor(elapsedSeconds / settings.durationPerImage)
  );
  const slide = slides[slideIndex]!;
  const slideElapsed = elapsedSeconds - slideIndex * settings.durationPerImage;
  const isFading =
    settings.fadeSeconds > 0 &&
    slideIndex > 0 &&
    slideElapsed < settings.fadeSeconds;

  context.fillStyle = settings.backgroundColor;
  context.fillRect(0, 0, settings.width, settings.height);

  if (isFading) {
    drawSlideImage(context, slides[slideIndex - 1]!, settings, 1);
    drawSlideImage(
      context,
      slide,
      settings,
      Math.max(0, Math.min(1, slideElapsed / settings.fadeSeconds))
    );
    return;
  }

  drawSlideImage(context, slide, settings, 1);
}

function drawSlideImage(
  context: CanvasRenderingContext2D,
  slide: ImageToVideoSlide,
  settings: ImageToVideoSettings,
  alpha: number
) {
  const scale =
    settings.fitMode === "cover"
      ? Math.max(settings.width / slide.width, settings.height / slide.height)
      : Math.min(settings.width / slide.width, settings.height / slide.height);
  const drawWidth = slide.width * scale;
  const drawHeight = slide.height * scale;
  const drawX = (settings.width - drawWidth) / 2;
  const drawY = (settings.height - drawHeight) / 2;

  context.save();
  context.globalAlpha = alpha;
  context.drawImage(slide.image, drawX, drawY, drawWidth, drawHeight);
  context.restore();
}

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function revokeSlides(slides: ImageToVideoSlide[]) {
  for (const slide of slides) {
    URL.revokeObjectURL(slide.previewUrl);
  }
}

function revokeResultUrl(result: ImageToVideoResult | null) {
  if (result) {
    URL.revokeObjectURL(result.videoUrl);
  }
}
