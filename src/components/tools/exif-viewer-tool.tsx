"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  detectExifViewerFileSupport,
  exifViewerSupportedFileGroups,
  getExifViewerAcceptValue,
  readExifViewerMetadata,
  type ExifViewerMetadataGroup,
  type ExifViewerResult,
} from "@/lib/exif-viewer";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileSearch,
  FileText,
  Image as ImageIcon,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  TableProperties,
  UploadCloud,
  Video,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "found" | "error" | "locked";

const toolSlug = "exif-viewer";
const acceptValue = getExifViewerAcceptValue();
type SelectedFileInfo = {
  name: string;
  size: number;
  typeLabel: string;
};

export function ExifViewerTool() {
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
  const [result, setResult] = useState<ExifViewerResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [selectedFileInfo, setSelectedFileInfo] =
    useState<SelectedFileInfo | null>(null);

  const resetTool = useCallback(() => {
    setState("idle");
    setResult(null);
    setMessage(null);
    setCopied(false);
    setSelectedFileInfo(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const readFile = useCallback(
    async (file: File) => {
      setCopied(false);
      setPaymentNotice(null);

      const supportedFileType = detectExifViewerFileSupport(file);

      if (!supportedFileType) {
        resetTool();
        setState("error");
        setMessage(
          "Choose a supported photo, video, PDF, SVG, XMP, XML, JSON, TXT, or CSV file."
        );
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);
      setSelectedFileInfo({
        name: file.name,
        size: file.size,
        typeLabel: supportedFileType.label,
      });

      try {
        const metadata = await readExifViewerMetadata(file);
        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage(
            "Metadata was found in this file. Sign in to view the extracted fields."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "Metadata was found in this file. Upgrade to view the extracted fields."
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

        setResult(metadata);
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This file could not be read. Try a supported original file."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void readFile(file);
  };

  const copySummary = async () => {
    if (!result) return;

    const summary = result.groups
      .map((group) => {
        const rows = group.items
          .map((item) => `${item.label}: ${item.value}`)
          .join("\n");
        return `${group.title}\n${rows}`;
      })
      .join("\n\n");

    await navigator.clipboard.writeText(summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const resultStats = useMemo(() => {
    if (!result) return [];

    return [
      {
        label: "File type",
        value: result.fileTypeLabel,
        icon: <FileText className="h-4 w-4" />,
      },
      {
        label: "Groups",
        value: String(result.groups.length),
        icon: <TableProperties className="h-4 w-4" />,
      },
      {
        label: "Fields",
        value: String(result.metadataItemCount),
        icon: <FileSearch className="h-4 w-4" />,
      },
      {
        label: "Embedded fields",
        value: String(result.embeddedMetadataItemCount),
        icon: <Info className="h-4 w-4" />,
      },
    ];
  }, [result]);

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

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select a file for EXIF and metadata viewing"
          onFiles={handleFiles}
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin text-muted-foreground" />
            ) : (
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            )}
          </div>

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose a file</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Photos, videos, PDFs, SVGs, XMP sidecars, XML, JSON, TXT, and CSV
              files. Large media files are scanned locally in chunks or from
              metadata headers where possible.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileSearch className="h-4 w-4" />
              Select file
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          {selectedFileInfo ? (
            <div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex max-w-full items-center gap-2 rounded-md border bg-background px-3 py-2">
                <FileText className="h-4 w-4 shrink-0" />
                <span className="max-w-56 truncate font-medium text-foreground">
                  {selectedFileInfo.name}
                </span>
              </span>
              <span className="rounded-md border bg-background px-3 py-2">
                {formatFileSize(selectedFileInfo.size)}
              </span>
              <span className="rounded-md border bg-background px-3 py-2">
                {selectedFileInfo.typeLabel}
              </span>
            </div>
          ) : null}

          <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Files are read locally in the browser for this metadata view.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <FileSearch className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Metadata result</h2>
              <p className="text-sm text-muted-foreground">
                EXIF, GPS, XMP, IPTC, document, and file-level fields.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading metadata"
                text="Checking the selected file for supported embedded metadata and file details."
              />
            ) : null}

            {state === "found" && result ? (
              <ResultView
                copied={copied}
                result={result}
                resultStats={resultStats}
                onCopySummary={copySummary}
              />
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not read this file"
                text={message || "Try another supported original file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                }
                title="Metadata found"
                text={message || "Sign in or upgrade to view this metadata."}
              />
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <SupportedFileTypes />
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

function SupportedFileTypes() {
  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported file types</h2>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {exifViewerSupportedFileGroups.map((group) => (
          <div key={group.title} className="rounded-md border bg-muted/20 p-3">
            <div className="flex items-center gap-2 font-medium">
              {group.title === "Videos" ? (
                <Video className="h-4 w-4" />
              ) : group.title === "Photos and images" ? (
                <ImageIcon className="h-4 w-4" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              {group.title}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              {group.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {group.fileTypes.map((fileType) => (
                <span
                  key={fileType.extension}
                  title={fileType.notes}
                  className="rounded-md border bg-background px-2 py-1 font-mono text-xs text-muted-foreground"
                >
                  {fileType.extension}
                </span>
              ))}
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
  resultStats,
}: {
  copied: boolean;
  onCopySummary: () => void;
  result: ExifViewerResult;
  resultStats: { label: string; value: string; icon: ReactNode }[];
}) {
  const title =
    result.embeddedMetadataItemCount > 0
      ? "Metadata found"
      : "File details found";
  const text =
    result.embeddedMetadataItemCount > 0
      ? `${result.fileName} metadata summary is ready. Full fields are shown below.`
      : `${result.fileName} file details are ready. Full fields are shown below.`;

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-emerald-500/50 bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0 flex-1">
            <div className="font-medium">{title}</div>
            <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
              {text}
            </p>
            {copied ? (
              <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                Copied metadata summary.
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onCopySummary}
            title={copied ? "Copied metadata summary" : "Copy metadata summary"}
            aria-label={
              copied ? "Copied metadata summary" : "Copy metadata summary"
            }
            className="border-emerald-300 bg-white/70 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100 dark:hover:bg-emerald-900/40"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {resultStats.map((stat) => (
          <div key={stat.label} className="rounded-md border bg-muted/20 p-3">
            <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
              {stat.icon}
              {stat.label}
            </div>
            <div className="mt-1 break-words text-sm font-medium">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {result.warnings.length > 0 ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            Notes
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="space-y-3">
        {result.groups.map((group, index) => (
          <MetadataGroupView key={group.title} group={group} open={index < 4} />
        ))}
      </div>
    </div>
  );
}

function MetadataGroupView({
  group,
  open,
}: {
  group: ExifViewerMetadataGroup;
  open: boolean;
}) {
  return (
    <details open={open} className="rounded-md border bg-background">
      <summary className="cursor-pointer px-3 py-2 font-medium">
        {group.title}
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          {group.items.length} field{group.items.length === 1 ? "" : "s"}
        </span>
      </summary>
      <div className="border-t px-3 py-3">
        <p className="mb-3 text-sm text-muted-foreground">
          {group.description}
        </p>
        <dl className="divide-y rounded-md border">
          {group.items.map((item) => (
            <div
              key={`${group.title}-${item.label}`}
              className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[180px_minmax(0,1fr)]"
            >
              <dt
                className={
                  item.important
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground"
                }
              >
                {item.label}
              </dt>
              <dd className="break-words font-mono text-xs leading-5 sm:text-sm">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select a supported file to inspect local metadata without uploading it.
    </div>
  );
}

function StatusMessage({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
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

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${
    units[unitIndex]
  }`;
}
