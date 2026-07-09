"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildPhotoContactSheetCopyText,
  buildPhotoContactSheetFileName,
  createPhotoContactSheetLayout,
  formatPhotoContactSheetBytes,
  photoContactSheetPagePresets,
  photoContactSheetSupportedImageTypes,
  type PhotoContactSheetCaptionMode,
  type PhotoContactSheetCell,
  type PhotoContactSheetFitMode,
  type PhotoContactSheetLayout,
  type PhotoContactSheetOptions,
  type PhotoContactSheetSortMode,
} from "@/lib/photo-contact-sheet-maker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Grid3X3,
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
  previewUrl: string;
  source: CanvasImageSource;
  width: number;
};

type ContactSheetResult = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  fileName: string;
  layout: PhotoContactSheetLayout;
  outputHeight: number;
  outputMimeType: string;
  outputSize: number;
  outputWidth: number;
  previewUrl: string;
};

type ToolState = "idle" | "ready" | "rendering" | "done" | "error" | "locked";

const toolSlug = "photo-contact-sheet-maker";
const maxFiles = 60;
const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 24_000_000;

export function PhotoContactSheetMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<LoadedPhoto[]>([]);
  const resultRef = useRef<ContactSheetResult | null>(null);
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
  const [presetId, setPresetId] = useState(photoContactSheetPagePresets[0].id);
  const [pageWidth, setPageWidth] = useState(
    photoContactSheetPagePresets[0].width
  );
  const [pageHeight, setPageHeight] = useState(
    photoContactSheetPagePresets[0].height
  );
  const [rows, setRows] = useState(4);
  const [columns, setColumns] = useState(5);
  const [margin, setMargin] = useState(120);
  const [gutter, setGutter] = useState(36);
  const [fontSize, setFontSize] = useState(24);
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [fitMode, setFitMode] = useState<PhotoContactSheetFitMode>("contain");
  const [captionMode, setCaptionMode] =
    useState<PhotoContactSheetCaptionMode>("filename");
  const [sortMode, setSortMode] = useState<PhotoContactSheetSortMode>("upload");
  const [border, setBorder] = useState(true);
  const [result, setResult] = useState<ContactSheetResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      for (const photo of photosRef.current)
        URL.revokeObjectURL(photo.previewUrl);
      revokeResult(resultRef.current);
    };
  }, []);

  const options: PhotoContactSheetOptions = useMemo(
    () => ({
      backgroundColor,
      border,
      captionMode,
      columns,
      fitMode,
      fontSize,
      gutter,
      margin,
      pageHeight,
      pageWidth,
      rows,
      sortMode,
    }),
    [
      backgroundColor,
      border,
      captionMode,
      columns,
      fitMode,
      fontSize,
      gutter,
      margin,
      pageHeight,
      pageWidth,
      rows,
      sortMode,
    ]
  );

  const layoutPreview = useMemo(
    () =>
      createPhotoContactSheetLayout(
        photos.map((photo, index) => ({
          fileName: photo.file.name || "selected image",
          height: photo.height,
          originalIndex: index,
          size: photo.file.size,
          width: photo.width,
        })),
        options
      ),
    [options, photos]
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
          if (
            !file.type.startsWith("image/") &&
            !hasSupportedExtension(file.name)
          ) {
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
    const preset = photoContactSheetPagePresets.find(
      (item) => item.id === nextPresetId
    );
    if (!preset) return;
    setPresetId(preset.id);
    setPageWidth(preset.width);
    setPageHeight(preset.height);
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

  const renderSheet = async () => {
    setCopied(false);
    setMessage(null);

    if (!photos.length) {
      setState("error");
      setMessage("Choose at least one image before making a contact sheet.");
      return;
    }
    if (pageWidth * pageHeight * layoutPreview.pageCount > maxCanvasPixels) {
      setState("error");
      setMessage(
        "Choose a smaller page, fewer images, or a smaller grid for local rendering."
      );
      return;
    }

    const snapshot = await fetchToolAccessStatus();
    if (snapshot?.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free contact sheet render.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (snapshot?.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep generating contact sheets.");
      setShowPaymentRequiredModal(true);
      return;
    }

    setState("rendering");
    clearResult();

    try {
      const nextResult = await createContactSheetResult(photos, options);
      setResult(nextResult);
      setState("done");
      await recordToolUse();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not render this contact sheet."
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
        <section className="self-start rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">
                Choose contact sheet photos
              </h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB each.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={photoContactSheetSupportedImageTypes}
            ariaLabel="Select images for Photo Contact Sheet Maker"
            className="mt-5 min-h-0 items-stretch justify-start p-4 text-left"
            inputRef={inputRef}
            multiple
            onFiles={handleFiles}
          >
            {photos.length ? (
              <div className="w-full" data-upload-no-click>
                <div className="grid gap-3 sm:grid-cols-2">
                  {photos.map((photo, index) => (
                    <div
                      key={photo.id}
                      className="rounded-md border bg-muted/20 p-2"
                    >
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
                          {photo.width} x {photo.height}px,{" "}
                          {formatPhotoContactSheetBytes(photo.file.size)}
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
                  Drop new images here or click the open area to replace the
                  set.
                </p>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">
                  Drop images here or click to choose
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Files stay local while the contact sheet is rendered.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Page preset">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={presetId}
                onChange={(event) => applyPreset(event.target.value)}
              >
                {photoContactSheetPagePresets.map((preset) => (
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
                  setFitMode(event.target.value as PhotoContactSheetFitMode);
                  clearResult();
                }}
              >
                <option value="contain">Contain</option>
                <option value="cover">Cover crop</option>
                <option value="stretch">Stretch</option>
              </select>
            </ControlLabel>
            <NumberControl
              label="Rows"
              max={12}
              min={1}
              value={rows}
              onChange={setRows}
            />
            <NumberControl
              label="Columns"
              max={12}
              min={1}
              value={columns}
              onChange={setColumns}
            />
            <NumberControl
              label="Page width"
              max={5000}
              min={512}
              value={pageWidth}
              onChange={setPageWidth}
            />
            <NumberControl
              label="Page height"
              max={5000}
              min={512}
              value={pageHeight}
              onChange={setPageHeight}
            />
            <NumberControl
              label="Margin"
              max={600}
              min={0}
              value={margin}
              onChange={setMargin}
            />
            <NumberControl
              label="Gutter"
              max={240}
              min={0}
              value={gutter}
              onChange={setGutter}
            />
            <NumberControl
              label="Caption font"
              max={48}
              min={8}
              value={fontSize}
              onChange={setFontSize}
            />
            <ControlLabel label="Caption">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={captionMode}
                onChange={(event) => {
                  setCaptionMode(
                    event.target.value as PhotoContactSheetCaptionMode
                  );
                  clearResult();
                }}
              >
                <option value="filename">Filename</option>
                <option value="filename-dimensions">
                  Filename and dimensions
                </option>
                <option value="index">Index only</option>
                <option value="none">No captions</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Sort">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={sortMode}
                onChange={(event) => {
                  setSortMode(event.target.value as PhotoContactSheetSortMode);
                  clearResult();
                }}
              >
                <option value="upload">Upload order</option>
                <option value="filename-asc">Filename A to Z</option>
                <option value="filename-desc">Filename Z to A</option>
              </select>
            </ControlLabel>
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
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={border}
              onChange={(event) => {
                setBorder(event.target.checked);
                clearResult();
              }}
            />
            Draw cell borders
          </label>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={renderSheet}
              disabled={state === "rendering"}
            >
              {state === "rendering" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Grid3X3 className="h-4 w-4" />
              )}
              Make contact sheet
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
              <FileImage className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Contact sheet result</h2>
              <p className="text-sm text-muted-foreground">
                Page count, grid geometry, captions, output file, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No images selected"
                text="Choose images to prepare a browser-local contact sheet layout."
              />
            ) : null}
            {state === "ready" ? (
              <LayoutPreview layout={layoutPreview} />
            ) : null}
            {state === "rendering" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rendering contact sheet"
                text="Drawing images to canvas, exporting a PNG Blob, and validating output dimensions."
              />
            ) : null}
            {state === "done" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not render this sheet"
                text={
                  message ?? "Check the selected images and layout settings."
                }
              />
            ) : null}
            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={
                  message ??
                  "Sign in or upgrade to keep generating contact sheets."
                }
              />
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-medium">Local contact sheet rendering</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Selected images are decoded, arranged, rendered, previewed, and
              downloaded in this browser. Unsupported files, empty selections,
              and failed renders do not consume a free use.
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

function LayoutPreview({ layout }: { layout: PhotoContactSheetLayout }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <p className="inline-flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-5 w-5" />
          Ready to render
        </p>
        <p className="mt-1 text-sm">
          {layout.imageCount} image{layout.imageCount === 1 ? "" : "s"} will use{" "}
          {layout.pageCount} page{layout.pageCount === 1 ? "" : "s"} with{" "}
          {layout.rows} rows and {layout.columns} columns per page.
        </p>
      </div>
      <StatsGrid
        items={[
          ["Page", `${layout.pageWidth} x ${layout.pageHeight}px`],
          [
            "Rendered canvas",
            `${layout.pageWidth} x ${layout.pageHeight * layout.pageCount}px`,
          ],
          ["Images per page", String(layout.imagesPerPage)],
          ["Margin", `${layout.margin}px`],
          ["Gutter", `${layout.gutter}px`],
          ["Caption height", `${layout.captionHeight}px`],
        ]}
      />
      {layout.cells.length ? (
        <CellTable cells={layout.cells.slice(0, 12)} />
      ) : null}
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
  result: ContactSheetResult;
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
              {result.outputHeight}px with {result.layout.imageCount} images.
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
          ["Output size", formatPhotoContactSheetBytes(result.outputSize)],
          ["Pages", String(result.layout.pageCount)],
          ["Rows", String(result.layout.rows)],
          ["Columns", String(result.layout.columns)],
        ]}
      />

      <img
        src={result.previewUrl}
        alt="Generated photo contact sheet preview"
        className="max-h-[36rem] w-full rounded-md border bg-muted/30 object-contain"
      />

      <CellTable cells={result.layout.cells} />

      <Button asChild className="w-full sm:w-auto">
        <a href={result.downloadUrl} download={result.fileName}>
          <Download className="h-4 w-4" />
          Download PNG
        </a>
      </Button>
    </div>
  );
}

function StatsGrid({ items }: { items: [string, string][] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-md border bg-muted/20 p-3">
          <p className="text-xs uppercase text-muted-foreground">{label}</p>
          <p className="mt-1 break-words font-medium">{value}</p>
        </div>
      ))}
    </div>
  );
}

