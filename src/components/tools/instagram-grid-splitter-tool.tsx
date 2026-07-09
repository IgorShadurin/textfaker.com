"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildInstagramGridCopyText,
  buildInstagramGridTileFileName,
  buildInstagramGridZipFileName,
  createInstagramGridLayout,
  formatInstagramGridBytes,
  getInstagramGridOutputFormat,
  instagramGridOutputFormats,
  instagramGridPresets,
  type InstagramGridExportMimeType,
  type InstagramGridFitMode,
  type InstagramGridLayout,
  type InstagramGridOrderMode,
  type InstagramGridTile,
} from "@/lib/instagram-grid-splitter";
import { zipSync } from "fflate";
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

type LoadedImage = {
  file: File;
  height: number;
  previewUrl: string;
  source: CanvasImageSource;
  width: number;
};

type TileResult = InstagramGridTile & {
  blob: Blob;
  downloadUrl: string;
  size: number;
};

type SplitResult = {
  copyText: string;
  layout: InstagramGridLayout;
  outputMimeType: InstagramGridExportMimeType;
  tiles: TileResult[];
  zipBlob: Blob;
  zipFileName: string;
  zipUrl: string;
};

type ToolState = "idle" | "selected" | "splitting" | "ready" | "error" | "locked";

const toolSlug = "instagram-grid-splitter";
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 48_000_000;
const acceptedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export function InstagramGridSplitterTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const loadedImageRef = useRef<LoadedImage | null>(null);
  const resultRef = useRef<SplitResult | null>(null);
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
  const [presetId, setPresetId] =
    useState<(typeof instagramGridPresets)[number]["id"]>("profile-3x3");
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);
  const [tileAspectWidth, setTileAspectWidth] = useState(1);
  const [tileAspectHeight, setTileAspectHeight] = useState(1);
  const [fitMode, setFitMode] = useState<InstagramGridFitMode>("cover");
  const [orderMode, setOrderMode] = useState<InstagramGridOrderMode>("grid");
  const [outputMimeType, setOutputMimeType] =
    useState<InstagramGridExportMimeType>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<SplitResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadedImageRef.current = loadedImage;
  }, [loadedImage]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      revokeLoadedImage(loadedImageRef.current);
      revokeSplitResult(resultRef.current);
    };
  }, []);

  const layout = useMemo(() => {
    if (!loadedImage) return null;
    return createInstagramGridLayout(
      {
        columns,
        fitMode,
        orderMode,
        rows,
        sourceHeight: loadedImage.height,
        sourceWidth: loadedImage.width,
        tileAspectHeight,
        tileAspectWidth,
      },
      loadedImage.file.name
    );
  }, [
    columns,
    fitMode,
    loadedImage,
    orderMode,
    rows,
    tileAspectHeight,
    tileAspectWidth,
  ]);

  const selectedFormat = getInstagramGridOutputFormat(outputMimeType);

  const clearResult = useCallback(() => {
    setCopied(false);
    setResult((current) => {
      revokeSplitResult(current);
      return null;
    });
  }, []);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
    setLoadedImage((current) => {
      revokeLoadedImage(current);
      return null;
    });
    clearResult();
    if (inputRef.current) inputRef.current.value = "";
  }, [clearResult, setPaymentNotice]);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      const file = fileList?.[0];
      if (!file) return;

      setPaymentNotice(null);
      setMessage(null);
      clearResult();

      if (!file.type.startsWith("image/") && !hasSupportedExtension(file.name)) {
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, AVIF, GIF, or BMP image file.");
        return;
      }
      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        setState("selected");
        const decoded = await decodeImage(file);
        if (decoded.width * decoded.height > maxCanvasPixels) {
          closeDecodedSource(decoded.source);
          throw new Error("Choose an image at or below 48 megapixels for local splitting.");
        }
        setLoadedImage((current) => {
          revokeLoadedImage(current);
          return {
            file,
            height: decoded.height,
            previewUrl: URL.createObjectURL(file),
            source: decoded.source,
            width: decoded.width,
          };
        });
        if (inputRef.current) inputRef.current.value = "";
      } catch (error) {
        setLoadedImage((current) => {
          revokeLoadedImage(current);
          return null;
        });
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded in the browser."
        );
      }
    },
    [clearResult, setPaymentNotice]
  );

  const applyPreset = (nextPresetId: string) => {
    const preset = instagramGridPresets.find((item) => item.id === nextPresetId);
    if (!preset) return;
    setPresetId(preset.id);
    setRows(preset.rows);
    setColumns(preset.columns);
    setTileAspectWidth(preset.tileAspectWidth);
    setTileAspectHeight(preset.tileAspectHeight);
    setOrderMode(preset.orderMode);
    clearResult();
    if (loadedImage) setState("selected");
  };

  const splitImage = async () => {
    if (!loadedImage || !layout) {
      setState("error");
      setMessage("Choose an image before splitting it into grid tiles.");
      return;
    }
    if (layout.tileCount > 30) {
      setState("error");
      setMessage("Choose 30 tiles or fewer for a browser-local export.");
      return;
    }
    if (layout.tileWidth < 120 || layout.tileHeight < 120) {
      setState("error");
      setMessage("The selected grid creates tiles smaller than 120 px. Use fewer rows or columns.");
      return;
    }
    if (layout.tileWidth * layout.tileHeight > maxCanvasPixels) {
      setState("error");
      setMessage("Each tile must stay at or below 48 megapixels.");
      return;
    }

    setState("splitting");
    setMessage(null);
    clearResult();

    const accessSnapshot = await fetchToolAccessStatus();
    if (!accessSnapshot) {
      setState("error");
      setMessage("Failed to check tool access. Please try again.");
      return;
    }
    if (accessSnapshot.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free grid split.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep splitting images.");
      setShowPaymentRequiredModal(true);
      return;
    }

    try {
      const nextResult = await createSplitResult({
        image: loadedImage,
        layout,
        outputMimeType,
        quality,
      });
      const recordedUse = await recordToolUse();
      if (!recordedUse) {
        revokeSplitResult(nextResult);
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }
      setResult(nextResult);
      setState("ready");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not export the grid tiles."
      );
    }
  };

  const copyAll = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      {paymentNotice ? (
        <div className="mb-4 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          {paymentNotice.text}
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="self-start rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Choose one image</h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={acceptedImageTypes}
            ariaLabel="Select an image for Instagram Grid Splitter"
            className="mt-5 min-h-0 p-4"
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            {loadedImage ? (
              <div className="w-full" data-upload-no-click>
                <img
                  src={loadedImage.previewUrl}
                  alt={`Selected preview for ${loadedImage.file.name || "Instagram grid image"}`}
                  className="max-h-72 w-full rounded-md border bg-muted object-contain"
                />
                <div className="mt-3 text-left">
                  <p className="truncate text-sm font-medium">
                    {loadedImage.file.name || "Selected image"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {loadedImage.width} x {loadedImage.height}px,{" "}
                    {formatInstagramGridBytes(loadedImage.file.size)}
                  </p>
                </div>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  Drop another image here or click the open area to replace it.
                </p>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">Drop an image here or click to choose</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The image stays in this browser while tiles are generated.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Grid preset">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={presetId}
                onChange={(event) => applyPreset(event.target.value)}
              >
                {instagramGridPresets.map((preset) => (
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
                  setFitMode(event.target.value as InstagramGridFitMode);
                  clearResult();
                  if (loadedImage) setState("selected");
                }}
              >
                <option value="cover">Fill and crop</option>
                <option value="contain">Use full image</option>
              </select>
            </ControlLabel>
            <NumberControl label="Rows" max={10} min={1} value={rows} onChange={setRows} />
            <NumberControl
              label="Columns"
              max={10}
              min={1}
              value={columns}
              onChange={setColumns}
            />
            <NumberControl
              label="Tile aspect width"
              max={9}
              min={1}
              value={tileAspectWidth}
              onChange={setTileAspectWidth}
            />
            <NumberControl
              label="Tile aspect height"
              max={16}
              min={1}
              value={tileAspectHeight}
              onChange={setTileAspectHeight}
            />
            <ControlLabel label="Posting order">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={orderMode}
                onChange={(event) => {
                  setOrderMode(event.target.value as InstagramGridOrderMode);
                  clearResult();
                  if (loadedImage) setState("selected");
                }}
              >
                <option value="grid">Grid: bottom-right first</option>
                <option value="carousel">Carousel: left to right</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Export format">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputMimeType}
                onChange={(event) => {
                  setOutputMimeType(event.target.value as InstagramGridExportMimeType);
                  clearResult();
                  if (loadedImage) setState("selected");
                }}
              >
                {instagramGridOutputFormats.map((format) => (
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
                    if (loadedImage) setState("selected");
                  }}
                  className="w-full"
                />
              </ControlLabel>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={!loadedImage || state === "splitting"}
              onClick={() => void splitImage()}
            >
              {state === "splitting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Grid3X3 className="h-4 w-4" />
              )}
              Split image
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
              <h2 className="text-xl font-semibold">Grid result</h2>
              <p className="text-sm text-muted-foreground">
                Tile count, crop boxes, posting order, and downloads.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No image selected"
                text="Choose one image to preview grid dimensions and export tiles."
              />
            ) : null}
            {state === "selected" && layout ? <LayoutPreview layout={layout} /> : null}
            {state === "splitting" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Splitting image"
                text="Drawing crop rectangles to canvas tiles and building a local ZIP file."
              />
            ) : null}
            {state === "ready" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not split this image"
                text={message ?? "Check the image and grid settings."}
              />
            ) : null}
            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message ?? "Sign in or upgrade to keep splitting images."}
              />
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-medium">Browser-local grid splitting</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Images are decoded, cropped, tiled, zipped, previewed, and downloaded locally in this browser. Unsupported files and failed exports do not consume a free use.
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

function LayoutPreview({ layout }: { layout: InstagramGridLayout }) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Grid preview ready
            </p>
            <p className="mt-1 text-sm">
              {layout.tileCount} tiles, each {layout.tileWidth} x {layout.tileHeight}px.
            </p>
          </div>
        </div>
      </div>
      <StatsGrid
        items={[
          ["Source", `${layout.sourceWidth} x ${layout.sourceHeight}px`],
          ["Grid", `${layout.columns} x ${layout.rows}`],
          ["Tiles", String(layout.tileCount)],
          ["Tile size", `${layout.tileWidth} x ${layout.tileHeight}px`],
          ["Fit mode", layout.fitMode],
          [
            "Posting order",
            layout.orderMode === "carousel" ? "Left to right" : "Bottom-right first",
          ],
        ]}
      />
      <TileTable tiles={layout.tiles} />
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
  result: SplitResult;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5" />
              Grid tiles ready
            </p>
            <p className="mt-1 text-sm">
              {result.tiles.length} {getInstagramGridOutputFormat(result.outputMimeType).label} tiles and one ZIP file are ready.
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={onCopyAll}>
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      </div>

      <StatsGrid
        items={[
          ["ZIP", formatInstagramGridBytes(result.zipBlob.size)],
          ["Grid", `${result.layout.columns} x ${result.layout.rows}`],
          ["Tile size", `${result.layout.tileWidth} x ${result.layout.tileHeight}px`],
          ["Format", getInstagramGridOutputFormat(result.outputMimeType).label],
        ]}
      />

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <a href={result.zipUrl} download={result.zipFileName}>
            <Download className="h-4 w-4" />
            Download ZIP
          </a>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {result.tiles
          .slice()
          .sort((a, b) => a.postOrder - b.postOrder)
          .map((tile) => (
            <div key={tile.fileName} className="rounded-lg border bg-muted/20 p-3">
              <img
                src={tile.downloadUrl}
                alt={`Grid tile post ${tile.postOrder}`}
                className="aspect-square w-full rounded-md border bg-background object-contain"
              />
              <div className="mt-2 text-sm">
                <p className="font-medium">Post {tile.postOrder}</p>
                <p className="break-all text-xs text-muted-foreground">{tile.fileName}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Row {tile.row + 1}, column {tile.column + 1}, crop {tile.crop.x},{tile.crop.y},{" "}
                  {tile.crop.width} x {tile.crop.height}
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="mt-3 w-full">
                <a href={tile.downloadUrl} download={tile.fileName}>
                  <Download className="h-4 w-4" />
                  Download tile
                </a>
              </Button>
            </div>
          ))}
      </div>
    </div>
  );
}

