"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  createSvgColorExtractorCopyText,
  createSvgColorReplacementDownloadName,
  detectSvgColorExtractorReplacerFileSupport,
  extractSvgColors,
  getSvgColorExtractorReplacerAcceptValue,
  replaceSvgColors,
  type SvgColorEntry,
  type SvgColorExtractionResult,
  type SvgColorReplacementResult,
  type SvgColorReplacementRule,
} from "@/lib/svg-color-extractor-replacer";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Droplets,
  FileCode2,
  Loader2,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

type ToolState = "idle" | "reading" | "ready" | "empty" | "error" | "locked";
type CopyTarget = "all" | "svg" | null;

const acceptValue = getSvgColorExtractorReplacerAcceptValue();
const maxFileSize = 2 * 1024 * 1024;
const toolSlug = "svg-color-extractor-replacer";

export function SvgColorExtractorReplacerTool() {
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
  const [inputText, setInputText] = useState("");
  const [fileName, setFileName] = useState("pasted-svg.svg");
  const [result, setResult] = useState<SvgColorExtractionResult | null>(null);
  const [replacementResult, setReplacementResult] =
    useState<SvgColorReplacementResult | null>(null);
  const [rules, setRules] = useState<SvgColorReplacementRule[]>([]);
  const [selectedColor, setSelectedColor] = useState("");
  const [replacementText, setReplacementText] = useState("#000000");
  const [message, setMessage] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);

  const resetTool = useCallback(() => {
    setState("idle");
    setInputText("");
    setFileName("pasted-svg.svg");
    setResult(null);
    setReplacementResult(null);
    setRules([]);
    setSelectedColor("");
    setReplacementText("#000000");
    setMessage(null);
    setCopiedTarget(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [setPaymentNotice]);

  const prepareExtraction = useCallback(
    async (svgText: string, sourceFileName = "pasted-svg.svg") => {
      setResult(null);
      setReplacementResult(null);
      setRules([]);
      setSelectedColor("");
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);

      let extracted: SvgColorExtractionResult;

      try {
        extracted = extractSvgColors(svgText, { fileName: sourceFileName });
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "This input could not be parsed as SVG."
        );
        return;
      }

      if (extracted.colors.length === 0) {
        setFileName(extracted.fileName);
        setResult(extracted);
        setState("empty");
        setMessage(
          "The SVG is valid, but no supported color values were found."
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
        setMessage("SVG colors were found. Sign in to view the palette.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage("SVG colors were found. Upgrade to keep generating.");
        setShowPaymentRequiredModal(true);
        return;
      }

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      setFileName(extracted.fileName);
      setResult(extracted);
      setSelectedColor(extracted.colors[0]?.original ?? "");
      setState("ready");
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const extractPastedSvg = () => {
    setState("reading");
    void prepareExtraction(inputText, fileName || "pasted-svg.svg");
  };

  const readFile = useCallback(
    async (file: File) => {
      setResult(null);
      setReplacementResult(null);
      setMessage(null);
      setCopiedTarget(null);
      setPaymentNotice(null);

      if (!detectSvgColorExtractorReplacerFileSupport(file)) {
        setState("error");
        setMessage("Choose an SVG file with a .svg extension.");
        return;
      }

      if (file.size === 0) {
        setState("error");
        setMessage("Choose an SVG file that is not empty.");
        return;
      }

      if (file.size > maxFileSize) {
        setState("error");
        setMessage("Choose an SVG file smaller than 2 MB.");
        return;
      }

      setState("reading");

      try {
        const text = await file.text();
        setInputText(text);
        setFileName(file.name);
        await prepareExtraction(text, file.name);
      } catch (error) {
        setState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "The browser could not read this SVG file."
        );
      }
    },
    [prepareExtraction, setPaymentNotice]
  );

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void readFile(file);
  };

  const copyText = useMemo(() => {
    const visibleResult = replacementResult ?? result;
    return visibleResult ? createSvgColorExtractorCopyText(visibleResult) : "";
  }, [replacementResult, result]);

  const addRule = () => {
    if (!result || !selectedColor.trim() || !replacementText.trim()) return;

    const nextRules = [
      ...rules.filter((rule) => rule.from !== selectedColor),
      { from: selectedColor, to: replacementText.trim() },
    ];
    const replaced = replaceSvgColors(result, nextRules);

    setRules(nextRules);
    setReplacementResult(replaced);
    setMessage(null);
  };

  const resetRules = () => {
    setRules([]);
    setReplacementResult(null);
    setCopiedTarget(null);
    setMessage(null);
  };

  const copyValue = async (text: string, target: CopyTarget) => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  const downloadSvg = () => {
    if (!replacementResult) return;

    const blob = new Blob([replacementResult.modifiedSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = createSvgColorReplacementDownloadName(fileName);
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <ToolUploadDropZone
          accept={acceptValue}
          ariaLabel="Choose or drop an SVG file to extract and replace colors"
          className="min-h-[260px]"
          disabled={state === "reading"}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="mb-4 rounded-full border bg-background p-4 text-muted-foreground">
            {state === "reading" ? (
              <Loader2 className="h-9 w-9 animate-spin" />
            ) : result ? (
              <Palette className="h-9 w-9" />
            ) : (
              <UploadCloud className="h-9 w-9" />
            )}
          </div>
          <h2 className="text-2xl font-semibold text-foreground">
            Upload an SVG
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Select or drop one .svg file up to 2 MB. The SVG text is parsed and
            inspected locally in your browser.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              disabled={state === "reading"}
              onClick={() => inputRef.current?.click()}
            >
              <FileCode2 className="mr-2 h-4 w-4" />
              Select SVG
            </Button>
            {state !== "idle" || inputText ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>
          <p className="mt-5 max-w-md rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            Invalid SVG, unsupported files, locked previews, and valid SVGs with
            no supported color values do not consume a tool use.
          </p>
        </ToolUploadDropZone>

        <div className="space-y-4 rounded-lg border bg-background p-4">
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5" />
              <h2 className="text-xl font-semibold">Paste SVG code</h2>
            </div>
            <textarea
              value={inputText}
              disabled={state === "reading"}
              onChange={(event) => {
                setInputText(event.target.value);
                setMessage(null);
                setResult(null);
                setReplacementResult(null);
                setRules([]);
                if (state !== "reading") setState("idle");
              }}
              placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#2f80ed" /></svg>'
              className="min-h-48 w-full resize-y rounded-md border bg-background p-3 font-mono text-sm leading-6 outline-none transition-colors focus:border-foreground focus:ring-2 focus:ring-ring"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={state === "reading"}
                onClick={extractPastedSvg}
              >
                {state === "reading" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Palette className="mr-2 h-4 w-4" />
                )}
                Extract colors
              </Button>
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Clear
              </Button>
            </div>
          </section>

          {state === "idle" ? (
            <EmptyState />
          ) : state === "reading" ? (
            <StatusNote icon={<Loader2 className="h-4 w-4 animate-spin" />}>
              Validating SVG/XML and reading color attributes, style attributes,
              and practical inline CSS locally.
            </StatusNote>
          ) : state === "empty" && result ? (
            <EmptyColorState result={result} />
          ) : result ? (
            <ResultPanel
              copiedTarget={copiedTarget}
              copyText={copyText}
              onAddRule={addRule}
              onCopyAll={() => copyValue(copyText, "all")}
              onCopySvg={() =>
                copyValue(replacementResult?.modifiedSvg ?? "", "svg")
              }
              onDownload={downloadSvg}
              onReplacementTextChange={setReplacementText}
              onResetRules={resetRules}
              onSelectedColorChange={(value) => {
                setSelectedColor(value);
                const color = result.colors.find(
                  (entry) => entry.original === value
                );
                if (color?.displayColor) setReplacementText(color.displayColor);
              }}
              replacementResult={replacementResult}
              replacementText={replacementText}
              result={result}
              rules={rules}
              selectedColor={selectedColor}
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

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4" />
          Color replacement is not SVG sanitization
        </div>
        <p className="mt-2 leading-6">
          This tool validates an SVG root and avoids injecting untrusted SVG
          markup into the page. It does not fully sanitize SVG, resolve external
          stylesheets, or compute every CSS variable and inherited paint value.
        </p>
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
  copyText,
  onAddRule,
  onCopyAll,
  onCopySvg,
  onDownload,
  onReplacementTextChange,
  onResetRules,
  onSelectedColorChange,
  replacementResult,
  replacementText,
  result,
  rules,
  selectedColor,
}: {
  copiedTarget: CopyTarget;
  copyText: string;
  onAddRule: () => void;
  onCopyAll: () => void;
  onCopySvg: () => void;
  onDownload: () => void;
  onReplacementTextChange: (value: string) => void;
  onResetRules: () => void;
  onSelectedColorChange: (value: string) => void;
  replacementResult: SvgColorReplacementResult | null;
  replacementText: string;
  result: SvgColorExtractionResult;
  rules: SvgColorReplacementRule[];
  selectedColor: string;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                SVG color result is ready
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Found {result.colors.length} color group
              {result.colors.length === 1 ? "" : "s"}. Copy all visible result
              text or build replacement rules below.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all SVG Color Extractor Replacer result text"
            onClick={onCopyAll}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        {copiedTarget === "all" ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Result text copied.
          </p>
        ) : null}
      </div>

      <PaletteTable colors={result.colors} />

      <section className="space-y-3 rounded-lg border bg-muted/20 p-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Replacement rules
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Select an extracted original token, enter a replacement, then add
            the rule. Multiple rules apply to the SVG text preview.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(150px,0.6fr)_auto]">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Original color</span>
            <select
              value={selectedColor}
              onChange={(event) => onSelectedColorChange(event.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              {result.colors.map((color) => (
                <option key={color.key} value={color.original}>
                  {color.original}
                  {color.originals.length > 1
                    ? ` (${color.originals.length} source tokens)`
                    : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Replacement</span>
            <div className="flex h-10 rounded-md border bg-background">
              <input
                type="color"
                value={toColorInputValue(replacementText)}
                onChange={(event) =>
                  onReplacementTextChange(event.target.value)
                }
                className="h-full w-12 rounded-l-md border-r bg-transparent p-1"
                aria-label="Replacement color picker"
              />
              <input
                value={replacementText}
                onChange={(event) =>
                  onReplacementTextChange(event.target.value)
                }
                className="min-w-0 flex-1 rounded-r-md bg-transparent px-2 font-mono text-sm outline-none"
                aria-label="Replacement color text"
              />
            </div>
          </label>
          <div className="flex items-end">
            <Button type="button" className="h-10 w-full" onClick={onAddRule}>
              <Plus className="mr-2 h-4 w-4" />
              Add rule
            </Button>
          </div>
        </div>
        {rules.length > 0 ? (
          <div className="space-y-2">
            {rules.map((rule) => (
              <div
                key={`${rule.from}-${rule.to}`}
                className="flex flex-wrap items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm"
              >
                <ColorSwatch value={rule.from} />
                <span className="font-mono">{rule.from}</span>
                <span className="text-muted-foreground">to</span>
                <ColorSwatch value={rule.to} />
                <span className="font-mono">{rule.to}</span>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetRules}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset rules
            </Button>
          </div>
        ) : null}
      </section>

      {replacementResult ? (
        <section className="rounded-lg border bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Modified SVG text
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {replacementResult.replacementCount} replacement
                {replacementResult.replacementCount === 1 ? "" : "s"} applied.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCopySvg}
              >
                <Copy className="mr-2 h-4 w-4" />
                {copiedTarget === "svg" ? "Copied" : "Copy SVG"}
              </Button>
              <Button type="button" size="sm" onClick={onDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download .svg
              </Button>
            </div>
          </div>
          <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md bg-background p-3 font-mono text-xs leading-5 text-foreground">
            {replacementResult.modifiedSvg}
          </pre>
        </section>
      ) : null}
    </div>
  );
}

function PaletteTable({ colors }: { colors: SvgColorEntry[] }) {
  return (
    <section className="rounded-lg border bg-muted/20 p-3">
      <h3 className="text-sm font-semibold text-foreground">
        Extracted SVG color palette
      </h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-2 py-2">Color</th>
              <th className="px-2 py-2">Original</th>
              <th className="px-2 py-2">Source tokens</th>
              <th className="px-2 py-2">Normalized</th>
              <th className="px-2 py-2">Count</th>
              <th className="px-2 py-2">Properties</th>
              <th className="px-2 py-2">Sources</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {colors.map((color) => (
              <tr key={color.key}>
                <td className="px-2 py-3">
                  <ColorSwatch value={color.displayColor ?? color.original} />
                </td>
                <td className="px-2 py-3 font-mono">{color.original}</td>
                <td className="px-2 py-3 font-mono text-muted-foreground">
                  {color.originals.join(", ")}
                </td>
                <td className="px-2 py-3 font-mono text-muted-foreground">
                  {color.normalizedColor ?? "unresolved"}
                </td>
                <td className="px-2 py-3">{color.count}</td>
                <td className="px-2 py-3">
                  {joinUnique(color.usages.map((usage) => usage.property))}
                </td>
                <td className="px-2 py-3">
                  {joinUnique(color.usages.map((usage) => usage.source))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 space-y-2">
        {colors.slice(0, 5).map((color) => (
          <details
            key={`${color.key}-usage`}
            className="rounded-md border bg-background"
          >
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
              {color.original} usage context
            </summary>
            <ul className="space-y-2 border-t px-3 py-2 text-xs text-muted-foreground">
              {color.usages.slice(0, 6).map((usage, index) => (
                <li key={`${usage.property}-${usage.source}-${index}`}>
                  <span className="font-medium text-foreground">
                    {usage.property}
                  </span>{" "}
                  <span className="font-mono">{usage.original}</span> from{" "}
                  {usage.source}:{" "}
                  <span className="font-mono">{usage.context}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-5 text-center">
      <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
        <Palette className="h-6 w-6" />
      </div>
      <p className="font-semibold text-foreground">SVG colors appear here</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Paste SVG text or upload a .svg file to extract color tokens, inspect
        usage counts, and prepare replacement output.
      </p>
    </div>
  );
}

function EmptyColorState({ result }: { result: SvgColorExtractionResult }) {
  return (
    <div className="rounded-lg border border-dashed bg-muted/20 p-5 text-center">
      <div className="mx-auto mb-3 w-fit rounded-full bg-muted p-3 text-muted-foreground">
        <FileCode2 className="h-6 w-6" />
      </div>
      <p className="font-semibold text-foreground">No SVG colors found</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {result.fileName} is valid SVG/XML, but supported fill, stroke, color,
        style, gradient, or filter color values were not found.
      </p>
    </div>
  );
}

function ColorSwatch({ value }: { value: string }) {
  const display = toColorInputValue(value);

  return (
    <span
      className="inline-block h-5 w-5 rounded border align-middle"
      style={display ? { backgroundColor: display } : undefined}
      aria-hidden="true"
    />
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
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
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

function joinUnique(values: string[]) {
  return Array.from(new Set(values)).join(", ");
}

function toColorInputValue(value: string) {
  const trimmed = value.trim();

  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed
      .slice(1)
      .split("")
      .map((char) => `${char}${char}`)
      .join("")}`;
  }

  return "#000000";
}
