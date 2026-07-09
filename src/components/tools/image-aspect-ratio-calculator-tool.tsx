"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildImageAspectRatioCopyText,
  createImageAspectRatioResult,
  detectImageAspectRatioFileSupport,
  getImageAspectRatioAcceptValue,
  imageAspectRatioSupportedFileTypes,
  validateManualImageDimensions,
  type ImageAspectRatioResult,
} from "@/lib/image-aspect-ratio-calculator";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Image as ImageIcon,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "reading" | "ready" | "error" | "locked";

type DecodedDimensions = {
  close?: () => void;
  height: number;
  width: number;
};

type RatioResultState = {
  previewUrl: string | null;
  result: ImageAspectRatioResult;
};

const acceptValue = getImageAspectRatioAcceptValue();
const maxFileSize = 75 * 1024 * 1024;
const toolSlug = "image-aspect-ratio-calculator";

export function ImageAspectRatioCalculatorTool() {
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
  const [resultState, setResultState] = useState<RatioResultState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [widthValue, setWidthValue] = useState("");
  const [heightValue, setHeightValue] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const resetResult = useCallback(() => {
    setResultState((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    previewUrlRef.current = null;
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setWidthValue("");
    setHeightValue("");
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const publishSuccessfulResult = useCallback(
    async (nextResult: ImageAspectRatioResult, previewUrl: string | null) => {
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setState("locked");
        setMessage("Aspect ratio was calculated. Sign in to view the result.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setState("locked");
        setMessage("Aspect ratio was calculated. Upgrade to view more results.");
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      previewUrlRef.current = previewUrl;
      setResultState({ previewUrl, result: nextResult });
      setState("ready");
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const checkFile = useCallback(
    async (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setState("reading");
      setMessage(null);
      setCopied(false);

      const support = detectImageAspectRatioFileSupport(file);
      if (!support.isSupported) {
        setState("error");
        setMessage(
          support.isEmpty
            ? "Choose a non-empty image file."
            : "Choose a PNG, JPG, JPEG, WebP, GIF, AVIF, BMP, or SVG image."
        );
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 75 MB.");
        return;
      }

      try {
        const decoded = await decodeImageDimensions(file);
        decoded.close?.();
        const result = createImageAspectRatioResult({
          height: decoded.height,
          sourceLabel: file.name || "Uploaded image",
          width: decoded.width,
        });

        if (!result) {
          setState("error");
          setMessage("This image decoded without readable pixel dimensions.");
          return;
        }

        await publishSuccessfulResult(result, URL.createObjectURL(file));
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded for aspect ratio checking."
        );
      }
    },
    [publishSuccessfulResult, resetResult, setPaymentNotice]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void checkFile(file);
  };

  const calculateManualRatio = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentNotice(null);
    resetResult();
    setMessage(null);
    setCopied(false);

    const validation = validateManualImageDimensions(widthValue, heightValue);
    if (!validation.ok) {
      setState("error");
      setMessage(validation.error);
      return;
    }

    const result = createImageAspectRatioResult({
      height: validation.height,
      sourceLabel: "Manual dimensions",
      width: validation.width,
    });

    if (!result) {
      setState("error");
      setMessage("Enter valid positive whole-pixel dimensions.");
      return;
    }

    setState("reading");
    await publishSuccessfulResult(result, null);
  };

  const copyText = useMemo(
    () => buildImageAspectRatioCopyText(resultState?.result ?? null),
    [resultState]
  );

  const copyAllResults = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)]">
          <div className="space-y-4">
            <ToolUploadDropZone
              inputRef={inputRef}
              accept={acceptValue}
              ariaLabel="Select an image for aspect ratio calculation"
              className="min-h-64 rounded-lg p-5"
              onFiles={handleFiles}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="rounded-full bg-primary/10 p-3 text-primary">
                  {state === "reading" ? (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  ) : (
                    <UploadCloud className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    Drop one image here
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PNG, JPG, WebP, GIF, AVIF, BMP, or SVG up to 75 MB.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                  >
                    <FileImage className="mr-2 h-4 w-4" />
                    Choose image
                  </Button>
                  {state !== "idle" ? (
                    <Button type="button" variant="outline" onClick={resetTool}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>
              </div>
            </ToolUploadDropZone>

            <form
              className="rounded-lg border bg-background p-4"
              onSubmit={calculateManualRatio}
            >
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                <h2 className="text-lg font-semibold">Manual dimensions</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Already know the pixel size? Enter whole-pixel width and height
                to reduce them to the same ratio result.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm font-medium">
                  <span>Width</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={widthValue}
                    onChange={(event) => setWidthValue(event.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2"
                    placeholder="1920"
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  <span>Height</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={heightValue}
                    onChange={(event) => setHeightValue(event.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2"
                    placeholder="1080"
                  />
                </label>
              </div>
              <Button type="submit" className="mt-4">
                Calculate ratio
              </Button>
            </form>

            <SupportedFileTypes />

            {paymentNotice ? (
              <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
                {paymentNotice.text}
              </StatusNote>
            ) : null}

            {message && state !== "ready" ? (
              <StatusNote
                tone={
                  state === "error" || state === "locked" ? "error" : "info"
                }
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

          <div className="rounded-lg border bg-background p-4">
            {state === "idle" ? <EmptyState /> : null}
            {state === "reading" ? <ReadingState /> : null}
            {state === "error" ? (
              <ResultShell
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not calculate this ratio"
                text={message || "Try another supported image or dimension pair."}
              />
            ) : null}
            {state === "locked" ? (
              <ResultShell
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this result."}
              />
            ) : null}
            {state === "ready" && resultState ? (
              <ResultView
                copied={copied}
                resultState={resultState}
                onCopyAll={copyAllResults}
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

function ResultView({
  copied,
  onCopyAll,
  resultState,
}: {
  copied: boolean;
  onCopyAll: () => void;
  resultState: RatioResultState;
}) {
  const result = resultState.result;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Aspect ratio
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-normal">
              {result.ratio}
            </p>
            <p className="mt-1 text-sm">
              {formatInteger(result.width)} x {formatInteger(result.height)} px,{" "}
              {result.orientation.toLowerCase()} image.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="shrink-0 bg-background"
            onClick={onCopyAll}
            aria-label="Copy full image aspect ratio result"
            title={copied ? "Copied" : "Copy full result"}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs font-medium">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      {resultState.previewUrl ? (
        <div className="overflow-hidden rounded-lg border">
          <div className="flex min-h-56 items-center justify-center bg-muted/25 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview from a user-selected file */}
            <img
              src={resultState.previewUrl}
              alt={`Preview of ${result.sourceLabel}`}
              className="max-h-[320px] max-w-full object-contain shadow-sm"
            />
          </div>
          <div className="border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
            Preview uses the selected local image; the file is not uploaded or
            converted.
          </div>
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <Metric label="Width" value={`${formatInteger(result.width)} px`} />
        <Metric label="Height" value={`${formatInteger(result.height)} px`} />
        <Metric label="Decimal ratio" value={result.decimalRatio} />
        <Metric label="Orientation" value={result.orientation} />
      </div>

      <div className="rounded-lg border bg-muted/20 p-3">
        <p className="font-medium">Detailed ratio facts</p>
        <dl className="mt-3 divide-y rounded-md border bg-background">
          <DetailRow label="Aspect ratio" value={result.ratio} />
          <DetailRow label="Width" value={`${formatInteger(result.width)} px`} />
          <DetailRow
            label="Height"
            value={`${formatInteger(result.height)} px`}
          />
          <DetailRow label="Decimal ratio" value={result.decimalRatio} />
          <DetailRow label="Orientation" value={result.orientation} />
          <DetailRow
            label="Common ratio match"
            value={result.commonMatchLabel}
          />
          <DetailRow label="Source" value={result.sourceLabel} />
        </dl>
      </div>
    </div>
  );
}

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Supported image types</h2>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        The calculator reads one browser-decodable still image and uses its
        intrinsic pixel dimensions. Animated formats are checked by decoded
        image dimensions only.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {imageAspectRatioSupportedFileTypes.map((fileType) => (
          <div key={fileType.extension} className="rounded-md border p-3">
            <div className="font-mono text-sm font-semibold">
              {fileType.extension}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {fileType.label}: {fileType.notes}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <ResultShell
      icon={<Info className="h-5 w-5" />}
      title="No ratio calculated"
      text="Choose one image or enter width and height to see the reduced aspect ratio, decimal ratio, orientation, and common-ratio match."
    />
  );
}

function ReadingState() {
  return (
    <ResultShell
      icon={<Loader2 className="h-5 w-5 animate-spin" />}
      title="Calculating aspect ratio"
      text="The selected image or dimension pair is being checked locally in this browser."
    />
  );
}

function ResultShell({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="rounded-full bg-background p-3 text-muted-foreground">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {text}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-semibold">{value}</dd>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[160px_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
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
          ? "flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          : "flex gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImageDimensions(file: File): Promise<DecodedDimensions> {
  if ("createImageBitmap" in window) {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        close: () => bitmap.close(),
        height: bitmap.height,
        width: bitmap.width,
      };
    } catch {
      // Some browser-displayable SVG files can fail createImageBitmap.
    }
  }

  return decodeImageElementDimensions(file);
}

function decodeImageElementDimensions(file: File) {
  return new Promise<DecodedDimensions>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();

    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      URL.revokeObjectURL(url);

      if (width > 0 && height > 0) {
        resolve({ height, width });
        return;
      }

      reject(new Error("This image loaded without readable dimensions."));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This image could not be decoded by the browser. Try a supported still image file."
        )
      );
    };

    image.src = url;
  });
}

function formatInteger(value: number) {
  return value.toLocaleString("en-US");
}
