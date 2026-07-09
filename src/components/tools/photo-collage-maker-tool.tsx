"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildPhotoCollageCopyText,
  buildPhotoCollageFileName,
  createPhotoCollageLayout,
  formatPhotoCollageBytes,
  getPhotoCollageOutputFormat,
  photoCollageOutputFormats,
  photoCollagePresets,
  type PhotoCollageCell,
  type PhotoCollageExportMimeType,
  type PhotoCollageFitMode,
  type PhotoCollageLayout,
} from "@/lib/photo-collage-maker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Grid3X3,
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

type LoadedPhoto = {
  file: File;
  height: number;
  id: string;
  source: CanvasImageSource;
  previewUrl: string;
  width: number;
};

type CollageResult = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  fileName: string;
  layout: PhotoCollageLayout;
  outputHeight: number;
  outputMimeType: string;
  outputSize: number;
  outputWidth: number;
  previewUrl: string;
};

type ToolState = "idle" | "ready" | "rendering" | "done" | "error" | "locked";

const toolSlug = "photo-collage-maker";
const maxFiles = 24;
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 16_000_000;
const acceptedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export function PhotoCollageMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<LoadedPhoto[]>([]);
  const resultRef = useRef<CollageResult | null>(null);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(toolSlug);
  const [photos, setPhotos] = useState<LoadedPhoto[]>([]);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<
    (typeof photoCollagePresets)[number]["id"]
  >(photoCollagePresets[0].id);
  const [rows, setRows] = useState<number>(photoCollagePresets[0].rows);
  const [columns, setColumns] = useState<number>(photoCollagePresets[0].columns);
  const [width, setWidth] = useState<number>(photoCollagePresets[0].width);
  const [height, setHeight] = useState<number>(photoCollagePresets[0].height);
  const [gap, setGap] = useState(20);
  const [padding, setPadding] = useState(40);
  const [cornerRadius, setCornerRadius] = useState(8);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [fitMode, setFitMode] = useState<PhotoCollageFitMode>("cover");
  const [outputMimeType, setOutputMimeType] =
    useState<PhotoCollageExportMimeType>("image/png");
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<CollageResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      for (const photo of photosRef.current) URL.revokeObjectURL(photo.previewUrl);
      revokeResult(resultRef.current);
    };
  }, []);

  const selectedPreset = useMemo(
    () => photoCollagePresets.find((preset) => preset.id === presetId),
    [presetId]
  );
  const requiredImageCount = rows * columns;
  const selectedFormat = getPhotoCollageOutputFormat(outputMimeType);
  const layoutPreview = useMemo(
    () =>
      createPhotoCollageLayout(
        photos.map((photo) => ({
          fileName: photo.file.name || "selected image",
          height: photo.height,
          width: photo.width,
        })),
        {
          backgroundColor,
          columns,
          cornerRadius,
          fitMode,
          gap,
          height,
          padding,
          rows,
          width,
        }
      ),
    [
      backgroundColor,
      columns,
      cornerRadius,
      fitMode,
      gap,
      height,
      padding,
      photos,
      rows,
      width,
    ]
  );

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeResult(current);
      return null;
    });
  }, []);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList?.length) return;
      setMessage(null);
      setState("ready");
      clearResult();

      const files = Array.from(fileList).slice(0, maxFiles);
      const loaded: LoadedPhoto[] = [];

      try {
        for (const file of files) {
          if (!file.type.startsWith("image/") && !hasSupportedExtension(file.name)) {
            throw new Error("Choose JPG, PNG, WebP, AVIF, GIF, or BMP images.");
          }
          if (file.size > maxFileSize) {
            throw new Error(`${file.name} is larger than 50 MB.`);
          }

          const decoded = await decodePhoto(file);
          loaded.push({
            file,
            height: decoded.height,
            id: `${file.name}-${file.size}-${file.lastModified}-${loaded.length}`,
            previewUrl: URL.createObjectURL(file),
            source: decoded.source,
            width: decoded.width,
          });
        }
      } catch (error) {
        for (const photo of loaded) URL.revokeObjectURL(photo.previewUrl);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not decode one of the selected images."
        );
        return;
      }

      setPhotos((current) => {
        for (const photo of current) URL.revokeObjectURL(photo.previewUrl);
        return loaded;
      });
      setState(loaded.length ? "ready" : "idle");
      if (inputRef.current) inputRef.current.value = "";
    },
    [clearResult]
  );

  const applyPreset = (nextPresetId: string) => {
    const preset = photoCollagePresets.find((item) => item.id === nextPresetId);
    if (!preset) return;
    setPresetId(nextPresetId as (typeof photoCollagePresets)[number]["id"]);
    setRows(preset.rows);
    setColumns(preset.columns);
    setWidth(preset.width);
    setHeight(preset.height);
    clearResult();
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    setPhotos((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
    clearResult();
  };

  const removePhoto = (id: string) => {
    setPhotos((current) => {
      const removed = current.find((photo) => photo.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      const next = current.filter((photo) => photo.id !== id);
      setState(next.length ? "ready" : "idle");
      return next;
    });
    clearResult();
  };

  const resetTool = () => {
    setPhotos((current) => {
      for (const photo of current) URL.revokeObjectURL(photo.previewUrl);
      return [];
    });
    clearResult();
    setMessage(null);
    setState("idle");
    if (inputRef.current) inputRef.current.value = "";
  };

  const renderCollage = async () => {
    setCopied(false);
    setMessage(null);

    if (!photos.length) {
      setState("error");
      setMessage("Choose at least one image before rendering a collage.");
      return;
    }
    if (photos.length < requiredImageCount) {
      setState("error");
      setMessage(
        `This ${rows} x ${columns} layout needs ${requiredImageCount} images. Add ${requiredImageCount - photos.length} more or choose a smaller grid.`
      );
      return;
    }
    if (width * height > maxCanvasPixels) {
      setState("error");
      setMessage("Choose a canvas at or below 16 megapixels for local rendering.");
      return;
    }

    const snapshot = await fetchToolAccessStatus();
    if (snapshot?.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free collage render.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (snapshot?.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep rendering collages.");
      setShowPaymentRequiredModal(true);
      return;
    }

    setState("rendering");
    clearResult();

    try {
      const nextResult = await createCollageResult({
        backgroundColor,
        columns,
        cornerRadius,
        fitMode,
        gap,
        height,
        outputMimeType,
        padding,
        photos,
        quality,
        rows,
        width,
      });
      setResult(nextResult);
      setState("done");
      await recordToolUse();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not render this collage."
      );
    }
  };

  const copyAll = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.copyText);
    setCopied(true);
  };

  return (
    <>
      {paymentNotice ? (
        <div className="mb-4 rounded-md border bg-muted/40 p-3 text-sm">
          {paymentNotice.text}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Choose collage photos</h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB each.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={acceptedImageTypes}
            ariaLabel="Select images for Photo Collage Maker"
            className="mt-5 min-h-0 items-stretch justify-start p-4 text-left"
            inputRef={inputRef}
            multiple
            onFiles={handleFiles}
          >
            {photos.length ? (
              <div className="w-full" data-upload-no-click>
                <div className="grid gap-3 sm:grid-cols-2">
                  {photos.map((photo, index) => (
                    <div key={photo.id} className="rounded-md border bg-muted/20 p-2">
                      <img
                        src={photo.previewUrl}
                        alt={`${photo.file.name || "Selected image"} preview`}
                        className="h-28 w-full rounded border bg-background object-cover"
                      />
                      <div className="mt-2 min-w-0">
                        <p className="truncate text-sm font-medium">
                          {index + 1}. {photo.file.name || "Selected image"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {photo.width} x {photo.height}px
                        </p>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => movePhoto(index, -1)}
                          disabled={index === 0}
                        >
                          Up
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => movePhoto(index, 1)}
                          disabled={index === photos.length - 1}
                        >
                          Down
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => removePhoto(photo.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-center text-sm text-muted-foreground">
                  Drop new images here or click the open area to replace the set.
                </p>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">Drop images here or click to choose</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Files stay local in your browser while the collage is rendered.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Layout preset">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={presetId}
                onChange={(event) => applyPreset(event.target.value)}
              >
                {photoCollagePresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            <ControlLabel label="Fit mode">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={fitMode}
                onChange={(event) => {
                  setFitMode(event.target.value as PhotoCollageFitMode);
                  clearResult();
                }}
              >
                <option value="cover">Cover crop</option>
                <option value="contain">Contain with background</option>
                <option value="stretch">Stretch to cell</option>
              </select>
            </ControlLabel>
            <NumberControl label="Rows" max={8} min={1} value={rows} onChange={setRows} />
            <NumberControl
              label="Columns"
              max={8}
              min={1}
              value={columns}
              onChange={setColumns}
            />
            <NumberControl
              label="Canvas width"
              max={4096}
              min={128}
              value={width}
              onChange={setWidth}
            />
            <NumberControl
              label="Canvas height"
              max={4096}
              min={128}
              value={height}
              onChange={setHeight}
            />
            <NumberControl label="Padding" max={400} min={0} value={padding} onChange={setPadding} />
            <NumberControl label="Gap" max={200} min={0} value={gap} onChange={setGap} />
            <NumberControl
              label="Corner radius"
              max={200}
              min={0}
              value={cornerRadius}
              onChange={setCornerRadius}
            />
            <ControlLabel label="Background">
              <input
                className="h-10 w-full rounded-md border bg-background px-2"
                type="color"
                value={backgroundColor}
                onChange={(event) => {
                  setBackgroundColor(event.target.value);
                  clearResult();
                }}
              />
            </ControlLabel>
            <ControlLabel label="Export format">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputMimeType}
                onChange={(event) => {
                  setOutputMimeType(event.target.value as PhotoCollageExportMimeType);
                  clearResult();
                }}
              >
                {photoCollageOutputFormats.map((format) => (
                  <option key={format.mimeType} value={format.mimeType}>
                    {format.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            {selectedFormat.supportsQuality ? (
              <ControlLabel label={`Quality ${Math.round(quality * 100)}%`}>
                <input
                  type="range"
                  min="0.5"
                  max="1"
                  step="0.01"
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    clearResult();
                  }}
                  className="w-full"
                />
              </ControlLabel>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" onClick={renderCollage} disabled={state === "rendering"}>
              {state === "rendering" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Grid3X3 className="h-4 w-4" />
              )}
              Render collage
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </section>

        <section className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Collage result</h2>
              <p className="text-sm text-muted-foreground">
                Canvas dimensions, cell count, crop boxes, output file, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No images selected"
                text="Choose images to prepare a browser-local collage layout."
              />
            ) : null}
            {state === "ready" ? (
              <LayoutPreview
                layout={layoutPreview}
                requiredImageCount={requiredImageCount}
                selectedCount={photos.length}
                selectedPresetLabel={selectedPreset?.label ?? "Custom"}
              />
            ) : null}
            {state === "rendering" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rendering collage"
                text="Drawing images to canvas, exporting a Blob, and validating output dimensions."
              />
            ) : null}
            {state === "done" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not render this collage"
                text={message ?? "Check the selected images and layout settings."}
              />
            ) : null}
            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message ?? "Sign in or upgrade to keep rendering collages."}
              />
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-medium">Local collage rendering</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Selected images are decoded, arranged, rendered, previewed, and downloaded in this browser. Unsupported files, missing images, and failed renders do not consume a free use.
            </p>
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

function ControlLabel({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

function NumberControl({
  label,
  max,
  min,
  onChange,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <ControlLabel label={label}>
      <input
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </ControlLabel>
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
    <div className="rounded-lg border bg-muted/30 p-4">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}

function LayoutPreview({
  layout,
  requiredImageCount,
  selectedCount,
  selectedPresetLabel,
}: {
  layout: PhotoCollageLayout;
  requiredImageCount: number;
  selectedCount: number;
  selectedPresetLabel: string;
}) {
  const hasEnoughImages = selectedCount >= requiredImageCount;
  return (
    <div className="space-y-4">
      <div
        className={
          hasEnoughImages
            ? "rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950"
            : "rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950"
        }
      >
        <p className="inline-flex items-center gap-2 font-semibold">
          {hasEnoughImages ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
          {hasEnoughImages ? "Ready to render" : "More images needed"}
        </p>
        <p className="mt-1 text-sm">
          {selectedPresetLabel} uses {layout.rows} rows, {layout.columns} columns,
          and {requiredImageCount} cells. {selectedCount} image
          {selectedCount === 1 ? "" : "s"} selected.
        </p>
      </div>
      <StatsGrid
        items={[
          ["Canvas", `${layout.width} x ${layout.height}px`],
          ["Cells", String(requiredImageCount)],
          ["Padding", `${layout.options.padding}px`],
          ["Gap", `${layout.options.gap}px`],
          ["Fit mode", layout.options.fitMode],
          ["Background", layout.options.backgroundColor],
        ]}
      />
      {layout.cells.length ? <CellTable cells={layout.cells} /> : null}
    </div>
  );
}

function ResultView({
  copied,
  onCopyAll,
  result,
}: {
  copied: boolean;
  onCopyAll: () => void;
  result: CollageResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Result ready
            </p>
            <p className="mt-1 text-sm">
              {result.fileName} is ready at {result.outputWidth} x{" "}
              {result.outputHeight}px with {result.layout.cellCount} rendered cells.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-100"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      </div>

      <StatsGrid
        items={[
          ["File name", result.fileName],
          ["Output MIME", result.outputMimeType],
          ["Output size", formatPhotoCollageBytes(result.outputSize)],
          ["Canvas", `${result.outputWidth} x ${result.outputHeight}px`],
          ["Rows", String(result.layout.rows)],
          ["Columns", String(result.layout.columns)],
        ]}
      />

      <img
        src={result.previewUrl}
        alt="Generated photo collage preview"
        className="max-h-[28rem] w-full rounded-md border bg-muted/30 object-contain"
      />

      <CellTable cells={result.layout.cells} />

      <Button asChild className="w-full sm:w-auto">
        <a href={result.downloadUrl} download={result.fileName}>
          <Download className="h-4 w-4" />
          Download collage
        </a>
      </Button>
    </div>
  );
}

function StatsGrid({ items }: { items: [string, string][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-md border bg-muted/30 p-3">
          <p className="text-xs uppercase text-muted-foreground">{label}</p>
          <p className="mt-1 break-words text-sm font-semibold">{value}</p>
        </div>
      ))}
    </div>
  );
}

function CellTable({ cells }: { cells: PhotoCollageCell[] }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full min-w-[42rem] text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Cell</th>
            <th className="px-3 py-2">File</th>
            <th className="px-3 py-2">Destination</th>
            <th className="px-3 py-2">Crop box</th>
          </tr>
        </thead>
        <tbody>
          {cells.map((cell) => (
            <tr key={`${cell.index}-${cell.fileName}`} className="border-t">
              <td className="px-3 py-2">{cell.index + 1}</td>
              <td className="max-w-52 truncate px-3 py-2">{cell.fileName}</td>
              <td className="px-3 py-2">
                {cell.destination.x}, {cell.destination.y},{" "}
                {cell.destination.width} x {cell.destination.height}
              </td>
              <td className="px-3 py-2">
                {cell.crop.x}, {cell.crop.y}, {cell.crop.width} x{" "}
                {cell.crop.height}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function createCollageResult({
  backgroundColor,
  columns,
  cornerRadius,
  fitMode,
  gap,
  height,
  outputMimeType,
  padding,
  photos,
  quality,
  rows,
  width,
}: {
  backgroundColor: string;
  columns: number;
  cornerRadius: number;
  fitMode: PhotoCollageFitMode;
  gap: number;
  height: number;
  outputMimeType: PhotoCollageExportMimeType;
  padding: number;
  photos: LoadedPhoto[];
  quality: number;
  rows: number;
  width: number;
}) {
  const layout = createPhotoCollageLayout(
    photos.map((photo) => ({
      fileName: photo.file.name || "selected image",
      height: photo.height,
      width: photo.width,
    })),
    {
      backgroundColor,
      columns,
      cornerRadius,
      fitMode,
      gap,
      height,
      padding,
      rows,
      width,
    }
  );
  const canvas = document.createElement("canvas");
  canvas.width = layout.width;
  canvas.height = layout.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas drawing is not available in this browser.");

  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (const cell of layout.cells) {
    const photo = photos[cell.index];
    if (!photo) continue;
    drawPhotoCell(context, photo.source, cell, fitMode, backgroundColor, cornerRadius);
  }

  const blob = await canvasToBlob(canvas, outputMimeType, quality);
  if (blob.type.toLowerCase() !== outputMimeType) {
    throw new Error(
      `${getPhotoCollageOutputFormat(outputMimeType).label} export is not supported in this browser. Canvas returned ${blob.type || "an unknown MIME type"} instead.`
    );
  }
  if (!blob.size) throw new Error("The browser returned an empty collage file.");

  const decoded = await decodeBlobDimensions(blob);
  if (decoded.width !== layout.width || decoded.height !== layout.height) {
    throw new Error("The exported collage dimensions did not match the canvas.");
  }

  const fileName = buildPhotoCollageFileName(
    photos[0]?.file.name || "photo-collage",
    outputMimeType
  );
  const downloadUrl = URL.createObjectURL(blob);
  const previewUrl = URL.createObjectURL(blob);
  const copyText = buildPhotoCollageCopyText(
    {
      blobGenerated: true,
      cellCount: layout.cellCount,
      columns: layout.columns,
      dimensions: { height: decoded.height, width: decoded.width },
      fileName,
      fitMode,
      gap: layout.options.gap,
      outputMimeType: blob.type,
      outputSize: blob.size,
      padding: layout.options.padding,
      rows: layout.rows,
      toolName: "Photo Collage Maker",
    },
    layout.cells
  );

  return {
    blob,
    copyText,
    downloadUrl,
    fileName,
    layout,
    outputHeight: decoded.height,
    outputMimeType: blob.type,
    outputSize: blob.size,
    outputWidth: decoded.width,
    previewUrl,
  };
}

function drawPhotoCell(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  cell: PhotoCollageCell,
  fitMode: PhotoCollageFitMode,
  backgroundColor: string,
  cornerRadius: number
) {
  const { destination } = cell;
  context.save();
  roundedRectClip(context, destination.x, destination.y, destination.width, destination.height, cornerRadius);
  context.fillStyle = backgroundColor;
  context.fillRect(destination.x, destination.y, destination.width, destination.height);

  if (fitMode === "contain") {
    const sourceRatio = cell.source.width / cell.source.height;
    const destinationRatio = destination.width / destination.height;
    const drawWidth =
      sourceRatio > destinationRatio
        ? destination.width
        : destination.height * sourceRatio;
    const drawHeight =
      sourceRatio > destinationRatio
        ? destination.width / sourceRatio
        : destination.height;
    context.drawImage(
      source,
      0,
      0,
      cell.source.width,
      cell.source.height,
      destination.x + (destination.width - drawWidth) / 2,
      destination.y + (destination.height - drawHeight) / 2,
      drawWidth,
      drawHeight
    );
  } else {
    context.drawImage(
      source,
      cell.crop.x,
      cell.crop.y,
      cell.crop.width,
      cell.crop.height,
      destination.x,
      destination.y,
      destination.width,
      destination.height
    );
  }

  context.restore();
}

function roundedRectClip(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
  context.clip();
}

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

async function decodePhoto(file: File) {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    return {
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode the selected image."));
    image.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: PhotoCollageExportMimeType,
  quality: number
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser could not export this collage."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

async function decodeBlobDimensions(blob: Blob) {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(blob);
    const dimensions = { height: bitmap.height, width: bitmap.width };
    bitmap.close();
    return dimensions;
  }

  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImage(url);
    return { height: image.naturalHeight, width: image.naturalWidth };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function revokeResult(result: CollageResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  URL.revokeObjectURL(result.previewUrl);
}
