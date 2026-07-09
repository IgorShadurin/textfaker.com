"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createFaviconBrowserconfigSnippet,
  createFaviconHtmlSnippet,
  createFaviconManifestSnippet,
  createFaviconPackCopyText,
  createIcoFileBytes,
  createZipFileBytes,
  detectFaviconAppIconFileSupport,
  faviconAppIconSupportedFileTypes,
  faviconIcoSpec,
  faviconPngAssetSpecs,
  formatFaviconBytes,
  getFaviconAppIconAcceptValue,
  normalizeFaviconSvgSourceForDecode,
  normalizeFaviconAssetPath,
  sanitizeFaviconBaseName,
  type FaviconGeneratedAssetSummary,
  type FaviconPackSnippetOptions,
} from "@/lib/favicon-app-icon-pack-generator";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Download,
  FileImage,
  FileJson,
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

type ToolState = "idle" | "generating" | "ready" | "error" | "locked";
type CopyTarget = "all" | "html" | "manifest" | "browserconfig" | null;

type GeneratedAsset = FaviconGeneratedAssetSummary & {
  blob: Blob;
  url: string;
};

type GeneratedPack = {
  sourceFileName: string;
  sourceWidth: number;
  sourceHeight: number;
  assets: GeneratedAsset[];
  htmlSnippet: string;
  manifestSnippet: string;
  browserconfigSnippet: string;
  warnings: string[];
  zipBlob: Blob;
  zipUrl: string;
};

const acceptValue = getFaviconAppIconAcceptValue();
const maxFileSize = 20 * 1024 * 1024;
const toolSlug = "favicon-app-icon-pack-generator";

const defaultSnippetOptions: FaviconPackSnippetOptions = {
  appName: "My Web App",
  themeColor: "#0f766e",
  backgroundColor: "#ffffff",
  assetPath: "/",
  includeMaskableIcon: true,
};

export function FaviconAppIconPackGeneratorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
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
  const [pack, setPack] = useState<GeneratedPack | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);
  const [snippetOptions, setSnippetOptions] =
    useState<FaviconPackSnippetOptions>(defaultSnippetOptions);

  useEffect(() => {
    return () => {
      pack?.assets.forEach((asset) => URL.revokeObjectURL(asset.url));
      if (pack?.zipUrl) URL.revokeObjectURL(pack.zipUrl);
    };
  }, [pack]);

  const resetTool = useCallback(() => {
    setState("idle");
    setPack(null);
    setMessage(null);
    setCopiedTarget(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const generatePack = useCallback(
    async (file: File) => {
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);
      setPack(null);

      if (!detectFaviconAppIconFileSupport(file)) {
        setState("error");
        setMessage("Choose a PNG, JPEG, WebP, or browser-decodable SVG file.");
        return;
      }

      if (file.size === 0) {
        setState("error");
        setMessage("Choose an image file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose a source image smaller than 20 MB.");
        return;
      }

      setState("generating");

      try {
        const image = await decodeImageFile(file);

        if (image.naturalWidth < 48 || image.naturalHeight < 48) {
          setState("error");
          setMessage(
            "Use a source image at least 48 x 48 px. Larger square sources such as 512 x 512 px produce sharper app icons."
          );
          URL.revokeObjectURL(image.src);
          return;
        }

        const generatedPack = await buildPackFromImage(
          image,
          file,
          snippetOptions
        );
        URL.revokeObjectURL(image.src);

        if (generatedPack.assets.length === 0) {
          setState("error");
          setMessage("No icon assets could be generated from this image.");
          return;
        }

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          cleanupPack(generatedPack);
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          cleanupPack(generatedPack);
          setState("locked");
          setMessage("Icon pack generated. Sign in to download the files.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          cleanupPack(generatedPack);
          setState("locked");
          setMessage("Icon pack generated. Upgrade to keep generating.");
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          cleanupPack(generatedPack);
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setPack(generatedPack);
        setState("ready");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This image could not be decoded and resized in the browser."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
      snippetOptions,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void generatePack(file);
  };

  const copyAllText = useMemo(
    () =>
      pack
        ? createFaviconPackCopyText({
            assets: pack.assets,
            htmlSnippet: pack.htmlSnippet,
            manifestSnippet: pack.manifestSnippet,
            browserconfigSnippet: pack.browserconfigSnippet,
            warnings: pack.warnings,
          })
        : "",
    [pack]
  );

  const copyValue = async (text: string, target: CopyTarget) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
      setMessage("Copy failed. Select the visible text manually.");
    }
  };

  const downloadZip = () => {
    if (!pack) return;
    downloadBlob(pack.zipUrl, "favicon-app-icon-pack.zip");
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            accept={acceptValue}
            ariaLabel="Choose or drop a source image to generate a favicon app icon pack"
            className="min-h-[340px]"
            disabled={state === "generating"}
            inputRef={inputRef}
            onFiles={handleFiles}
          >
            <div className="mb-5 rounded-full border bg-background p-5 text-muted-foreground">
              {state === "generating" ? (
                <Loader2 className="h-10 w-10 animate-spin" />
              ) : pack ? (
                <Archive className="h-10 w-10" />
              ) : (
                <UploadCloud className="h-10 w-10" />
              )}
            </div>
            <h2 className="text-2xl font-semibold text-foreground">
              Choose one source image
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Drop a PNG, JPEG, WebP, or practical SVG. A square 512 x 512 px
              source with transparent margins creates the complete web manifest
              icon pack and the cleanest small favicons.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                disabled={state === "generating"}
                onClick={() => inputRef.current?.click()}
              >
                <FileImage className="mr-2 h-4 w-4" />
                Select image
              </Button>
              {state !== "idle" ? (
                <Button type="button" variant="outline" onClick={resetTool}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              ) : null}
            </div>
            <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
              The image is decoded and resized locally with Canvas. Invalid
              files, decode failures, too-small images, and unsupported SVGs do
              not consume a successful use.
            </p>
          </ToolUploadDropZone>

          <div className="rounded-lg border bg-muted/20 p-4">
            <div className="flex items-center gap-2">
              <FileJson className="h-5 w-5" />
              <h2 className="text-xl font-semibold">Snippet settings</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <LabelledInput
                label="App name"
                name="favicon-pack-app-name"
                value={snippetOptions.appName}
                onChange={(value) =>
                  setSnippetOptions((current) => ({
                    ...current,
                    appName: value,
                  }))
                }
              />
              <LabelledInput
                label="Asset path"
                name="favicon-pack-asset-path"
                value={snippetOptions.assetPath}
                onChange={(value) =>
                  setSnippetOptions((current) => ({
                    ...current,
                    assetPath: value,
                  }))
                }
              />
              <ColorInput
                label="Theme color"
                name="favicon-pack-theme-color"
                value={snippetOptions.themeColor}
                onChange={(value) =>
                  setSnippetOptions((current) => ({
                    ...current,
                    themeColor: value,
                  }))
                }
              />
              <ColorInput
                label="Background"
                name="favicon-pack-background-color"
                value={snippetOptions.backgroundColor}
                onChange={(value) =>
                  setSnippetOptions((current) => ({
                    ...current,
                    backgroundColor: value,
                  }))
                }
              />
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <input
                id="favicon-pack-include-maskable-icon"
                name="favicon-pack-include-maskable-icon"
                type="checkbox"
                checked={snippetOptions.includeMaskableIcon}
                onChange={(event) =>
                  setSnippetOptions((current) => ({
                    ...current,
                    includeMaskableIcon: event.target.checked,
                  }))
                }
              />
              Include maskable icon metadata in the web app manifest.
            </label>
          </div>
        </div>

        <div className="rounded-lg border bg-background p-4">
          {state === "idle" ? (
            <EmptyState />
          ) : state === "generating" ? (
            <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
              Generating favicon.ico, PNG app icons, snippets, and a ZIP file
              locally in the browser.
            </StatusNote>
          ) : pack ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              copyAllText={copyAllText}
              onCopyAll={() => copyValue(copyAllText, "all")}
              onCopyBrowserconfig={() =>
                copyValue(pack.browserconfigSnippet, "browserconfig")
              }
              onCopyHtml={() => copyValue(pack.htmlSnippet, "html")}
              onCopyManifest={() => copyValue(pack.manifestSnippet, "manifest")}
              onDownloadZip={downloadZip}
              pack={pack}
            />
          ) : null}

          {paymentNotice ? (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              {paymentNotice.text}
            </StatusNote>
          ) : null}
          {message ? (
            <StatusNote
              tone={state === "error" || state === "locked" ? "error" : "info"}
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
      </div>

      <div className="mt-5 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Generated pack contents</h2>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          The pack includes favicon.ico, PNG favicon sizes, Apple Touch icon,
          web manifest PWA icon sizes from 72 px through 512 px, a maskable 512
          px icon, Microsoft tile image, manifest.webmanifest,
          browserconfig.xml, and favicon HTML tags.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {faviconAppIconSupportedFileTypes.map((fileType) => (
            <span
              key={fileType.extension}
              className="rounded-md border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              {fileType.extension.toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        loginOpen={showLoginRequiredModal}
      />
    </div>
  );
}

function ResultPanel({
  copiedTarget,
  onCopyAll,
  onCopyBrowserconfig,
  onCopyHtml,
  onCopyManifest,
  onDownloadZip,
  pack,
}: {
  copiedTarget: CopyTarget;
  copyAllText: string;
  onCopyAll: () => void;
  onCopyBrowserconfig: () => void;
  onCopyHtml: () => void;
  onCopyManifest: () => void;
  onDownloadZip: () => void;
  pack: GeneratedPack;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">Icon pack ready</p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {pack.assets.length} assets were generated from {pack.sourceWidth}{" "}
              x {pack.sourceHeight}px. Copy all visible result text or download
              the ZIP.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all Favicon App Icon Pack Generator result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onDownloadZip}>
          <Download className="mr-2 h-4 w-4" />
          Download ZIP
        </Button>
        <Button type="button" variant="outline" onClick={onCopyHtml}>
          <Copy className="mr-2 h-4 w-4" />
          {copiedTarget === "html" ? "HTML copied" : "Copy HTML"}
        </Button>
        <Button type="button" variant="outline" onClick={onCopyManifest}>
          <Copy className="mr-2 h-4 w-4" />
          {copiedTarget === "manifest" ? "Manifest copied" : "Copy manifest"}
        </Button>
        <Button type="button" variant="outline" onClick={onCopyBrowserconfig}>
          <Copy className="mr-2 h-4 w-4" />
          {copiedTarget === "browserconfig"
            ? "Browserconfig copied"
            : "Copy browserconfig"}
        </Button>
      </div>

      {copiedTarget === "all" ? (
        <p className="text-sm text-muted-foreground">All result text copied.</p>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        {pack.assets.map((asset) => (
          <a
            key={asset.fileName}
            href={asset.url}
            download={asset.fileName}
            className="rounded-lg border p-3 text-left transition hover:border-primary"
          >
            <span className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
              {asset.fileName}
              <Download className="h-3.5 w-3.5" />
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {asset.format}, {asset.width} x {asset.height},{" "}
              {formatFaviconBytes(asset.size)}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {asset.purpose}
            </span>
          </a>
        ))}
      </div>

      {pack.warnings.length ? (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Warnings</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {pack.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <SnippetBlock title="HTML favicon tags" text={pack.htmlSnippet} />
      <SnippetBlock title="manifest.webmanifest" text={pack.manifestSnippet} />
    </div>
  );
}

function SnippetBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-md bg-background p-3 text-xs text-muted-foreground">
        {text}
      </pre>
    </div>
  );
}

function LabelledInput({
  label,
  name,
  onChange,
  value,
}: {
  label: string;
  name: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <input
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border bg-background px-3 py-2"
      />
    </label>
  );
}

function ColorInput({
  label,
  name,
  onChange,
  value,
}: {
  label: string;
  name: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <span className="flex items-center gap-2">
        <input
          id={`${name}-picker`}
          name={`${name}-picker`}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-12 rounded border"
        />
        <input
          id={name}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 font-mono"
          maxLength={7}
        />
      </span>
    </label>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        <ImageIcon className="h-7 w-7" />
      </div>
      <h2 className="text-xl font-semibold">No icon pack yet</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Select a source image to generate deployable favicon files, Apple Touch
        icon, correctly sized web manifest icons, manifest JSON, and HTML link
        tags.
      </p>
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
          ? "mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
          : "mt-3 flex items-start gap-2 rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground"
      }
    >
      <span className="mt-0.5">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function buildPackFromImage(
  image: HTMLImageElement,
  file: File,
  options: FaviconPackSnippetOptions
): Promise<GeneratedPack> {
  const normalizedOptions = {
    ...options,
    assetPath: normalizeFaviconAssetPath(options.assetPath),
  };
  const pngAssets: GeneratedAsset[] = [];
  const icoEntries: { width: number; height: number; pngBytes: Uint8Array }[] =
    [];

  for (const spec of faviconPngAssetSpecs) {
    const blob = await renderIconPng(
      image,
      spec.width,
      spec.manifestPurpose === "maskable"
        ? normalizedOptions.backgroundColor
        : null,
      spec.manifestPurpose === "maskable" ? 0.18 : 0
    );
    pngAssets.push(createAsset(spec, blob));

    if (spec.width === 16 || spec.width === 32 || spec.width === 48) {
      icoEntries.push({
        width: spec.width,
        height: spec.height,
        pngBytes: new Uint8Array(await blob.arrayBuffer()),
      });
    }
  }

  const icoBytes = createIcoFileBytes(icoEntries);
  const icoBlob = new Blob([icoBytes], { type: "image/x-icon" });
  const htmlSnippet = createFaviconHtmlSnippet(normalizedOptions);
  const manifestSnippet = createFaviconManifestSnippet(normalizedOptions);
  const browserconfigSnippet =
    createFaviconBrowserconfigSnippet(normalizedOptions);
  const textAssets = [
    {
      fileName: "manifest.webmanifest",
      blob: new Blob([manifestSnippet], {
        type: "application/manifest+json;charset=utf-8",
      }),
      width: 0,
      height: 0,
      format: "JSON" as const,
      purpose: "Web app manifest with PWA icon metadata",
    },
    {
      fileName: "favicon-html-tags.txt",
      blob: new Blob([htmlSnippet], { type: "text/plain;charset=utf-8" }),
      width: 0,
      height: 0,
      format: "TXT" as const,
      purpose: "Copy-ready HTML favicon link and meta tags",
    },
    {
      fileName: "browserconfig.xml",
      blob: new Blob([browserconfigSnippet], {
        type: "application/xml;charset=utf-8",
      }),
      width: 0,
      height: 0,
      format: "TXT" as const,
      purpose: "Legacy browser tile configuration",
    },
  ].map((asset) => createAsset(asset, asset.blob));
  const icoAsset = createAsset(faviconIcoSpec, icoBlob);
  const assets = [icoAsset, ...pngAssets, ...textAssets];
  const zipBytes = createZipFileBytes(
    await Promise.all(
      assets.map(async (asset) => ({
        fileName: asset.fileName,
        bytes: new Uint8Array(await asset.blob.arrayBuffer()),
      }))
    )
  );
  const zipBlob = new Blob([zipBytes], { type: "application/zip" });
  const zipUrl = URL.createObjectURL(zipBlob);

  return {
    sourceFileName: sanitizeFaviconBaseName(file.name),
    sourceWidth: image.naturalWidth,
    sourceHeight: image.naturalHeight,
    assets,
    htmlSnippet,
    manifestSnippet,
    browserconfigSnippet,
    warnings: createWarnings(image),
    zipBlob,
    zipUrl,
  };
}

async function renderIconPng(
  image: HTMLImageElement,
  size: number,
  backgroundColor: string | null,
  paddingRatio: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not available in this browser.");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  if (backgroundColor) {
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, size, size);
  }

  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
  const sourceX = (image.naturalWidth - sourceSize) / 2;
  const sourceY = (image.naturalHeight - sourceSize) / 2;
  const padding = Math.round(size * paddingRatio);
  const targetSize = size - padding * 2;

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    padding,
    padding,
    targetSize,
    targetSize
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to render a PNG icon."));
      },
      "image/png",
      1
    );
  });
}

function createAsset(
  spec: {
    fileName: string;
    width: number;
    height: number;
    format: GeneratedAsset["format"];
    purpose: string;
  },
  blob: Blob
): GeneratedAsset {
  return {
    ...spec,
    size: blob.size,
    blob,
    url: URL.createObjectURL(blob),
  };
}

function createWarnings(image: HTMLImageElement) {
  const warnings = [
    "Keep important artwork inside the center safe zone because iOS, Android, and browser surfaces can round or mask app icons.",
    "Retina and PWA installs look best from a clean 512 x 512 px or larger source.",
  ];

  if (image.naturalWidth !== image.naturalHeight) {
    warnings.unshift(
      "The source is not square, so the generator center-cropped it before resizing."
    );
  }

  if (image.naturalWidth < 512 || image.naturalHeight < 512) {
    warnings.unshift(
      "The source is smaller than 512 px on at least one side, so the largest app icons may look soft."
    );
  }

  return warnings;
}

function downloadBlob(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
}

function cleanupPack(pack: GeneratedPack) {
  pack.assets.forEach((asset) => URL.revokeObjectURL(asset.url));
  URL.revokeObjectURL(pack.zipUrl);
}

function isSvgFile(file: File) {
  return (
    file.type.toLowerCase() === "image/svg+xml" ||
    file.name.toLowerCase().endsWith(".svg")
  );
}

function decodeImageFile(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    void createImageObjectUrl(file)
      .then((url) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(
            new Error(
              "This source image could not be decoded. Try a PNG, JPEG, WebP, or simpler SVG."
            )
          );
        };
        image.src = url;
      })
      .catch(reject);
  });
}

async function createImageObjectUrl(file: File) {
  if (!isSvgFile(file)) return URL.createObjectURL(file);

  const svgText = normalizeFaviconSvgSourceForDecode(await file.text());
  return URL.createObjectURL(
    new Blob([svgText], { type: "image/svg+xml;charset=utf-8" })
  );
}
