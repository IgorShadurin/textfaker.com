"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  type HammingDistanceResult,
  type ImageHashValue,
  type PerceptualHashAlgorithm,
  compareHexHashes,
  createPerceptualHashCopyText,
  detectPerceptualHashFileSupport,
  generatePerceptualHashes,
  getPerceptualHashAcceptValue,
} from "@/lib/perceptual-hash-generator";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileImage,
  Fingerprint,
  Image as ImageIcon,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type ResultState = {
  fileName: string;
  fileSize: number;
  hashes: ImageHashValue[];
  height: number;
  mimeType: string;
  previewUrl: string;
  width: number;
};

type DecodedImage = {
  close?: () => void;
  height: number;
  source: CanvasImageSource;
  width: number;
};

const acceptValue = getPerceptualHashAcceptValue();
const maxFileSize = 50 * 1024 * 1024;
const maxAnalysisDimension = 512;
const toolSlug = "perceptual-hash-generator";

export function PerceptualHashGeneratorTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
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
  const [resultState, setResultState] = useState<ResultState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [compareAlgorithm, setCompareAlgorithm] =
    useState<PerceptualHashAlgorithm>("phash");
  const [compareHash, setCompareHash] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const resetResult = useCallback(() => {
    setResultState((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    previewUrlRef.current = null;
    setCopiedValue(null);
  }, []);

  const resetTool = useCallback(() => {
    resetResult();
    setState("idle");
    setMessage(null);
    setCopiedValue(null);
    setSelectedFile(null);
    setCompareHash("");
    if (inputRef.current) inputRef.current.value = "";
  }, [resetResult]);

  const selectFile = useCallback(
    (file: File) => {
      setPaymentNotice(null);
      resetResult();
      setMessage(null);
      setCopiedValue(null);

      if (!detectPerceptualHashFileSupport(file)) {
        resetTool();
        setState("error");
        setMessage("Choose a JPG, PNG, WebP, GIF, BMP, or AVIF image file.");
        return;
      }

      if (file.size > maxFileSize) {
        resetTool();
        setState("error");
        setMessage("Choose an image smaller than 50 MB.");
        return;
      }

      setSelectedFile(file);
      setState("idle");
    },
    [resetResult, resetTool, setPaymentNotice]
  );

  const generateHashes = useCallback(async () => {
    if (!selectedFile) return;

    setState("loading");
    setMessage(null);
    setCopiedValue(null);
    resetResult();

    try {
      const decoded = await decodeImageFile(selectedFile);
      const analysis = readImagePixels(decoded);
      decoded.close?.();
      const hashResult = generatePerceptualHashes(
        analysis.pixels,
        analysis.width,
        analysis.height
      );

      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage("Image hashes were generated. Sign in to view them.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "Image hashes were generated. Upgrade to view more results."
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

      const previewUrl = URL.createObjectURL(selectedFile);
      previewUrlRef.current = previewUrl;
      setResultState({
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        hashes: hashResult.hashes,
        height: analysis.sourceHeight,
        mimeType: selectedFile.type || "Unknown image type",
        previewUrl,
        width: analysis.sourceWidth,
      });
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This image could not be decoded for perceptual hashing."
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

  const selectedComparisonHash = useMemo(
    () =>
      resultState?.hashes.find((hash) => hash.algorithm === compareAlgorithm) ??
      null,
    [compareAlgorithm, resultState?.hashes]
  );

  const compareResult = useMemo<HammingDistanceResult | null>(() => {
    if (!selectedComparisonHash || !compareHash.trim()) return null;
    return compareHexHashes(selectedComparisonHash.hex, compareHash);
  }, [compareHash, selectedComparisonHash]);

  const copyText = useMemo(() => {
    if (!resultState) return "";
    return createPerceptualHashCopyText({
      compare: compareResult,
      fileName: resultState.fileName,
      fileSize: formatBytes(resultState.fileSize),
      hashes: resultState.hashes,
      height: resultState.height,
      mimeType: resultState.mimeType,
      width: resultState.width,
    });
  }, [compareResult, resultState]);

  const copyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(label);
    } catch {
      setCopiedValue("Copy failed");
    }
  };

  const copyAll = async () => {
    if (!copyText) return;
    await copyValue("All visible results", copyText);
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(340px,1.08fr)]">
        <div className="space-y-4">
          <ToolUploadDropZone
            inputRef={inputRef}
            accept={acceptValue}
            ariaLabel="Select an image for perceptual hash generation"
            className="min-h-72 rounded-lg p-5"
            onFiles={handleFiles}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="rounded-full bg-primary/10 p-3 text-primary">
                <UploadCloud className="h-7 w-7" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  Drop an image here
                </p>
                <p className="text-sm text-muted-foreground">
                  JPG, PNG, WebP, GIF, BMP, or AVIF up to 50 MB.
                </p>
              </div>
              <Button type="button" onClick={() => inputRef.current?.click()}>
                <FileImage className="mr-2 h-4 w-4" />
                Choose image
              </Button>
            </div>
          </ToolUploadDropZone>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={generateHashes}
              disabled={!selectedFile || state === "loading"}
            >
              {state === "loading" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Fingerprint className="mr-2 h-4 w-4" />
              )}
              Generate Hashes
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>

          {selectedFile ? (
            <StatusNote icon={<CheckCircle2 className="h-4 w-4" />}>
              Selected {selectedFile.name} ({formatBytes(selectedFile.size)}).
            </StatusNote>
          ) : (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              Images are decoded and hashed locally in your browser.
            </StatusNote>
          )}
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

        <div className="rounded-lg border bg-background p-4">
          {resultState ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-emerald-700">
                      Perceptual hash result ready
                    </p>
                    <p className="mt-1 break-all font-mono text-lg font-semibold text-foreground">
                      {resultState.hashes[0]?.hex}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      pHash-style 64-bit fingerprint
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Copy all visible hash results"
                    onClick={copyAll}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-2">
                {resultState.hashes.map((hash) => (
                  <button
                    key={hash.algorithm}
                    type="button"
                    onClick={() => copyValue(hash.label, hash.hex)}
                    className="rounded-lg border p-3 text-left transition hover:border-primary"
                  >
                    <span className="mb-1 flex items-center justify-between gap-3 text-xs font-medium uppercase text-muted-foreground">
                      {hash.label} ({hash.bitLength}-bit)
                      <Copy className="h-3.5 w-3.5 shrink-0" />
                    </span>
                    <span className="break-all font-mono text-sm text-foreground">
                      {hash.hex}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {hash.description}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <Metric
                  label="Image size"
                  value={`${resultState.width} x ${resultState.height}px`}
                />
                <Metric label="Type" value={resultState.mimeType} />
                <Metric
                  label="File size"
                  value={formatBytes(resultState.fileSize)}
                />
                <Metric label="Hash size" value="64 bits each" />
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-sm font-semibold text-foreground">
                  Compare another hash
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-[150px_1fr]">
                  <select
                    value={compareAlgorithm}
                    onChange={(event) =>
                      setCompareAlgorithm(
                        event.target.value as PerceptualHashAlgorithm
                      )
                    }
                    className="rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <option value="phash">pHash-style</option>
                    <option value="ahash">Average hash</option>
                    <option value="dhash">Difference hash</option>
                  </select>
                  <input
                    value={compareHash}
                    onChange={(event) => setCompareHash(event.target.value)}
                    placeholder="Paste same-algorithm hex hash"
                    className="rounded-md border bg-background px-3 py-2 font-mono text-sm"
                  />
                </div>
                <CompareMessage result={compareResult} />
              </div>

              <div className="flex items-center gap-3 rounded-lg border bg-muted/25 p-3">
                <img
                  src={resultState.previewUrl}
                  alt=""
                  className="h-16 w-16 rounded-md object-cover"
                />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-foreground">
                    {resultState.fileName}
                  </p>
                  <p className="text-muted-foreground">
                    Compare only hashes from the same algorithm and bit length.
                  </p>
                </div>
              </div>

              {copiedValue ? (
                <p className="text-sm text-muted-foreground">
                  {copiedValue === "Copy failed"
                    ? "Copy failed. Select the value manually."
                    : `${copiedValue} copied.`}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <ImageIcon className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Image hash results appear here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Upload an image to generate pHash-style, average hash, and
                difference hash fingerprints for visual similarity checks.
              </p>
            </div>
          )}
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

function CompareMessage({ result }: { result: HammingDistanceResult | null }) {
  if (!result) {
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        Hamming distance counts changed bits. Lower values are more visually
        similar for the same algorithm.
      </p>
    );
  }

  if (!result.ok) {
    return <p className="mt-2 text-xs text-destructive">{result.error}</p>;
  }

  return (
    <p className="mt-2 text-xs text-muted-foreground">
      Hamming distance:{" "}
      <span className="font-semibold text-foreground">
        {result.distance} of {result.bitLength} bits
      </span>{" "}
      ({result.percentDifferent.toFixed(1)}% different). {result.guidance}
    </p>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-all font-mono text-sm text-foreground">
        {value}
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
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return {
      close: () => bitmap.close(),
      height: bitmap.height,
      source: bitmap,
      width: bitmap.width,
    };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be decoded in the browser."));
    };
    element.src = url;
  });

  return {
    height: image.naturalHeight,
    source: image,
    width: image.naturalWidth,
  };
}

function readImagePixels(image: DecodedImage) {
  if (!image.width || !image.height) {
    throw new Error("This image decoded with no readable pixel size.");
  }

  const scale = Math.min(
    1,
    maxAnalysisDimension / Math.max(image.width, image.height)
  );
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Canvas pixel analysis is not available in this browser.");
  }

  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image.source, 0, 0, width, height);

  return {
    height,
    pixels: ctx.getImageData(0, 0, width, height).data,
    sourceHeight: image.height,
    sourceWidth: image.width,
    width,
  };
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