function CellTable({ cells }: { cells: PhotoContactSheetCell[] }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Cell</th>
            <th className="px-3 py-2">File</th>
            <th className="px-3 py-2">Page</th>
            <th className="px-3 py-2">Destination</th>
          </tr>
        </thead>
        <tbody>
          {cells.map((cell) => (
            <tr key={`${cell.fileName}-${cell.index}`} className="border-t">
              <td className="px-3 py-2">{cell.index + 1}</td>
              <td className="max-w-48 truncate px-3 py-2">{cell.fileName}</td>
              <td className="px-3 py-2">{cell.page + 1}</td>
              <td className="px-3 py-2">
                {cell.destination.x},{cell.destination.y},{" "}
                {cell.destination.width} x {cell.destination.height}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function createContactSheetResult(
  photos: LoadedPhoto[],
  options: PhotoContactSheetOptions
): Promise<ContactSheetResult> {
  const layout = createPhotoContactSheetLayout(
    photos.map((photo, index) => ({
      fileName: photo.file.name || "selected image",
      height: photo.height,
      originalIndex: index,
      size: photo.file.size,
      width: photo.width,
    })),
    options
  );
  const sortedPhotos = sortLoadedPhotos(photos, options.sortMode);
  const canvas = document.createElement("canvas");
  canvas.width = layout.pageWidth;
  canvas.height = layout.pageHeight * layout.pageCount;

  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Canvas rendering is not available in this browser.");

  context.fillStyle = layout.options.backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.textBaseline = "top";
  context.font = `${layout.options.fontSize}px system-ui, -apple-system, BlinkMacSystemFont, sans-serif`;

  for (const cell of layout.cells) {
    const photo = sortedPhotos[cell.index];
    if (!photo) continue;

    if (layout.options.border) {
      context.strokeStyle = "#d4d4d8";
      context.lineWidth = 2;
      context.strokeRect(
        cell.destination.x,
        cell.destination.y,
        cell.destination.width,
        cell.destination.height + layout.captionHeight
      );
    }

    if (layout.options.fitMode === "contain") {
      const box = calculateContainDrawBox(photo, cell);
      context.drawImage(
        photo.source,
        0,
        0,
        photo.width,
        photo.height,
        box.x,
        box.y,
        box.width,
        box.height
      );
    } else {
      context.drawImage(
        photo.source,
        cell.crop.x,
        cell.crop.y,
        cell.crop.width,
        cell.crop.height,
        cell.destination.x,
        cell.destination.y,
        cell.destination.width,
        cell.destination.height
      );
    }

    if (cell.caption) {
      context.fillStyle = "#111827";
      context.fillText(
        truncateCanvasText(context, cell.caption, cell.destination.width - 16),
        cell.destination.x + cell.destination.width / 2,
        cell.destination.y + cell.destination.height + 8
      );
    }
  }

  const blob = await canvasToBlob(canvas);
  const firstName = photos[0]?.file.name || "photo-contact-sheet";
  const fileName = buildPhotoContactSheetFileName(firstName);
  const downloadUrl = URL.createObjectURL(blob);
  const previewUrl = URL.createObjectURL(blob);
  const copyText = buildPhotoContactSheetCopyText(
    {
      blobGenerated: true,
      columns: layout.columns,
      fileName,
      imageCount: layout.imageCount,
      outputMimeType: blob.type || "image/png",
      outputSize: blob.size,
      pageCount: layout.pageCount,
      pageHeight: layout.pageHeight,
      pageWidth: layout.pageWidth,
      rows: layout.rows,
    },
    layout
  );

  return {
    blob,
    copyText,
    downloadUrl,
    fileName,
    layout,
    outputHeight: canvas.height,
    outputMimeType: blob.type || "image/png",
    outputSize: blob.size,
    outputWidth: canvas.width,
    previewUrl,
  };
}

function calculateContainDrawBox(
  photo: LoadedPhoto,
  cell: PhotoContactSheetCell
) {
  const ratio = Math.min(
    cell.destination.width / photo.width,
    cell.destination.height / photo.height
  );
  const width = photo.width * ratio;
  const height = photo.height * ratio;

  return {
    height,
    width,
    x: cell.destination.x + (cell.destination.width - width) / 2,
    y: cell.destination.y + (cell.destination.height - height) / 2,
  };
}

function sortLoadedPhotos(
  photos: LoadedPhoto[],
  sortMode: PhotoContactSheetSortMode
) {
  const indexed = photos.map((photo, index) => ({ index, photo }));

  if (sortMode === "filename-asc") {
    return indexed
      .sort((a, b) => a.photo.file.name.localeCompare(b.photo.file.name))
      .map((item) => item.photo);
  }
  if (sortMode === "filename-desc") {
    return indexed
      .sort((a, b) => b.photo.file.name.localeCompare(a.photo.file.name))
      .map((item) => item.photo);
  }

  return indexed.sort((a, b) => a.index - b.index).map((item) => item.photo);
}

function truncateCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  if (context.measureText(text).width <= maxWidth) return text;
  let next = text;
  while (
    next.length > 3 &&
    context.measureText(`${next}...`).width > maxWidth
  ) {
    next = next.slice(0, -1);
  }
  return `${next}...`;
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(
          new Error("The browser could not export the contact sheet PNG.")
        );
        return;
      }
      resolve(blob);
    }, "image/png");
  });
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
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("The image could not be decoded."));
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

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

function revokeResult(result: ContactSheetResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  URL.revokeObjectURL(result.previewUrl);
}
