"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildHistogramCopyText,
  buildHistogramCsv,
  calculateImageHistogram,
  detectImageHistogramFileSupport,
  formatHistogramDownloadName,
  getImageHistogramAcceptValue,
  type HistogramChannel,
  type ImageHistogramResult,
} from "@/lib/image-histogram-generator";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  TableProperties,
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
  | "analyzing"
  | "ready"
  | "error"
  | "locked";

type HistogramResult = {
  fileName: string;
  height: number;
  histogram: ImageHistogramResult;
  width: number;
};

const toolSlug = "image-histogram-generator-csv";
const acceptValue = getImageHistogramAcceptValue();
const maxFileSize = 60 * 1024 * 1024;
const channelOptions: {
  channel: HistogramChannel;
  className: string;
  color: string;
  label: string;
}[] = [
  { channel: "red", className: "text-red-700", color: "#dc2626", label: "Red" },
  {
    channel: "green",
    className: "text-emerald-700",
    color: "#059669",
    label: "Green",
  },
  {
    channel: "blue",
    className: "text-blue-700",
    color: "#2563eb",
    label: "Blue",
  },
  {
    channel: "luminance",
    className: "text-zinc-700",
    color: "#52525b",
    label: "Luminance",
  },
];

export function ImageHistogramGeneratorCsvTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedPreviewUrlRef = useRef<string | null>(null);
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
  const [result, setResult] = useState<HistogramResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [scaleMode, setScaleMode] = useState<"linear" | "log">("linear");
  const [visibleChannels, setVisibleChannels] = useState<
    Record<HistogramChannel, boolean>
  >({
    blue: true,
    green: true,
    luminance: true,
    red: true,
  });

  useEffect(() => {
    selectedPreviewUrlRef.current = selectedPreviewUrl;
  }, [selectedPreviewUrl]);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrlRef.current) {
        URL.revokeObjectURL(selectedPreviewUrlRef.current);
      }
    };
  }, []);

  const resetResult = useCallback(() => {
    setResult(null);
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setCopied(false);
    setSelectedFile(null);
    setSelectedPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setResult(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setMessage(null);

      if (!detectImageHistogramFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 60 MB.");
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

  const analyzeImage = useCallback(async () => {
    if (!selectedFile) return;

    setState("analyzing");
    setMessage(null);
    setCopied(false);
    resetResult();

    try {
      const image = await decodeImage(selectedFile);
      let analysis: ReturnType<typeof readImagePixels>;

      try {
        analysis = readImagePixels(image);
      } finally {
        releaseDecodedImage(image);
      }

      const histogram = calculateImageHistogram(analysis.pixels);

      if (!histogram) {
        setState("error");
        setMessage("No readable pixels were found in this image.");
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
        setMessage("The histogram was generated. Sign in to view it.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "The histogram was generated. Upgrade to view more results."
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
        fileName: selectedFile.name,
        height: analysis.sourceHeight,
        histogram,
        width: analysis.sourceWidth,
      });
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be decoded for histogram generation."
      );
    }
  }, [
    fetchToolAccessStatus,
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

  const copyAllResults = async () => {
    if (!result) return;

    await navigator.clipboard.writeText(
      buildHistogramCopyText(result.histogram, {
        fileName: result.fileName,
        height: result.height,
        width: result.width,
      })
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadCsv = () => {
    if (!result) return;

    const blob = new Blob([buildHistogramCsv(result.histogram)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = formatHistogramDownloadName(result.fileName);
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleChannel = (channel: HistogramChannel) => {
    setVisibleChannels((current) => ({
      ...current,
      [channel]: !current[channel],
    }));
  };

  const csvRows = useMemo(
    () => (result ? buildHistogramCsv(result.histogram).split("\n") : []),
    [result]
  );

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
            Browser-local pixel analysis
          </span>
          <span>
            JPG, PNG, WebP, GIF, BMP, and AVIF when your browser supports them
          </span>
          <span>RGB, luminance, summary stats, and 256-bin CSV</span>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select an image for histogram generation"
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
              The image is decoded in this browser, drawn to a local canvas, and
              never uploaded for histogram generation.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button onClick={() => inputRef.current?.click()}>
                <FileImage className="mr-2 h-4 w-4" />
                Choose Image
              </Button>
              {selectedFile ? (
                <Button
                  variant="outline"
                  onClick={() => void analyzeImage()}
                  disabled={state === "analyzing"}
                >
                  {state === "analyzing" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BarChart3 className="mr-2 h-4 w-4" />
                  )}
                  Generate Histogram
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
              <BarChart3 className="h-4 w-4" />
              Histogram Controls
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {channelOptions.map((option) => (
                <button
                  key={option.channel}
                  type="button"
                  onClick={() => toggleChannel(option.channel)}
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    visibleChannels[option.channel]
                      ? "bg-muted"
                      : "bg-background text-muted-foreground"
                  } ${option.className}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="mt-4 inline-flex rounded-md border bg-background p-1 text-sm">
              {(["linear", "log"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setScaleMode(mode)}
                  className={`rounded px-3 py-1.5 capitalize ${
                    scaleMode === mode
                      ? "bg-foreground text-background"
                      : "text-muted-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="rounded-lg border bg-background p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold">Histogram Result</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Review channel distribution and export the complete bin table.
              </p>
            </div>
            {result ? (
              <Button size="sm" variant="outline" onClick={downloadCsv}>
                <Download className="mr-2 h-4 w-4" />
                CSV
              </Button>
            ) : null}
          </div>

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
              text="Choose an image to generate RGB and luminance histogram data."
            />
          ) : null}

          {state === "analyzing" ? (
            <EmptyResult
              icon={<Loader2 className="h-8 w-8 animate-spin" />}
              title="Reading pixel bins"
              text="The browser is decoding the image and counting 0-255 channel values."
            />
          ) : null}

          {result ? (
            <div className="mt-5 space-y-5">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4" />
                      Histogram result is ready
                    </p>
                    <p className="mt-1 text-sm">
                      {result.width} x {result.height} px,{" "}
                      {result.histogram.totalPixels.toLocaleString()} pixels,
                      256 bins per channel.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-100"
                    onClick={() => void copyAllResults()}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    {copied ? "Copied" : "Copy All"}
                  </Button>
                </div>
              </div>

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
                  <strong className="text-foreground">Luminance:</strong> sRGB
                  relative
                </span>
              </div>

              <HistogramChart
                result={result.histogram}
                scaleMode={scaleMode}
                visibleChannels={visibleChannels}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {channelOptions.map((option) => {
                  const stats = result.histogram.stats[option.channel];
                  return (
                    <article
                      key={option.channel}
                      className="rounded-lg border p-3"
                    >
                      <h3 className={`font-semibold ${option.className}`}>
                        {option.label}
                      </h3>
                      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                        <StatTerm label="Mean" value={stats.mean.toFixed(2)} />
                        <StatTerm label="Median" value={String(stats.median)} />
                        <StatTerm
                          label="Peak bin"
                          value={String(stats.peakBin)}
                        />
                        <StatTerm
                          label="Peak count"
                          value={stats.peakCount.toLocaleString()}
                        />
                        <StatTerm
                          label="Low clip"
                          value={stats.clippingLow.toLocaleString()}
                        />
                        <StatTerm
                          label="High clip"
                          value={stats.clippingHigh.toLocaleString()}
                        />
                      </dl>
                    </article>
                  );
                })}
              </div>

              <div className="rounded-lg border">
                <div className="flex items-center justify-between gap-3 border-b p-3">
                  <h3 className="inline-flex items-center gap-2 font-semibold">
                    <TableProperties className="h-4 w-4" />
                    CSV Data
                  </h3>
                  <Button size="sm" variant="outline" onClick={downloadCsv}>
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV
                  </Button>
                </div>
                <div className="max-h-80 overflow-auto">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        {csvRows[0]?.split(",").map((heading) => (
                          <th key={heading} className="px-3 py-2 font-semibold">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.slice(1).map((row) => {
                        const cells = row.split(",");
                        return (
                          <tr key={cells[0]} className="border-t">
                            {cells.map((cell, index) => (
                              <td
                                key={`${cells[0]}-${index}`}
                                className="px-3 py-1.5"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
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

function HistogramChart({
  result,
  scaleMode,
  visibleChannels,
}: {
  result: ImageHistogramResult;
  scaleMode: "linear" | "log";
  visibleChannels: Record<HistogramChannel, boolean>;
}) {
  const selectedChannels = channelOptions.filter(
    (option) => visibleChannels[option.channel]
  );
  const maxValue = Math.max(
    1,
    ...selectedChannels.flatMap((option) => result.bins[option.channel])
  );
  const chartWidth = 760;
  const chartHeight = 260;
  const padding = 28;
  const innerWidth = chartWidth - padding * 2;
  const innerHeight = chartHeight - padding * 2;

  const scaleCount = (count: number) => {
    if (scaleMode === "log") {
      return Math.log10(count + 1) / Math.log10(maxValue + 1);
    }

    return count / maxValue;
  };

  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label="RGB and luminance histogram chart"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-72 min-w-[760px] rounded bg-background"
        >
          <line
            x1={padding}
            x2={chartWidth - padding}
            y1={chartHeight - padding}
            y2={chartHeight - padding}
            stroke="#d4d4d8"
          />
          <line
            x1={padding}
            x2={padding}
            y1={padding}
            y2={chartHeight - padding}
            stroke="#d4d4d8"
          />
          {[0, 64, 128, 192, 255].map((bin) => {
            const x = padding + (bin / 255) * innerWidth;
            return (
              <g key={bin}>
                <line
                  x1={x}
                  x2={x}
                  y1={padding}
                  y2={chartHeight - padding}
                  stroke="#e4e4e7"
                />
                <text
                  x={x}
                  y={chartHeight - 8}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {bin}
                </text>
              </g>
            );
          })}
          {selectedChannels.map((option) => (
            <polyline
              key={option.channel}
              fill="none"
              points={result.bins[option.channel]
                .map((count, bin) => {
                  const x = padding + (bin / 255) * innerWidth;
                  const y =
                    chartHeight - padding - scaleCount(count) * innerHeight;
                  return `${x.toFixed(2)},${y.toFixed(2)}`;
                })
                .join(" ")}
              stroke={option.color}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          ))}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        {selectedChannels.map((option) => (
          <span
            key={option.channel}
            className="inline-flex items-center gap-1.5"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: option.color }}
            />
            {option.label}
          </span>
        ))}
        <span>Scale: {scaleMode}</span>
      </div>
    </div>
  );
}

function StatTerm({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/30 px-2 py-1.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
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

  const canvas = document.createElement("canvas");
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error(
      "This browser could not create a canvas for histogram analysis."
    );
  }

  context.drawImage(image, 0, 0, sourceWidth, sourceHeight);

  return {
    pixels: context.getImageData(0, 0, sourceWidth, sourceHeight).data,
    sourceHeight,
    sourceWidth,
  };
}
