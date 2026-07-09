"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getBrowserUtilityToolConfig,
  type BrowserUtilityToolConfig,
  type ImageGeometryOperation,
} from "@/lib/browser-utility-definitions";
import {
  runDataTool,
  runFileTool,
  runGeneralUtilityTool,
  runPdfTool,
  type UtilityDownload,
  type UtilityResult,
} from "@/lib/browser-utility-core";
import { cn } from "@/lib/utils";
import { zipSync } from "fflate";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  File,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type SelectedFile = {
  bytes: Uint8Array;
  file: File;
};

type DownloadWithUrl = UtilityDownload & {
  url: string;
};

type BrowserUtilityToolProps = {
  toolSlug: string;
};

type NumericField = {
  defaultValue: number | string;
  key: string;
  label: string;
  max?: number;
  min?: number;
  type?: "color" | "number";
};

const maxFileBytes = 100 * 1024 * 1024;

export function BrowserUtilityTool({ toolSlug }: BrowserUtilityToolProps) {
  const config = getBrowserUtilityToolConfig(toolSlug);

  if (!config) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        Browser utility configuration was not found.
      </div>
    );
  }

  return <ConfiguredBrowserUtilityTool config={config} />;
}

function ConfiguredBrowserUtilityTool({
  config,
}: {
  config: BrowserUtilityToolConfig;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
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
  } = useToolAccess(config.slug);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [auxiliaryText, setAuxiliaryText] = useState(
    config.defaultAuxiliaryText ?? ""
  );
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [numeric, setNumeric] = useState<Record<string, number | string>>(() =>
    defaultNumericFor(config)
  );
  const [result, setResult] = useState<UtilityResult | null>(null);
  const [downloads, setDownloads] = useState<DownloadWithUrl[]>([]);
  const [copied, setCopied] = useState(false);

  const isBusy =
    state === "loading" || isCreatingCheckoutSession || isProcessingPayment;
  const needsText = config.inputMode === "text";
  const needsFile =
    config.inputMode === "file" ||
    config.inputMode === "multi-file" ||
    config.inputMode === "image";

  useEffect(() => {
    return () => {
      for (const item of downloads) URL.revokeObjectURL(item.url);
    };
  }, [downloads]);

  const resetTool = useCallback(() => {
    setState("idle");
    setMessage(null);
    setText("");
    setAuxiliaryText(config.defaultAuxiliaryText ?? "");
    setFiles([]);
    setNumeric(defaultNumericFor(config));
    setResult(null);
    setCopied(false);
    setPaymentNotice(null);
    setDownloads((current) => {
      for (const item of current) URL.revokeObjectURL(item.url);
      return [];
    });
    if (inputRef.current) inputRef.current.value = "";
  }, [config, setPaymentNotice]);

  const handleFiles = async (fileList: FileList | null) => {
    const nextFiles = Array.from(fileList ?? []);
    if (nextFiles.length === 0) return;

    setResult(null);
    setCopied(false);
    setPaymentNotice(null);
    setDownloads((current) => {
      for (const item of current) URL.revokeObjectURL(item.url);
      return [];
    });

    if (!config.multiple && nextFiles.length > 1) {
      setState("error");
      setMessage("Choose one file for this tool.");
      return;
    }

    const unsupported = nextFiles.find(
      (file) => !fileMatchesAccept(file, config.accept)
    );
    if (unsupported) {
      setState("error");
      setMessage(
        `${unsupported.name} is not supported here. Choose ${describeAccept(
          config.accept
        )}.`
      );
      return;
    }

    const tooLarge = nextFiles.find((file) => file.size > maxFileBytes);
    if (tooLarge) {
      setState("error");
      setMessage(
        `${tooLarge.name} is too large. Files up to 100 MB are accepted for this browser tool.`
      );
      return;
    }

    try {
      const loaded = await Promise.all(
        nextFiles.map(async (file) => ({
          bytes: new Uint8Array(await file.arrayBuffer()),
          file,
        }))
      );
      setFiles(loaded);
      setState("idle");
      setMessage(
        `${loaded.length} file${loaded.length === 1 ? "" : "s"} loaded.`
      );
    } catch {
      setState("error");
      setMessage("Could not read the selected file in the browser.");
    }
  };

  const runTool = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentNotice(null);
    setResult(null);
    setCopied(false);
    setDownloads((current) => {
      for (const item of current) URL.revokeObjectURL(item.url);
      return [];
    });

    if (needsText && !text.trim()) {
      setState("error");
      setMessage("Paste input text first.");
      return;
    }
    if (needsFile && files.length === 0) {
      setState("error");
      setMessage("Choose a local file first.");
      return;
    }

    setState("loading");
    setMessage(null);

    try {
      const nextResult = await computeResult(config, {
        auxiliaryText,
        files,
        numeric,
        text,
      });

      const accessSnapshot = await fetchToolAccessStatus();
      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }
      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage("Result is ready. Sign in to view it.");
        setShowLoginRequiredModal(true);
        return;
      }
      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage("Result is ready. Upgrade to keep using tools.");
        setShowPaymentRequiredModal(true);
        return;
      }
      const recordedUse = await recordToolUse();
      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setResult(nextResult);
      setDownloads(createDownloadUrls(nextResult.downloads ?? []));
      setState("ready");
      setMessage("Result ready.");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The tool could not process that input."
      );
    }
  };

  const copyAll = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.copyText);
      setCopied(true);
      setMessage("Copied result.");
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <>
      <form className="space-y-5" onSubmit={runTool}>
        {needsText ? (
          <div className="space-y-2">
            <label
              htmlFor={`${config.slug}-text`}
              className="text-sm font-medium"
            >
              Input
            </label>
            <textarea
              id={`${config.slug}-text`}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setResult(null);
                setCopied(false);
              }}
              placeholder={config.placeholder}
              spellCheck={false}
              className="min-h-64 w-full resize-y rounded-lg border bg-background p-3 text-sm leading-6 outline-none transition focus:border-foreground/50 focus:ring-2 focus:ring-ring"
            />
          </div>
        ) : null}

        {config.auxiliaryLabel ? (
          <div className="space-y-2">
            <label
              htmlFor={`${config.slug}-aux`}
              className="text-sm font-medium"
            >
              {config.auxiliaryLabel}
            </label>
            <textarea
              id={`${config.slug}-aux`}
              value={auxiliaryText}
              onChange={(event) => setAuxiliaryText(event.target.value)}
              placeholder={config.auxiliaryPlaceholder}
              className="min-h-24 w-full resize-y rounded-lg border bg-background p-3 text-sm leading-6 outline-none transition focus:border-foreground/50 focus:ring-2 focus:ring-ring"
              spellCheck={false}
            />
          </div>
        ) : null}

        {config.kind === "image-geometry" ? (
          <ImageGeometryControls
            config={config}
            numeric={numeric}
            onChange={(key, value) =>
              setNumeric((current) => ({ ...current, [key]: value }))
            }
          />
        ) : null}

        {needsFile ? (
          <ToolUploadDropZone
            accept={config.accept}
            ariaLabel={`Choose or drop files for ${config.name}`}
            className="min-h-60 w-full"
            disabled={isBusy}
            inputRef={inputRef}
            multiple={config.multiple}
            onFiles={handleFiles}
          >
            <div className="flex max-w-xl flex-col items-center gap-3">
              <div className="rounded-full bg-background p-4 shadow-sm">
                {config.inputMode === "image" ? (
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                ) : (
                  <UploadCloud className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <div>
                <p className="text-lg font-semibold">
                  {config.selectHeading ?? "Choose a file"}
                </p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {config.fileText}
                </p>
              </div>
              {files.length > 0 ? (
                <div className="flex max-w-full flex-wrap justify-center gap-2">
                  {files.slice(0, 5).map(({ file }) => (
                    <span
                      key={`${file.name}-${file.size}`}
                      className="inline-flex max-w-full items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-sm"
                    >
                      <File className="h-4 w-4" />
                      <span className="truncate">{file.name}</span>
                    </span>
                  ))}
                  {files.length > 5 ? (
                    <span className="rounded-md border bg-background px-2.5 py-1 text-sm">
                      +{files.length - 5} more
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </ToolUploadDropZone>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isBusy}>
            {state === "loading" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Run tool
          </Button>
          <Button type="button" variant="outline" onClick={resetTool}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>

        <StatusMessage message={message} state={state} />
        {paymentNotice ? (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
            {paymentNotice.text}
          </div>
        ) : null}
      </form>

      {result && state === "ready" ? (
        <ResultPanel
          copied={copied}
          downloads={downloads}
          onCopy={copyAll}
          result={result}
        />
      ) : null}

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        loginOpen={showLoginRequiredModal}
        paymentOpen={showPaymentRequiredModal}
      />
    </>
  );
}

function ImageGeometryControls({
  config,
  numeric,
  onChange,
}: {
  config: BrowserUtilityToolConfig;
  numeric: Record<string, number | string>;
  onChange: (key: string, value: number | string) => void;
}) {
  const fields = fieldsForImageOperation(config.imageGeometryOperation);
  if (fields.length === 0) return null;

  return (
    <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-4">
      {fields.map((field) => (
        <label key={field.key} className="space-y-1.5 text-sm font-medium">
          <span>{field.label}</span>
          <input
            type={field.type ?? "number"}
            min={field.min}
            max={field.max}
            value={numeric[field.key] ?? field.defaultValue}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              onChange(
                field.key,
                field.type === "color"
                  ? event.target.value
                  : Number(event.target.value)
              )
            }
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      ))}
    </div>
  );
}

async function computeResult(
  config: BrowserUtilityToolConfig,
  input: {
    auxiliaryText: string;
    files: SelectedFile[];
    numeric: Record<string, number | string>;
    text: string;
  }
) {
  if (config.kind === "data") {
    return runDataTool(config.operation as never, {
      auxiliaryText: input.auxiliaryText,
      text: input.text,
    });
  }
  if (config.kind === "file") {
    const selected = input.files[0];
    if (!selected) throw new Error("Choose a file first.");
    return runFileTool(config.operation as never, {
      expectedChecksum: input.auxiliaryText,
      file: {
        bytes: selected.bytes,
        name: selected.file.name,
        type: selected.file.type,
      },
    });
  }
  if (config.kind === "pdf") {
    const selected = input.files[0];
    if (
      config.operation === "text-extract" &&
      selected &&
      typeof window !== "undefined"
    ) {
      return extractPdfTextWithPdfJs(selected.file, selected.bytes);
    }
    if (
      config.operation === "pdf-to-images" &&
      selected &&
      typeof window !== "undefined"
    ) {
      return renderPdfToImagesWithPdfJs(selected.file, selected.bytes);
    }
    return runPdfTool(config.operation as never, {
      angle: Number(input.numeric.angle ?? 90),
      files: input.files.map(({ bytes, file }) => ({
        bytes,
        name: file.name,
        type: file.type,
      })),
      pageSpec: input.auxiliaryText,
    });
  }
  if (config.kind === "general") {
    return runGeneralUtilityTool(config.slug, {
      auxiliaryText: input.auxiliaryText,
      files: input.files.map(({ bytes, file }) => ({
        bytes,
        name: file.name,
        type: file.type,
      })),
      text: input.text,
    });
  }
  if (config.kind === "image-geometry") {
    const selected = input.files[0];
    if (!selected) throw new Error("Choose an image first.");
    return processImageGeometry(
      config.imageGeometryOperation,
      selected.file,
      input.numeric
    );
  }
  throw new Error("This utility type is not handled by the generic tool.");
}

async function loadPdfJs() {
  const pdfjs = (await import(
    "pdfjs-dist/legacy/build/pdf.mjs"
  )) as typeof import("pdfjs-dist/legacy/build/pdf.mjs") & {
    GlobalWorkerOptions: {
      workerSrc?: string;
    };
  };
  pdfjs.GlobalWorkerOptions.workerSrc =
    pdfjs.GlobalWorkerOptions.workerSrc ||
    new URL(
      "pdfjs-dist/legacy/build/pdf.worker.mjs",
      import.meta.url
    ).toString();
  return pdfjs;
}

async function extractPdfTextWithPdfJs(
  file: File,
  bytes: Uint8Array
): Promise<UtilityResult> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: copyBytesForPdfJs(bytes),
    disableWorker: true,
  } as unknown as Parameters<typeof pdfjs.getDocument>[0]);
  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ");
    pageTexts.push(`Page ${pageNumber}\n${text}`.trim());
  }

  const extractedText = pageTexts.join("\n\n");
  return {
    copyText: [
      `Source file: ${file.name}`,
      `Pages: ${pdf.numPages}`,
      `Extracted characters: ${extractedText.length}`,
      "",
      extractedText || "No selectable text was found.",
    ].join("\n"),
    isLarge: extractedText.length > 800,
    sections: [
      {
        rows: {
          "Extracted characters": extractedText.length,
          Pages: pdf.numPages,
          "Source file": file.name,
        },
        title: "Text extraction",
      },
    ],
    summaryLabel: "PDF text extracted",
    summaryValue: `${extractedText.length} chars`,
    textBlocks: [
      {
        text: extractedText || "No selectable text was found.",
        title: "Extracted text",
      },
    ],
  };
}

async function renderPdfToImagesWithPdfJs(
  file: File,
  bytes: Uint8Array
): Promise<UtilityResult> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: copyBytesForPdfJs(bytes),
    disableWorker: true,
  } as unknown as Parameters<typeof pdfjs.getDocument>[0]);
  const pdf = await loadingTask.promise;
  const entries: Record<string, Uint8Array> = {};

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available in this browser.");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const blob = await canvasToBlob(canvas, "image/png");
    entries[`page-${pageNumber}.png`] = new Uint8Array(
      await blob.arrayBuffer()
    );
  }

  const zip = zipSync(entries);
  const fileName = `${file.name.replace(/\.[^.]+$/, "") || "pdf"}-pages.zip`;
  return {
    copyText: [
      `Source file: ${file.name}`,
      `Rendered pages: ${pdf.numPages}`,
      `Output filename: ${fileName}`,
      `Output size: ${formatBytes(zip.length)}`,
    ].join("\n"),
    downloads: [
      {
        bytes: zip,
        fileName,
        mimeType: "application/zip",
      },
    ],
    sections: [
      {
        rows: {
          "Output filename": fileName,
          "Output size": formatBytes(zip.length),
          Pages: pdf.numPages,
          "Source file": file.name,
        },
        title: "PDF pages rendered",
      },
    ],
    summaryLabel: "Images ready",
    summaryValue: `${pdf.numPages} PNG file${pdf.numPages === 1 ? "" : "s"}`,
  };
}

