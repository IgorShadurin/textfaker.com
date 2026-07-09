"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildIdPhotoSheetCopyText,
  buildIdPhotoSheetFileName,
  createIdPhotoSheetLayout,
  formatIdPhotoBytes,
  getIdPhotoPaperPreset,
  getIdPhotoSizePreset,
  idPhotoExportFormats,
  idPhotoPaperPresets,
  idPhotoPrintSheetMakerSlug,
  idPhotoSizePresets,
  idPhotoSupportedImageTypes,
  type IdPhotoExportFormat,
  type IdPhotoFitMode,
  type IdPhotoSheetLayout,
} from "@/lib/id-photo-print-sheet-maker";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  Loader2,
  Lock,
  Printer,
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

type LoadedIdPhoto = {
  file: File;
  height: number;
  previewUrl: string;
  source: CanvasImageSource;
  width: number;
};

type SheetResult = {
  blob: Blob;
  copyText: string;
  downloadUrl: string;
  fileName: string;
  layout: IdPhotoSheetLayout;
  outputMimeType: string;
  outputSize: number;
  previewUrl: string;
};

type ToolState = "idle" | "ready" | "rendering" | "done" | "error" | "locked";

const maxFileSize = 50 * 1024 * 1024;
const maxCanvasPixels = 24_000_000;

export function IdPhotoPrintSheetMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<LoadedIdPhoto | null>(null);
  const resultRef = useRef<SheetResult | null>(null);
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
  } = useToolAccess(idPhotoPrintSheetMakerSlug);
  const [photo, setPhoto] = useState<LoadedIdPhoto | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [photoPresetId, setPhotoPresetId] = useState(idPhotoSizePresets[0].id);
  const [paperPresetId, setPaperPresetId] = useState(idPhotoPaperPresets[0].id);
  const [dpi, setDpi] = useState(300);
  const [margin, setMargin] = useState(0);
  const [gap, setGap] = useState(0);
  const [fitMode, setFitMode] = useState<IdPhotoFitMode>("cover");
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [cutGuides, setCutGuides] = useState(true);
  const [labels, setLabels] = useState(false);
  const [scaleRuler, setScaleRuler] = useState(false);
  const [outputMimeType, setOutputMimeType] =
    useState<IdPhotoExportFormat>("image/png");
  const [result, setResult] = useState<SheetResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      revokePhoto(photoRef.current);
      revokeResult(resultRef.current);
    };
  }, []);

  const selectedPhotoPreset =
    getIdPhotoSizePreset(photoPresetId) ?? idPhotoSizePresets[0];
  const selectedPaperPreset =
    getIdPhotoPaperPreset(paperPresetId) ?? idPhotoPaperPresets[0];

  const layoutPreview = useMemo(
    () =>
      createIdPhotoSheetLayout(
        { width: photo?.width ?? 900, height: photo?.height ?? 900 },
        {
          backgroundColor,
          cutGuides,
          dpi,
          fitMode,
          gap,
          labels,
          margin,
          paper: selectedPaperPreset,
          photo: selectedPhotoPreset,
          scaleRuler,
        }
      ),
    [
      backgroundColor,
      cutGuides,
      dpi,
      fitMode,
      gap,
      labels,
      margin,
      photo?.height,
      photo?.width,
      scaleRuler,
      selectedPaperPreset,
      selectedPhotoPreset,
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
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;

      setMessage(null);
      clearResult();

      if (
        !file.type.startsWith("image/") &&
        !hasSupportedExtension(file.name)
      ) {
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, AVIF, GIF, or BMP image.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      try {
        const decoded = await decodeIdPhoto(file);
        const nextPhoto: LoadedIdPhoto = {
          file,
          height: decoded.height,
          previewUrl: URL.createObjectURL(file),
          source: decoded.source,
          width: decoded.width,
        };
        setPhoto((current) => {
          revokePhoto(current);
          return nextPhoto;
        });
        setState("ready");
        if (inputRef.current) inputRef.current.value = "";
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The browser could not decode this image."
        );
      }
    },
    [clearResult]
  );

  const resetTool = () => {
    setPhoto((current) => {
      revokePhoto(current);
      return null;
    });
    clearResult();
    setMessage(null);
    setState("idle");
    if (inputRef.current) inputRef.current.value = "";
  };

  const renderSheet = async () => {
    setCopied(false);
    setMessage(null);

    if (!photo) {
      setState("error");
      setMessage("Choose one prepared ID photo before making a print sheet.");
      return;
    }

    if (layoutPreview.copyCount < 1) {
      setState("error");
      setMessage(
        "The selected photo size does not fit on this paper with the current margin and gap."
      );
      return;
    }

    if (
      layoutPreview.outputWidthPx * layoutPreview.outputHeightPx >
      maxCanvasPixels
    ) {
      setState("error");
      setMessage(
        "Reduce the DPI or choose a smaller paper size to stay under the local 24 megapixel rendering limit."
      );
      return;
    }

    const snapshot = await fetchToolAccessStatus();
    if (snapshot?.access === "needs_login") {
      setState("locked");
      setMessage("Sign in to unlock one more free ID photo sheet export.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (snapshot?.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep exporting ID photo sheets.");
      setShowPaymentRequiredModal(true);
      return;
    }

    setState("rendering");
    clearResult();

    try {
      const nextResult = await createSheetResult({
        layout: layoutPreview,
        outputMimeType,
        photo,
      });
      setResult(nextResult);
      setState("done");
      await recordToolUse();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not render this print sheet."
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
                Choose prepared ID photo
              </h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={idPhotoSupportedImageTypes}
            ariaLabel="Select an image for ID Photo Print Sheet Maker"
            className="mt-5 min-h-0 items-stretch justify-start p-4 text-left"
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            {photo ? (
              <div className="w-full" data-upload-no-click>
                <img
                  src={photo.previewUrl}
                  alt={`${photo.file.name || "Selected ID photo"} preview`}
                  className="h-48 w-full rounded-md border bg-muted/20 object-contain"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {photo.file.name || "Selected image"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {photo.width} x {photo.height}px,{" "}
                      {formatIdPhotoBytes(photo.file.size)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={resetTool}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-52 w-full flex-col items-center justify-center text-center">
                <UploadCloud className="h-10 w-10 text-muted-foreground" />
                <p className="mt-3 font-medium">
                  Drop an image here or click to choose
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The photo stays local while the print sheet is rendered.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="ID photo size">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={photoPresetId}
                onChange={(event) => {
                  setPhotoPresetId(event.target.value);
                  clearResult();
                  setState(photo ? "ready" : "idle");
                }}
              >
                {idPhotoSizePresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            <ControlLabel label="Paper size">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={paperPresetId}
                onChange={(event) => {
                  setPaperPresetId(event.target.value);
                  clearResult();
                  setState(photo ? "ready" : "idle");
                }}
              >
                {idPhotoPaperPresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
            <NumberControl
              label="DPI"
              min={72}
              max={1200}
              value={dpi}
              onChange={setDpi}
            />
            <NumberControl
              label={`Margin (${selectedPaperPreset.unit})`}
              min={0}
              max={selectedPaperPreset.unit === "in" ? 2 : 50}
              step={selectedPaperPreset.unit === "in" ? 0.05 : 1}
              value={margin}
              onChange={setMargin}
            />
            <NumberControl
              label={`Gap (${selectedPaperPreset.unit})`}
              min={0}
              max={selectedPaperPreset.unit === "in" ? 1 : 25}
              step={selectedPaperPreset.unit === "in" ? 0.05 : 1}
              value={gap}
              onChange={setGap}
            />
            <ControlLabel label="Fit mode">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={fitMode}
                onChange={(event) => {
                  setFitMode(event.target.value as IdPhotoFitMode);
                  clearResult();
                }}
              >
                <option value="cover">Cover crop</option>
                <option value="contain">Contain</option>
                <option value="stretch">Stretch</option>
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
            <ControlLabel label="Export format">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={outputMimeType}
                onChange={(event) => {
                  setOutputMimeType(event.target.value as IdPhotoExportFormat);
                  clearResult();
                }}
              >
                {idPhotoExportFormats.map((format) => (
                  <option key={format.mimeType} value={format.mimeType}>
                    {format.label}
                  </option>
                ))}
              </select>
            </ControlLabel>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <CheckboxControl
              checked={cutGuides}
              label="Cut guides"
              onChange={setCutGuides}
            />
            <CheckboxControl
              checked={labels}
              label="Cell labels"
              onChange={setLabels}
            />
            <CheckboxControl
              checked={scaleRuler}
              label="Scale ruler"
              onChange={setScaleRuler}
            />
          </div>

          <div className="mt-5 rounded-md border bg-muted/20 p-3 text-sm text-muted-foreground">
            {selectedPhotoPreset.notes} The sheet maker controls print geometry
            only; source-photo compliance still depends on the current agency
            rules.
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={renderSheet}
              disabled={state === "rendering"}
            >
              {state === "rendering" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              Make sheet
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
              <h2 className="text-xl font-semibold">Print sheet result</h2>
              <p className="text-sm text-muted-foreground">
                Exact output size, copies, layout cells, and download.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No ID photo selected"
                text="Choose one prepared portrait to calculate a print sheet."
              />
            ) : null}
            {state === "ready" ? (
              <LayoutPreview
                layout={layoutPreview}
                photoPreviewUrl={photo?.previewUrl}
              />
            ) : null}
            {state === "rendering" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rendering sheet"
                text="Drawing the repeated photo sheet locally and validating the export Blob."
              />
            ) : null}
            {state === "done" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not make this sheet"
                text={message ?? "Check the image and print settings."}
              />
            ) : null}
            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message ?? "Sign in or upgrade to keep exporting sheets."}
              />
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-medium">Browser-local print layout</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The selected photo is decoded, arranged, rendered, previewed, and
              downloaded in this browser. Unsupported files and failed exports
              do not consume a free use.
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

function LayoutPreview({
  layout,
  photoPreviewUrl,
}: {
  layout: IdPhotoSheetLayout;
  photoPreviewUrl?: string;
}) {
  const ratio = `${layout.outputWidthPx} / ${layout.outputHeightPx}`;

  return (
    <div>
      <div className="rounded-md border border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
          <div>
            <p className="font-semibold">
              {layout.copyCount} copies fit on this sheet
            </p>
            <p className="mt-1 text-sm">
              {layout.outputWidthPx} x {layout.outputHeightPx}px at {layout.dpi}{" "}
              DPI.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-md border bg-muted/20 p-3">
        <div
          className="relative mx-auto max-h-[460px] w-full max-w-xl border bg-white shadow-sm"
          style={{
            aspectRatio: ratio,
            backgroundColor: layout.options.backgroundColor,
          }}
          data-upload-no-click
        >
          {layout.cells.map((cell) => (
            <div
              key={cell.index}
              className="absolute overflow-hidden border border-dashed border-foreground/35 bg-muted/30"
              style={{
                height: `${
                  (cell.destination.height / layout.outputHeightPx) * 100
                }%`,
                left: `${(cell.destination.x / layout.outputWidthPx) * 100}%`,
                top: `${(cell.destination.y / layout.outputHeightPx) * 100}%`,
                width: `${
                  (cell.destination.width / layout.outputWidthPx) * 100
                }%`,
              }}
            >
              {photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt=""
                  className="h-full w-full object-cover opacity-80"
                />
              ) : null}
              {layout.options.labels ? (
                <span className="absolute bottom-1 left-1 rounded bg-background/85 px-1 text-[10px] text-foreground">
                  {cell.index + 1}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <Metric label="Rows" value={String(layout.rows)} />
        <Metric label="Columns" value={String(layout.columns)} />
        <Metric
          label="Photo pixels"
          value={`${layout.cells[0]?.destination.width ?? 0} x ${
            layout.cells[0]?.destination.height ?? 0
          }px`}
        />
        <Metric label="Copy count" value={String(layout.copyCount)} />
      </div>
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
  result: SheetResult;
}) {
  return (
    <div>
      <div className="rounded-md border border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
            <div>
              <p className="font-semibold">Print sheet ready</p>
              <p className="mt-1 text-sm">
                {result.layout.copyCount} copies, {result.layout.outputWidthPx}{" "}
                x {result.layout.outputHeightPx}px,{" "}
                {formatIdPhotoBytes(result.outputSize)}.
              </p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={onCopyAll}>
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-md border bg-muted/20 p-3">
        <img
          src={result.previewUrl}
          alt="Rendered ID photo print sheet preview"
          className="mx-auto max-h-[460px] rounded border bg-white object-contain"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <Button asChild>
          <a href={result.downloadUrl} download={result.fileName}>
            <Download className="h-4 w-4" />
            Download{" "}
            {result.outputMimeType === "application/pdf" ? "PDF" : "PNG"}
          </a>
        </Button>
      </div>

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <Metric label="File name" value={result.fileName} />
        <Metric label="MIME type" value={result.outputMimeType} />
        <Metric label="Rows" value={String(result.layout.rows)} />
        <Metric label="Columns" value={String(result.layout.columns)} />
        <Metric label="Copies" value={String(result.layout.copyCount)} />
        <Metric label="DPI" value={String(result.layout.dpi)} />
      </div>
    </div>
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
    <div className="rounded-lg border bg-muted/20 p-5">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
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
    <label className="block text-sm font-medium">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

function NumberControl({
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}) {
  return (
    <ControlLabel label={label}>
      <input
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        max={max}
        min={min}
        step={step}
        type="number"
        value={value}
        onChange={(event) => {
          const nextValue = Number(event.target.value);
          if (Number.isFinite(nextValue)) onChange(nextValue);
        }}
      />
    </ControlLabel>
  );
}

function CheckboxControl({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 break-words font-medium">{value}</p>
    </div>
  );
}

async function createSheetResult({
  layout,
  outputMimeType,
  photo,
}: {
  layout: IdPhotoSheetLayout;
  outputMimeType: IdPhotoExportFormat;
  photo: LoadedIdPhoto;
}): Promise<SheetResult> {
  const canvas = renderSheetCanvas(layout, photo.source);
  const previewBlob = await canvasToBlob(canvas, "image/png");
  const blob =
    outputMimeType === "application/pdf"
      ? await createPdfBlobFromCanvas(canvas, layout)
      : previewBlob;
  const fileName = buildIdPhotoSheetFileName(
    photo.file.name,
    layout.options.paper.id,
    layout.dpi,
    outputMimeType
  );
  const downloadUrl = URL.createObjectURL(blob);
  const previewUrl =
    outputMimeType === "application/pdf"
      ? URL.createObjectURL(previewBlob)
      : downloadUrl;
  const summary = {
    blobGenerated: blob.size > 0,
    fileName,
    layout,
    outputMimeType,
    outputSize: blob.size,
    sourceFileName: photo.file.name || "selected image",
    sourceHeight: photo.height,
    sourceWidth: photo.width,
  };

  return {
    blob,
    copyText: buildIdPhotoSheetCopyText(summary),
    downloadUrl,
    fileName,
    layout,
    outputMimeType,
    outputSize: blob.size,
    previewUrl,
  };
}

function renderSheetCanvas(
  layout: IdPhotoSheetLayout,
  source: CanvasImageSource
) {
  const canvas = document.createElement("canvas");
  canvas.width = layout.outputWidthPx;
  canvas.height = layout.outputHeightPx;
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Canvas rendering is not available in this browser.");

  context.fillStyle = layout.options.backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (const cell of layout.cells) {
    context.save();
    context.beginPath();
    context.rect(
      cell.destination.x,
      cell.destination.y,
      cell.destination.width,
      cell.destination.height
    );
    context.clip();

    if (layout.options.fitMode === "contain") {
      const scale = Math.min(
        cell.destination.width / cell.crop.width,
        cell.destination.height / cell.crop.height
      );
      const drawnWidth = cell.crop.width * scale;
      const drawnHeight = cell.crop.height * scale;
      const x = cell.destination.x + (cell.destination.width - drawnWidth) / 2;
      const y =
        cell.destination.y + (cell.destination.height - drawnHeight) / 2;
      context.drawImage(
        source,
        0,
        0,
        cell.crop.width,
        cell.crop.height,
        x,
        y,
        drawnWidth,
        drawnHeight
      );
    } else {
      context.drawImage(
        source,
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

    context.restore();

    if (layout.options.cutGuides) drawCutGuides(context, cell.destination);
    if (layout.options.labels)
      drawLabel(context, cell.index + 1, cell.destination);
  }

  if (layout.options.scaleRuler) drawScaleRuler(context, layout);
  return canvas;
}

function drawCutGuides(
  context: CanvasRenderingContext2D,
  destination: { height: number; width: number; x: number; y: number }
) {
  const mark = Math.max(
    12,
    Math.round(Math.min(destination.width, destination.height) * 0.05)
  );
  context.save();
  context.strokeStyle = "#111827";
  context.lineWidth = 1;
  for (const [x, y, dx, dy] of [
    [destination.x, destination.y, mark, 0],
    [destination.x, destination.y, 0, mark],
    [destination.x + destination.width, destination.y, -mark, 0],
    [destination.x + destination.width, destination.y, 0, mark],
    [destination.x, destination.y + destination.height, mark, 0],
    [destination.x, destination.y + destination.height, 0, -mark],
    [
      destination.x + destination.width,
      destination.y + destination.height,
      -mark,
      0,
    ],
    [
      destination.x + destination.width,
      destination.y + destination.height,
      0,
      -mark,
    ],
  ]) {
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + dx, y + dy);
    context.stroke();
  }
  context.restore();
}

function drawLabel(
  context: CanvasRenderingContext2D,
  index: number,
  destination: { height: number; width: number; x: number; y: number }
) {
  context.save();
  context.fillStyle = "rgba(255,255,255,0.82)";
  context.fillRect(
    destination.x + 6,
    destination.y + destination.height - 28,
    52,
    20
  );
  context.fillStyle = "#111827";
  context.font = "14px sans-serif";
  context.fillText(
    String(index),
    destination.x + 14,
    destination.y + destination.height - 13
  );
  context.restore();
}

function drawScaleRuler(
  context: CanvasRenderingContext2D,
  layout: IdPhotoSheetLayout
) {
  const rulerWidth = layout.dpi;
  const x = Math.max(10, layout.outputWidthPx - rulerWidth - 20);
  const y = Math.max(10, layout.outputHeightPx - 34);
  context.save();
  context.strokeStyle = "#111827";
  context.fillStyle = "#111827";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x + rulerWidth, y);
  context.stroke();
  for (let tick = 0; tick <= 4; tick += 1) {
    const tx = x + (rulerWidth / 4) * tick;
    context.beginPath();
    context.moveTo(tx, y - 7);
    context.lineTo(tx, y + 7);
    context.stroke();
  }
  context.font = "14px sans-serif";
  context.fillText("1 in", x, y - 10);
  context.restore();
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/png" | "image/jpeg"
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The browser did not create an output Blob."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      0.92
    );
  });
}

async function createPdfBlobFromCanvas(
  canvas: HTMLCanvasElement,
  layout: IdPhotoSheetLayout
) {
  const jpegBlob = await canvasToBlob(canvas, "image/jpeg");
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pageWidthPt = layout.paperWidthIn * 72;
  const pageHeightPt = layout.paperHeightIn * 72;
  const content = `q\n${pageWidthPt.toFixed(2)} 0 0 ${pageHeightPt.toFixed(
    2
  )} 0 0 cm\n/Im0 Do\nQ`;
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;
  const pushText = (text: string) => {
    const bytes = encoder.encode(text);
    parts.push(copyToArrayBuffer(bytes));
    byteLength += bytes.length;
  };
  const pushBytes = (bytes: Uint8Array) => {
    parts.push(copyToArrayBuffer(bytes));
    byteLength += bytes.length;
  };
  const pushObject = (id: number, body: () => void) => {
    offsets[id] = byteLength;
    pushText(`${id} 0 obj\n`);
    body();
    pushText("\nendobj\n");
  };

  pushText("%PDF-1.4\n");
  pushObject(1, () => pushText("<< /Type /Catalog /Pages 2 0 R >>"));
  pushObject(2, () => pushText("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  pushObject(3, () =>
    pushText(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt.toFixed(
        2
      )} ${pageHeightPt.toFixed(
        2
      )}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
    )
  );
  pushObject(4, () => {
    pushText(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushText("\nendstream");
  });
  pushObject(5, () =>
    pushText(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  );

  const xrefOffset = byteLength;
  pushText("xref\n0 6\n0000000000 65535 f \n");
  for (let index = 1; index <= 5; index += 1) {
    pushText(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );
  return new Blob(parts, { type: "application/pdf" });
}

function copyToArrayBuffer(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer as ArrayBuffer;
}

function decodeIdPhoto(file: File) {
  return new Promise<{
    height: number;
    source: CanvasImageSource;
    width: number;
  }>((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        height: image.naturalHeight,
        source: image,
        width: image.naturalWidth,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be decoded in the browser."));
    };
    image.src = url;
  });
}

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

function revokePhoto(photo: LoadedIdPhoto | null) {
  if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
}

function revokeResult(result: SheetResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  if (result.previewUrl !== result.downloadUrl)
    URL.revokeObjectURL(result.previewUrl);
}
