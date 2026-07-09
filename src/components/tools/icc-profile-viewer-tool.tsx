"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  detectIccProfileFileSupport,
  getIccProfileAcceptValue,
  iccProfileSupportedFileTypes,
  readIccProfileMetadata,
  type IccProfileResult,
} from "@/lib/icc-profile";
import type { ExifViewerMetadataGroup } from "@/lib/exif-viewer";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  FileSearch,
  FileWarning,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "found" | "missing" | "error" | "locked";

const acceptValue = getIccProfileAcceptValue();
const maxFileSize = 200 * 1024 * 1024;
const toolSlug = "icc-profile-viewer";

export function IccProfileViewerTool() {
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
  const [result, setResult] = useState<IccProfileResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const resetTool = useCallback(() => {
    setState("idle");
    setResult(null);
    setMessage(null);
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const readFile = useCallback(
    async (file: File) => {
      setCopied(false);
      setPaymentNotice(null);

      if (!detectIccProfileFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage(
          "Choose an ICC, ICM, JPG, PNG, WebP, TIFF, HEIC, HEIF, or AVIF file."
        );
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose a file smaller than 200 MB.");
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);

      try {
        const metadata = await readIccProfileMetadata(file);

        if (!metadata.hasProfile) {
          setState("missing");
          setMessage(
            "No readable ICC color profile was found in this file. It may already be untagged, use an assumed color space, or store color information in a format this browser parser cannot read."
          );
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
          setMessage("ICC profile metadata was found. Sign in to view it.");
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "ICC profile metadata was found. Upgrade to view more results."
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
            : "This file could not be read as an ICC profile source."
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

  const resultStats = useMemo(() => {
    if (!result) return [];

    return [
      { label: "Source", value: result.fileTypeLabel },
      { label: "ICC fields", value: String(result.profileFieldCount) },
      { label: "Groups", value: String(result.groups.length) },
      {
        label: "Mode",
        value:
          result.sourceCategory === "profile"
            ? "Standalone profile"
            : "Embedded image profile",
      },
    ];
  }, [result]);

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

      <SupportedFileTypes />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(340px,1.1fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptValue}
          ariaLabel="Select a profile or image for ICC profile viewing"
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
            <h2 className="text-xl font-semibold">Choose a profile or image</h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              ICC, ICM, JPG, PNG, WebP, TIFF, HEIC, HEIF, and AVIF files up to
              200 MB.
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

          <div className="mt-5 inline-flex max-w-md items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Files are read locally in the browser for this color profile view.
          </div>
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">ICC profile result</h2>
              <p className="text-sm text-muted-foreground">
                Profile class, color space, rendering intent, and tag details.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading color profile"
                text="Checking the selected file for a standalone ICC profile or embedded image color profile metadata."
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

            {state === "missing" ? (
              <div className="space-y-5">
                <StatusMessage
                  icon={<FileWarning className="h-5 w-5 text-red-600" />}
                  title="No ICC profile found"
                  text={message || "No readable ICC profile was found."}
                />
                <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                  <li>
                    The file may be untagged and rely on an assumed sRGB
                    workflow.
                  </li>
                  <li>
                    Some exports remove embedded ICC profiles to reduce file
                    size.
                  </li>
                  <li>
                    Some browser parsers cannot decode every private or
                    container-specific profile record.
                  </li>
                </ul>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
                title="Could not read this profile"
                text={
                  message || "Try another supported ICC, ICM, or image file."
                }
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={<Lock className="h-5 w-5" />}
                title="Access required"
                text={message || "Sign in or upgrade to view this ICC profile."}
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

function SupportedFileTypes() {
  const profileTypes = iccProfileSupportedFileTypes.filter(
    (fileType) => fileType.category === "profile"
  );
  const imageTypes = iccProfileSupportedFileTypes.filter(
    (fileType) => fileType.category === "image"
  );

  return (
    <section className="rounded-lg border bg-background p-4 md:p-5">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Supported ICC sources</h2>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
        View standalone ICC/ICM files or inspect supported image files for
        embedded ICC color profile metadata.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <FileTypeGroup
          icon={<Palette className="h-4 w-4" />}
          title="Profile files"
          fileTypes={profileTypes}
        />
        <FileTypeGroup
          icon={<FileImage className="h-4 w-4" />}
          title="Images with embedded profiles"
          fileTypes={imageTypes}
        />
      </div>
    </section>
  );
}

function FileTypeGroup({
  fileTypes,
  icon,
  title,
}: {
  fileTypes: typeof iccProfileSupportedFileTypes;
  icon: ReactNode;
  title: string;
}) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <div className="flex items-center gap-2 font-medium">
        {icon}
        {title}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {fileTypes.map((fileType) => (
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
  result: IccProfileResult;
  resultStats: { label: string; value: string }[];
}) {
  return (
    <div className="space-y-5">
      <StatusMessage
        icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
        title="ICC profile found"
        text={`${result.fileName} has ${result.profileFieldCount} readable ICC profile field(s).`}
      />

      <div className="grid gap-2 sm:grid-cols-2">
        {resultStats.map((stat) => (
          <div key={stat.label} className="rounded-md border bg-muted/20 p-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">
              {stat.label}
            </div>
            <div className="mt-1 break-words text-sm font-medium">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {result.profileSummary.length > 0 ? (
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="font-medium">Profile summary</div>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            {result.profileSummary.map((item) => (
              <div key={`${item.label}-${item.value}`} className="min-w-0">
                <dt className="text-xs font-medium uppercase text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="mt-1 break-words font-mono text-xs leading-5">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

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

      <Button type="button" onClick={onCopySummary}>
        <Copy className="h-4 w-4" />
        {copied ? "Copied" : "Copy ICC summary"}
      </Button>

      <div className="space-y-3">
        {result.groups.map((group, index) => (
          <MetadataGroupView key={group.title} group={group} open={index < 3} />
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
              className="grid gap-1 px-3 py-2 text-sm sm:grid-cols-[190px_minmax(0,1fr)]"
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
      Select a standalone ICC/ICM file or an image with an embedded profile to
      inspect color profile metadata locally.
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
