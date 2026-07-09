"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  buildWalletPhotoManifest,
  buildWalletPhotoSheetCopyText,
  buildWalletPhotoSheetFileName,
  createWalletPhotoSheetLayout,
  formatWalletPhotoBytes,
  getWalletPhotoPaperPreset,
  getWalletPhotoSizePreset,
  walletPhotoPaperPresets,
  walletPhotoSheetMakerSlug,
  walletPhotoSizePresets,
  walletPhotoSupportedImageTypes,
  type WalletPhotoFillMode,
  type WalletPhotoFitMode,
  type WalletPhotoSheetLayout,
  type WalletPhotoSheetSummary,
} from "@/lib/wallet-photo-sheet-maker";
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

type LoadedWalletPhoto = {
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
  layout: WalletPhotoSheetLayout;
  manifest: string;
  manifestFileName: string;
  manifestUrl: string;
  outputSize: number;
  previewUrl: string;
};

type ToolState = "idle" | "ready" | "rendering" | "done" | "error" | "locked";

const maxFileSize = 50 * 1024 * 1024;
const maxFileCount = 24;
const maxCanvasPixels = 24_000_000;

export function WalletPhotoSheetMakerTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<LoadedWalletPhoto[]>([]);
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
  } = useToolAccess(walletPhotoSheetMakerSlug);
  const [photos, setPhotos] = useState<LoadedWalletPhoto[]>([]);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [photoPresetId, setPhotoPresetId] = useState(
    walletPhotoSizePresets[0].id
  );
  const [paperPresetId, setPaperPresetId] = useState(
    walletPhotoPaperPresets[0].id
  );
  const [dpi, setDpi] = useState(300);
  const [margin, setMargin] = useState(0);
  const [gap, setGap] = useState(0);
  const [fitMode, setFitMode] = useState<WalletPhotoFitMode>("cover");
  const [fillMode, setFillMode] = useState<WalletPhotoFillMode>("cycle");
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [cutGuides, setCutGuides] = useState(true);
  const [border, setBorder] = useState(false);
  const [labels, setLabels] = useState(false);
  const [result, setResult] = useState<SheetResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach(revokePhoto);
      revokeResult(resultRef.current);
    };
  }, []);

  const selectedPhotoPreset =
    getWalletPhotoSizePreset(photoPresetId) ?? walletPhotoSizePresets[0];
  const selectedPaperPreset =
    getWalletPhotoPaperPreset(paperPresetId) ?? walletPhotoPaperPresets[0];

  const sourceInfo = useMemo(
    () =>
      photos.map((photo) => ({
        fileName: photo.file.name || "selected image",
        height: photo.height,
        width: photo.width,
      })),
    [photos]
  );

  const layoutPreview = useMemo(
    () =>
      createWalletPhotoSheetLayout(
        sourceInfo.length > 0
          ? sourceInfo
          : [{ fileName: "preview image", width: 900, height: 1350 }],
        {
          backgroundColor,
          border,
          cutGuides,
          dpi,
          fillMode,
          fitMode,
          gap,
          labels,
          margin,
          paper: selectedPaperPreset,
          photo: selectedPhotoPreset,
        }
      ),
    [
      backgroundColor,
      border,
      cutGuides,
      dpi,
      fillMode,
      fitMode,
      gap,
      labels,
      margin,
      selectedPaperPreset,
      selectedPhotoPreset,
      sourceInfo,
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
      const selectedFiles = Array.from(files ?? []);
      if (selectedFiles.length === 0) return;

      setMessage(null);
      clearResult();

      const invalid = selectedFiles.find(
        (file) =>
          !file.type.startsWith("image/") && !hasSupportedExtension(file.name)
      );
      if (invalid) {
        setState("error");
        setMessage("Choose JPG, PNG, WebP, AVIF, GIF, or BMP images.");
        return;
      }

      const tooLarge = selectedFiles.find((file) => file.size > maxFileSize);
      if (tooLarge) {
        setState("error");
        setMessage("Choose images smaller than 50 MB each.");
        return;
      }

      const nextFiles = selectedFiles.slice(0, maxFileCount);

      try {
        const decoded = await Promise.all(nextFiles.map(decodeWalletPhoto));
        const nextPhotos = decoded.map((photo, index) => ({
          file: nextFiles[index]!,
          height: photo.height,
          previewUrl: URL.createObjectURL(nextFiles[index]!),
          source: photo.source,
          width: photo.width,
        }));
        setPhotos((current) => {
          current.forEach(revokePhoto);
          return nextPhotos;
        });
        setState("ready");
        if (inputRef.current) inputRef.current.value = "";
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The browser could not decode one of these images."
        );
      }
    },
    [clearResult]
  );

  const resetTool = () => {
    setPhotos((current) => {
      current.forEach(revokePhoto);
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

    if (photos.length < 1) {
      setState("error");
      setMessage(
        "Choose at least one image before making a wallet photo sheet."
      );
      return;
    }

    if (layoutPreview.cells.length < 1) {
      setState("error");
      setMessage(
        "The selected wallet size does not fit on this paper with the current margin and gutter."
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
      setMessage("Sign in to unlock one more free wallet photo sheet export.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (snapshot?.access === "needs_payment") {
      setState("locked");
      setMessage("Upgrade to keep exporting wallet photo sheets.");
      setShowPaymentRequiredModal(true);
      return;
    }

    setState("rendering");
    clearResult();

    try {
      const nextResult = await createSheetResult({
        layout: layoutPreview,
        photos,
      });
      setResult(nextResult);
      setState("done");
      await recordToolUse();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The browser could not render this wallet photo sheet."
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
              <h2 className="text-xl font-semibold">Choose wallet photos</h2>
              <p className="text-sm text-muted-foreground">
                JPG, PNG, WebP, AVIF, GIF, or BMP images up to 50 MB each.
              </p>
            </div>
          </div>

          <ToolUploadDropZone
            accept={walletPhotoSupportedImageTypes}
            ariaLabel="Select images for Wallet Photo Sheet Maker"
            className="mt-5 min-h-0 items-stretch justify-start p-4 text-left"
            inputRef={inputRef}
            multiple
            onFiles={handleFiles}
          >
            {photos.length > 0 ? (
              <div className="w-full" data-upload-no-click>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {photos.slice(0, 6).map((photo, index) => (
                    <div
                      key={`${photo.file.name}-${index}`}
                      className="overflow-hidden rounded-md border bg-muted/20"
                    >
                      <img
                        src={photo.previewUrl}
                        alt={`${photo.file.name || "Selected image"} preview`}
                        className="h-28 w-full object-cover"
                      />
                      <p className="truncate px-2 py-1 text-xs">
                        {photo.file.name || `Image ${index + 1}`}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    {photos.length} image{photos.length === 1 ? "" : "s"}{" "}
                    selected
                  </p>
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
                  Drop images here or click to choose
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The photos stay local while the wallet sheet is rendered.
                </p>
              </div>
            )}
          </ToolUploadDropZone>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ControlLabel label="Wallet photo size">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={photoPresetId}
                onChange={(event) => {
                  setPhotoPresetId(event.target.value);
                  clearResult();
                  setState(photos.length > 0 ? "ready" : "idle");
                }}
              >
                {walletPhotoSizePresets.map((preset) => (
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
                  setState(photos.length > 0 ? "ready" : "idle");
                }}
              >
                {walletPhotoPaperPresets.map((preset) => (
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
              label={`Gutter (${selectedPaperPreset.unit})`}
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
                  setFitMode(event.target.value as WalletPhotoFitMode);
                  clearResult();
                }}
              >
                <option value="cover">Cover crop</option>
                <option value="contain">Contain</option>
                <option value="stretch">Stretch</option>
              </select>
            </ControlLabel>
            <ControlLabel label="Fill mode">
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={fillMode}
                onChange={(event) => {
                  setFillMode(event.target.value as WalletPhotoFillMode);
                  clearResult();
                }}
              >
                <option value="cycle">Cycle selected images</option>
                <option value="repeat-first">Repeat first image</option>
                <option value="one-each">One of each, then last</option>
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

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <CheckboxControl
              checked={cutGuides}
              label="Cut guides"
              onChange={setCutGuides}
            />
            <CheckboxControl
              checked={border}
              label="Photo border"
              onChange={setBorder}
            />
            <CheckboxControl
              checked={labels}
              label="Slot labels"
              onChange={setLabels}
            />
          </div>

          <div className="mt-5 rounded-md border bg-muted/20 p-3 text-sm text-muted-foreground">
            {selectedPhotoPreset.notes} Print dialogs and retail labs can scale
            images, so print at actual size or upload the generated PNG as a
            normal photo print.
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
              <h2 className="text-xl font-semibold">Wallet sheet result</h2>
              <p className="text-sm text-muted-foreground">
                Exact output size, slots, layout hash, PNG, and manifest.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? (
              <StatusMessage
                icon={<UploadCloud className="h-5 w-5" />}
                title="No photos selected"
                text="Choose one or more images to calculate a wallet photo sheet."
              />
            ) : null}
            {state === "ready" ? (
              <LayoutPreview layout={layoutPreview} photos={photos} />
            ) : null}
            {state === "rendering" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Rendering sheet"
                text="Drawing the wallet photo sheet locally and validating the PNG Blob."
              />
            ) : null}
            {state === "done" && result ? (
              <ResultView copied={copied} result={result} onCopyAll={copyAll} />
            ) : null}
            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not make this sheet"
                text={message ?? "Check the images and print settings."}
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
            <p className="font-medium">Browser-local wallet sheet layout</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The selected photos are decoded, arranged, rendered, previewed,
              and downloaded in this browser. Failed exports do not consume a
              free use.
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
  photos,
}: {
  layout: WalletPhotoSheetLayout;
  photos: LoadedWalletPhoto[];
}) {
  const ratio = `${layout.outputWidthPx} / ${layout.outputHeightPx}`;

  return (
    <div>
      <div className="rounded-md border border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
          <div>
            <p className="font-semibold">
              {layout.cells.length} wallet slots fit on this sheet
            </p>
            <p className="mt-1 text-sm">
              {layout.outputWidthPx} x {layout.outputHeightPx}px at {layout.dpi}{" "}
              DPI.
            </p>
          </div>
        </div>
      </div>

      <SheetPreview layout={layout} photos={photos} />

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <Metric label="Rows" value={String(layout.rows)} />
        <Metric label="Columns" value={String(layout.columns)} />
        <Metric
          label="Wallet pixels"
          value={`${layout.cells[0]?.destination.width ?? 0} x ${
            layout.cells[0]?.destination.height ?? 0
          }px`}
        />
        <Metric label="Layout hash" value={layout.layoutHash} />
      </div>

      {layout.warnings.length > 0 ? (
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          {layout.warnings[0]}
        </div>
      ) : null}
    </div>
  );
}

function SheetPreview({
  layout,
  photos,
}: {
  layout: WalletPhotoSheetLayout;
  photos: LoadedWalletPhoto[];
}) {
  const ratio = `${layout.outputWidthPx} / ${layout.outputHeightPx}`;

  return (
    <div className="mt-4 overflow-hidden rounded-md border bg-muted/20 p-3">
      <div
        className="relative mx-auto max-h-[460px] w-full max-w-xl border bg-white shadow-sm"
        style={{
          aspectRatio: ratio,
          backgroundColor: layout.options.backgroundColor,
        }}
        data-upload-no-click
      >
        {layout.cells.map((cell) => {
          const photo = photos[cell.sourceIndex];
          return (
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
              {photo ? (
                <img
                  src={photo.previewUrl}
                  alt=""
                  className="h-full w-full object-cover opacity-85"
                />
              ) : null}
              {layout.options.labels ? (
                <span className="absolute bottom-1 left-1 rounded bg-background/85 px-1 text-[10px] text-foreground">
                  {cell.index + 1}
                </span>
              ) : null}
            </div>
          );
        })}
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
              <p className="font-semibold">Wallet photo sheet ready</p>
              <p className="mt-1 text-sm">
                {result.layout.cells.length} slots,{" "}
                {result.layout.outputWidthPx} x {result.layout.outputHeightPx}
                px, {formatWalletPhotoBytes(result.outputSize)}.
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
          alt="Rendered wallet photo sheet preview"
          className="mx-auto max-h-[460px] rounded border bg-white object-contain"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <Button asChild>
          <a href={result.downloadUrl} download={result.fileName}>
            <Download className="h-4 w-4" />
            Download PNG
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={result.manifestUrl} download={result.manifestFileName}>
            <Download className="h-4 w-4" />
            Download manifest
          </a>
        </Button>
      </div>

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <Metric label="File name" value={result.fileName} />
        <Metric label="MIME type" value="image/png" />
        <Metric label="Slots" value={String(result.layout.cells.length)} />
        <Metric label="DPI" value={String(result.layout.dpi)} />
        <Metric label="Rows" value={String(result.layout.rows)} />
        <Metric label="Columns" value={String(result.layout.columns)} />
      </div>

      <details className="mt-4 rounded-md border bg-muted/20 p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Layout manifest
        </summary>
        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs">
          {result.manifest}
        </pre>
      </details>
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
  photos,
}: {
  layout: WalletPhotoSheetLayout;
  photos: LoadedWalletPhoto[];
}): Promise<SheetResult> {
  const canvas = renderSheetCanvas(layout, photos);
  const blob = await canvasToBlob(canvas, "image/png");
  const fileName = buildWalletPhotoSheetFileName(
    photos[0]?.file.name ?? "wallet-photo",
    layout.options.paper.id,
    layout.options.photo.id,
    layout.dpi
  );
  const summary: WalletPhotoSheetSummary = {
    blobGenerated: blob.size > 0,
    fileName,
    layout,
    outputMimeType: "image/png",
    outputSize: blob.size,
    sources: photos.map((photo) => ({
      fileName: photo.file.name || "selected image",
      height: photo.height,
      width: photo.width,
    })),
  };
  const manifest = JSON.stringify(buildWalletPhotoManifest(summary), null, 2);
  const manifestBlob = new Blob([manifest], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(blob);
  const manifestUrl = URL.createObjectURL(manifestBlob);

  return {
    blob,
    copyText: buildWalletPhotoSheetCopyText(summary),
    downloadUrl,
    fileName,
    layout,
    manifest,
    manifestFileName: fileName.replace(/\.png$/, "-manifest.json"),
    manifestUrl,
    outputSize: blob.size,
    previewUrl: downloadUrl,
  };
}

function renderSheetCanvas(
  layout: WalletPhotoSheetLayout,
  photos: LoadedWalletPhoto[]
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
    const photo = photos[cell.sourceIndex] ?? photos[0];
    if (!photo) continue;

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
        photo.source,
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

    context.restore();

    if (layout.options.border) drawPhotoBorder(context, cell.destination);
    if (layout.options.cutGuides) drawCutGuides(context, cell.destination);
    if (layout.options.labels)
      drawLabel(context, cell.index + 1, cell.destination);
  }

  return canvas;
}

function drawPhotoBorder(
  context: CanvasRenderingContext2D,
  destination: { height: number; width: number; x: number; y: number }
) {
  context.save();
  context.strokeStyle = "#ffffff";
  context.lineWidth = Math.max(
    4,
    Math.round(Math.min(destination.width, destination.height) * 0.015)
  );
  context.strokeRect(
    destination.x,
    destination.y,
    destination.width,
    destination.height
  );
  context.restore();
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
    58,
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

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: "image/png") {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("The browser did not create an output Blob."));
        return;
      }
      resolve(blob);
    }, mimeType);
  });
}

function decodeWalletPhoto(file: File) {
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
      reject(new Error("One image could not be decoded in the browser."));
    };
    image.src = url;
  });
}

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(fileName);
}

function revokePhoto(photo: LoadedWalletPhoto | null) {
  if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
}

function revokeResult(result: SheetResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.downloadUrl);
  URL.revokeObjectURL(result.manifestUrl);
}