function copyBytesForPdfJs(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy.buffer;
}

async function processImageGeometry(
  operation: ImageGeometryOperation | undefined,
  file: File,
  numeric: Record<string, number | string>
): Promise<UtilityResult> {
  if (!operation) throw new Error("Missing image operation.");
  const bitmap = await createImageBitmap(file);

  if (operation === "pixels-to-print-size") {
    const dpi = positiveNumber(numeric.dpi, 300);
    const widthIn = bitmap.width / dpi;
    const heightIn = bitmap.height / dpi;
    const text = [
      `Pixels: ${bitmap.width} x ${bitmap.height}`,
      `DPI/PPI: ${dpi}`,
      `Print size: ${formatNumber(widthIn)} x ${formatNumber(heightIn)} in`,
      `Print size: ${formatNumber(widthIn * 2.54)} x ${formatNumber(
        heightIn * 2.54
      )} cm`,
    ].join("\n");
    return {
      copyText: text,
      sections: [
        {
          rows: {
            "Height cm": formatNumber(heightIn * 2.54),
            "Height inches": formatNumber(heightIn),
            "Input height": bitmap.height,
            "Input width": bitmap.width,
            "PPI/DPI": dpi,
            "Width cm": formatNumber(widthIn * 2.54),
            "Width inches": formatNumber(widthIn),
          },
          title: "Print size",
        },
      ],
      summaryLabel: "Print size",
      summaryValue: `${formatNumber(widthIn)} x ${formatNumber(heightIn)} in`,
      textBlocks: [{ text, title: "Result" }],
    };
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available in this browser.");

  if (operation === "resize-pixels") {
    canvas.width = positiveNumber(numeric.width, bitmap.width);
    canvas.height = positiveNumber(numeric.height, bitmap.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } else if (operation === "resize-percent") {
    const percent = positiveNumber(numeric.percent, 50) / 100;
    canvas.width = Math.max(1, Math.round(bitmap.width * percent));
    canvas.height = Math.max(1, Math.round(bitmap.height * percent));
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } else if (operation === "crop-pixels") {
    const x = Math.max(0, Number(numeric.x ?? 0));
    const y = Math.max(0, Number(numeric.y ?? 0));
    const width = Math.min(
      positiveNumber(numeric.width, Math.floor(bitmap.width / 2)),
      bitmap.width - x
    );
    const height = Math.min(
      positiveNumber(numeric.height, Math.floor(bitmap.height / 2)),
      bitmap.height - y
    );
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    context.drawImage(
      bitmap,
      x,
      y,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height
    );
  } else if (operation === "add-padding") {
    const padding = positiveNumber(numeric.padding, 40);
    const color = String(numeric.color ?? "#ffffff");
    canvas.width = bitmap.width + padding * 2;
    canvas.height = bitmap.height + padding * 2;
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, padding, padding);
  }

  const blob = await canvasToBlob(canvas, "image/png");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const fileName = `${
    file.name.replace(/\.[^.]+$/, "") || "image"
  }.${operation}.png`;
  return {
    copyText: [
      `Output filename: ${fileName}`,
      `Source dimensions: ${bitmap.width} x ${bitmap.height} px`,
      `Output dimensions: ${canvas.width} x ${canvas.height} px`,
      `Output size: ${formatBytes(bytes.length)}`,
    ].join("\n"),
    downloads: [
      {
        bytes,
        fileName,
        mimeType: "image/png",
      },
    ],
    sections: [
      {
        rows: {
          "Output height": canvas.height,
          "Output size": formatBytes(bytes.length),
          "Output width": canvas.width,
          "Source height": bitmap.height,
          "Source width": bitmap.width,
        },
        title: "Image result",
      },
    ],
    summaryLabel: "Image ready",
    summaryValue: `${canvas.width} x ${canvas.height} px`,
  };
}

function ResultPanel({
  copied,
  downloads,
  onCopy,
  result,
}: {
  copied: boolean;
  downloads: DownloadWithUrl[];
  onCopy: () => void;
  result: UtilityResult;
}) {
  return (
    <section className="mt-6 space-y-5">
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="text-xl font-semibold">{result.summaryLabel}</h2>
              <p className="mt-2 font-mono text-lg">{result.summaryValue}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="icon" onClick={onCopy}>
            <Copy className="h-4 w-4" />
            <span className="sr-only">{copied ? "Copied" : "Copy result"}</span>
          </Button>
        </div>
      </div>

      {downloads.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {downloads.map((download) => (
            <Button key={download.url} asChild variant="outline">
              <a href={download.url} download={download.fileName}>
                <Download className="mr-2 h-4 w-4" />
                Download {download.fileName}
              </a>
            </Button>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {result.sections.map((section) => (
          <div
            key={section.title}
            className="rounded-lg border bg-background p-4"
          >
            <h3 className="font-semibold">{section.title}</h3>
            <dl className="mt-3 space-y-2 text-sm">
              {Object.entries(section.rows).map(([key, value]) => (
                <div key={key} className="flex gap-3">
                  <dt className="min-w-32 text-muted-foreground">{key}</dt>
                  <dd className="min-w-0 break-words font-mono">
                    {String(value ?? "n/a")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      {result.textBlocks?.map((block) => (
        <div key={block.title} className="space-y-2">
          <h3 className="font-semibold">{block.title}</h3>
          <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/30 p-4 text-sm leading-6">
            {block.text}
          </pre>
        </div>
      ))}
    </section>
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
      className={cn(
        "flex items-start gap-2 rounded-lg border p-3 text-sm",
        isError
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/30 text-muted-foreground"
      )}
    >
      {state === "loading" ? (
        <Loader2 className="mt-0.5 h-4 w-4 animate-spin" />
      ) : state === "locked" ? (
        <Lock className="mt-0.5 h-4 w-4" />
      ) : isError ? (
        <AlertTriangle className="mt-0.5 h-4 w-4" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4" />
      )}
      <span>{message}</span>
    </div>
  );
}

function defaultNumericFor(config: BrowserUtilityToolConfig) {
  if (config.operation === "rotate-pages") return { angle: 90 };
  if (config.imageGeometryOperation === "resize-pixels") {
    return { height: 600, width: 800 };
  }
  if (config.imageGeometryOperation === "resize-percent")
    return { percent: 50 };
  if (config.imageGeometryOperation === "crop-pixels") {
    return { height: 400, width: 400, x: 0, y: 0 };
  }
  if (config.imageGeometryOperation === "add-padding") {
    return { color: "#ffffff", padding: 40 };
  }
  if (config.imageGeometryOperation === "pixels-to-print-size") {
    return { dpi: 300 };
  }
  return config.defaultNumeric ?? {};
}

function fileMatchesAccept(file: File, accept: string) {
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0 || tokens.includes("*/*")) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) {
      return type.startsWith(token.slice(0, -1));
    }
    return type === token;
  });
}

function describeAccept(accept: string) {
  const labels = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.startsWith("."))
    .map((extension) => formatExtensionLabel(extension.slice(1)));
  const uniqueLabels = Array.from(new Set(labels));

  if (uniqueLabels.length === 0) return "a supported file";
  if (uniqueLabels.length === 1) return `a ${uniqueLabels[0]} file`;

  return `one of these formats: ${formatList(uniqueLabels)}`;
}

function formatExtensionLabel(extension: string) {
  const upper = extension.toUpperCase();
  if (upper === "JPEG") return "JPG";
  if (upper === "WEBP") return "WebP";
  if (upper === "WEBM") return "WebM";
  return upper;
}

function formatList(values: string[]) {
  if (values.length === 2) return `${values[0]} or ${values[1]}`;
  const last = values.at(-1);
  const first = values.slice(0, -1).join(", ");
  return `${first}, or ${last}`;
}

function fieldsForImageOperation(
  operation: ImageGeometryOperation | undefined
): NumericField[] {
  if (operation === "resize-pixels") {
    return [
      { defaultValue: 800, key: "width", label: "Width px", min: 1 },
      { defaultValue: 600, key: "height", label: "Height px", min: 1 },
    ];
  }
  if (operation === "resize-percent") {
    return [
      {
        defaultValue: 50,
        key: "percent",
        label: "Scale percent",
        max: 400,
        min: 1,
      },
    ];
  }
  if (operation === "crop-pixels") {
    return [
      { defaultValue: 0, key: "x", label: "X", min: 0 },
      { defaultValue: 0, key: "y", label: "Y", min: 0 },
      { defaultValue: 400, key: "width", label: "Width px", min: 1 },
      { defaultValue: 400, key: "height", label: "Height px", min: 1 },
    ];
  }
  if (operation === "add-padding") {
    return [
      { defaultValue: 40, key: "padding", label: "Padding px", min: 0 },
      { defaultValue: "#ffffff", key: "color", label: "Color", type: "color" },
    ];
  }
  if (operation === "pixels-to-print-size") {
    return [{ defaultValue: 300, key: "dpi", label: "DPI/PPI", min: 1 }];
  }
  return [];
}

function createDownloadUrls(downloads: UtilityDownload[]): DownloadWithUrl[] {
  return downloads.map((download) => {
    const bytes = download.bytes as Uint8Array<ArrayBuffer>;
    const blob = new Blob([bytes], { type: download.mimeType });
    return {
      ...download,
      url: URL.createObjectURL(blob),
    };
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("The browser could not export the canvas."));
      else resolve(blob);
    }, mimeType);
  });
}

function positiveNumber(value: unknown, fallback: number) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) && numberValue > 0
    ? Math.round(numberValue)
    : fallback;
}

function formatNumber(value: number) {
  return value.toFixed(value >= 10 ? 2 : 3);
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}