function TileTable({ tiles }: { tiles: InstagramGridTile[] }) {
  return (
    <div className="max-h-80 overflow-auto rounded-lg border">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Post</th>
            <th className="px-3 py-2">Position</th>
            <th className="px-3 py-2">Crop box</th>
            <th className="px-3 py-2">Output</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {tiles
            .slice()
            .sort((a, b) => a.postOrder - b.postOrder)
            .map((tile) => (
              <tr key={`${tile.row}-${tile.column}`}>
                <td className="px-3 py-2 font-medium">{tile.postOrder}</td>
                <td className="px-3 py-2">
                  Row {tile.row + 1}, column {tile.column + 1}
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {tile.crop.x},{tile.crop.y},{tile.crop.width}x{tile.crop.height}
                </td>
                <td className="px-3 py-2">
                  {tile.outputWidth} x {tile.outputHeight}px
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function StatsGrid({ items }: { items: [string, string][] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-md border bg-muted/20 p-3">
          <div className="text-xs font-medium uppercase text-muted-foreground">
            {label}
          </div>
          <div className="mt-1 break-words text-sm font-medium">{value}</div>
        </div>
      ))}
    </div>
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
    <div className="rounded-md border bg-muted/30 p-5">
      <div className="flex items-center gap-2 font-medium">
        {icon}
        {title}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

async function createSplitResult({
  image,
  layout,
  outputMimeType,
  quality,
}: {
  image: LoadedImage;
  layout: InstagramGridLayout;
  outputMimeType: InstagramGridExportMimeType;
  quality: number;
}): Promise<SplitResult> {
  const entries: Record<string, Uint8Array> = {};
  const tiles: TileResult[] = [];

  for (const tile of layout.tiles) {
    const blob = await renderTileBlob(image.source, tile, outputMimeType, quality);
    const fileName = buildInstagramGridTileFileName(
      image.file.name,
      tile.row,
      tile.column,
      tile.postOrder,
      outputMimeType
    );
    const bytes = new Uint8Array(await blob.arrayBuffer());
    entries[fileName] = bytes;
    tiles.push({
      ...tile,
      blob,
      downloadUrl: URL.createObjectURL(blob),
      fileName,
      size: blob.size,
    });
  }

  const manifest = buildInstagramGridCopyText(
    {
      columns: layout.columns,
      fileName: image.file.name || "selected image",
      fitMode: layout.fitMode,
      orderMode: layout.orderMode,
      outputMimeType,
      rows: layout.rows,
      sourceHeight: layout.sourceHeight,
      sourceWidth: layout.sourceWidth,
      tileCount: layout.tileCount,
      tileHeight: layout.tileHeight,
      tileWidth: layout.tileWidth,
    },
    tiles
  );
  entries["manifest.txt"] = new TextEncoder().encode(manifest);
  const zipBytes = zipSync(entries);
  const zipBlob = new Blob([zipBytes], { type: "application/zip" });
  const zipFileName = buildInstagramGridZipFileName(image.file.name);
  const zipUrl = URL.createObjectURL(zipBlob);
  const copyText = buildInstagramGridCopyText(
    {
      columns: layout.columns,
      fileName: image.file.name || "selected image",
      fitMode: layout.fitMode,
      orderMode: layout.orderMode,
      outputMimeType,
      rows: layout.rows,
      sourceHeight: layout.sourceHeight,
      sourceWidth: layout.sourceWidth,
      tileCount: layout.tileCount,
      tileHeight: layout.tileHeight,
      tileWidth: layout.tileWidth,
      zipSize: zipBlob.size,
    },
    tiles
  );

  return {
    copyText,
    layout,
    outputMimeType,
    tiles,
    zipBlob,
    zipFileName,
    zipUrl,
  };
}

function renderTileBlob(
  source: CanvasImageSource,
  tile: InstagramGridTile,
  outputMimeType: InstagramGridExportMimeType,
  quality: number
) {
  return new Promise<Blob>((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = tile.outputWidth;
    canvas.height = tile.outputHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      reject(new Error("Canvas rendering is not available in this browser."));
      return;
    }
    context.drawImage(
      source,
      tile.crop.x,
      tile.crop.y,
      tile.crop.width,
      tile.crop.height,
      0,
      0,
      tile.outputWidth,
      tile.outputHeight
    );
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser could not create an output image Blob."));
          return;
        }
        resolve(blob);
      },
      outputMimeType,
      outputMimeType === "image/png" ? undefined : quality
    );
  });
}

async function decodeImage(file: File) {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("This image could not be decoded."));
      element.src = url;
    });
    return {
      height: image.naturalHeight,
      source: image,
      width: image.naturalWidth,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function revokeLoadedImage(image: LoadedImage | null) {
  if (!image) return;
  URL.revokeObjectURL(image.previewUrl);
  closeDecodedSource(image.source);
}

function closeDecodedSource(source: CanvasImageSource) {
  if ("close" in source && typeof source.close === "function") {
    source.close();
  }
}

function revokeSplitResult(result: SplitResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.zipUrl);
  for (const tile of result.tiles) URL.revokeObjectURL(tile.downloadUrl);
}

function hasSupportedExtension(name: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(name);
}
