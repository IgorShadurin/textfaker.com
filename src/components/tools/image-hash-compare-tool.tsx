"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  type ImageHashCompareAlgorithm,
  type ImageHashCompareResult,
  compareImageHashes,
  createImageHashCompareCopyText,
  imageHashCompareAlgorithms,
} from "@/lib/image-hash-compare";
import {
  AlertTriangle,
  Binary,
  Calculator,
  Copy,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

const toolSlug = "ahash-dhash-phash-compare";

export function ImageHashCompareTool() {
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
  const [algorithm, setAlgorithm] =
    useState<ImageHashCompareAlgorithm>("phash");
  const [firstHash, setFirstHash] = useState("");
  const [secondHash, setSecondHash] = useState("");
  const [result, setResult] = useState<Extract<
    ImageHashCompareResult,
    { ok: true }
  > | null>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canCompare =
    firstHash.trim().length > 0 &&
    secondHash.trim().length > 0 &&
    state !== "loading";

  const copyText = useMemo(
    () => (result ? createImageHashCompareCopyText(result) : ""),
    [result]
  );

  const resetTool = () => {
    setFirstHash("");
    setSecondHash("");
    setResult(null);
    setState("idle");
    setMessage(null);
    setCopied(false);
    setPaymentNotice(null);
  };

  const handleCompare = async () => {
    const comparison = compareImageHashes({
      algorithm,
      firstHash,
      secondHash,
    });

    setCopied(false);
    setMessage(null);

    if (!comparison.ok) {
      setResult(null);
      setState("error");
      setMessage(comparison.error);
      return;
    }

    setState("loading");

    const accessSnapshot = await fetchToolAccessStatus();

    if (!accessSnapshot) {
      setState("error");
      setMessage("Failed to check tool access. Please try again.");
      return;
    }

    if (accessSnapshot.access === "needs_login") {
      setState("locked");
      setMessage("Hash comparison is ready. Sign in to view the result.");
      setShowLoginRequiredModal(true);
      return;
    }

    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("Hash comparison is ready. Upgrade to keep comparing.");
      setShowPaymentRequiredModal(true);
      return;
    }

    const recordedUse = await recordToolUse();

    if (!recordedUse) {
      setState("error");
      setMessage("Failed to record this tool use. Please try again.");
      return;
    }

    setResult(comparison);
    setState("ready");
  };

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(330px,0.92fr)]">
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <label
              htmlFor="hash-algorithm"
              className="text-sm font-medium text-foreground"
            >
              Hash algorithm
            </label>
            <select
              id="hash-algorithm"
              value={algorithm}
              onChange={(event) =>
                setAlgorithm(event.target.value as ImageHashCompareAlgorithm)
              }
              className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              {imageHashCompareAlgorithms.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label} - {item.description}
                </option>
              ))}
            </select>
          </div>

          <HashInput
            id="first-hash"
            label="First hash"
            value={firstHash}
            onChange={setFirstHash}
            placeholder="A07AE50F5209DF6B"
          />
          <HashInput
            id="second-hash"
            label="Second hash"
            value={secondHash}
            onChange={setSecondHash}
            placeholder="A07AE50F5209DF6B"
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={handleCompare}
              disabled={!canCompare}
            >
              <Calculator className="mr-2 h-4 w-4" />
              {state === "loading" ? "Comparing..." : "Compare Hashes"}
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>

          <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
            Paste hex hashes, binary hashes prefixed with 0b, or spaced values.
            Invalid or mismatched hashes do not count as a tool use.
          </StatusNote>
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
          {result ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-emerald-700">
                      {result.verdict.label}
                    </p>
                    <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                      {result.distance} / {result.bitLength}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {result.algorithmLabel} Hamming distance in bits
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Copy all visible hash comparison results"
                    onClick={copyAll}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Metric
                  label="Similarity"
                  value={`${result.similarityPercent.toFixed(1)}%`}
                />
                <Metric
                  label="Different bits"
                  value={`${result.percentDifferent.toFixed(1)}%`}
                />
                <Metric label="Algorithm" value={result.algorithmLabel} />
                <Metric label="Hash size" value={`${result.bitLength} bits`} />
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="text-sm font-semibold text-foreground">
                  Result guidance
                </p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {result.guidance}
                </p>
              </div>

              <div className="space-y-2">
                <HashOutput
                  label="First normalized hash"
                  value={result.first}
                />
                <HashOutput
                  label="Second normalized hash"
                  value={result.second}
                />
              </div>

              {copied ? (
                <p className="text-sm text-muted-foreground">
                  All visible results copied.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <Binary className="h-7 w-7" />
              </div>
              <p className="font-semibold text-foreground">
                Hash comparison result appears here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Paste two values generated by the same aHash, dHash, or pHash
                method to calculate Hamming distance and similarity.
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

function HashInput({
  id,
  label,
  onChange,
  placeholder,
  value,
}: {
  id: string;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        className="mt-2 min-h-24 w-full resize-y rounded-md border bg-background px-3 py-2 font-mono text-sm"
      />
    </div>
  );
}

function HashOutput({
  label,
  value,
}: {
  label: string;
  value: Extract<ImageHashCompareResult, { ok: true }>["first"];
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label} ({value.format})
      </p>
      <p className="mt-1 break-all font-mono text-sm text-foreground">
        {value.normalized}
      </p>
    </div>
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
