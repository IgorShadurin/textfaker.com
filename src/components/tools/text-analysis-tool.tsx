"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getTextToolConfig,
  type TextToolAnalysisResult,
  type TextToolConfig,
  type TextToolOptions,
  type TextToolResultSection,
  type TextToolResultTable,
  type TextToolResultTextBlock,
} from "@/lib/text-tool-config";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type TextAnalysisToolProps = {
  toolSlug: string;
};

const MAX_TEXT_FILE_BYTES = 1024 * 1024;
const ACCEPTED_TEXT_FILE_EXTENSIONS = [
  ".txt",
  ".md",
  ".markdown",
  ".csv",
  ".json",
  ".xml",
  ".html",
  ".log",
] as const;
const ACCEPT_ATTRIBUTE = [
  ...ACCEPTED_TEXT_FILE_EXTENSIONS,
  "text/*",
  "application/json",
  "application/ld+json",
  "application/xml",
  "application/xhtml+xml",
].join(",");

const defaultOptions: TextToolOptions = {
  blocklist: "",
  keyword: "",
  ngramSize: 2,
  wpm: 225,
};

export function TextAnalysisTool({ toolSlug }: TextAnalysisToolProps) {
  const config = getTextToolConfig(toolSlug);

  if (!config) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        Text tool configuration was not found.
      </div>
    );
  }

  return <ConfiguredTextAnalysisTool config={config} />;
}

function ConfiguredTextAnalysisTool({ config }: { config: TextToolConfig }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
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
  const [text, setText] = useState("");
  const [options, setOptions] = useState<TextToolOptions>(() =>
    initialOptionsForConfig(config)
  );
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TextToolAnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isBusy =
    state === "loading" || isCreatingCheckoutSession || isProcessingPayment;

  const resetTool = useCallback(() => {
    setText("");
    setOptions(initialOptionsForConfig(config));
    setState("idle");
    setMessage(null);
    setResult(null);
    setFileName(null);
    setCopied(false);
    setPaymentNotice(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [config, setPaymentNotice]);

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    setResult(null);
    setCopied(false);
    if (state !== "idle") {
      setState("idle");
      setMessage(null);
    }
  };

  const handleOptionChange = (
    key: keyof TextToolOptions,
    value: number | string
  ) => {
    setOptions((current) => ({
      ...current,
      [key]: value,
    }));
    setResult(null);
    setCopied(false);
  };

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;

    setResult(null);
    setCopied(false);
    setPaymentNotice(null);

    if (!isAcceptedTextFile(file)) {
      setState("error");
      setMessage(
        "Choose a readable text file: .txt, .md, .csv, .json, .xml, .html, or .log."
      );
      clearFileInput(fileInputRef);
      return;
    }

    if (file.size > MAX_TEXT_FILE_BYTES) {
      setState("error");
      setMessage("Text files must be 1 MB or smaller.");
      clearFileInput(fileInputRef);
      return;
    }

    try {
      const nextText = await file.text();
      if (!nextText.trim()) {
        setState("error");
        setMessage("The selected file is empty.");
        setFileName(null);
        clearFileInput(fileInputRef);
        return;
      }

      setText(nextText);
      setFileName(file.name);
      setState("idle");
      setMessage(`Loaded ${file.name}. Review the text, then run analysis.`);
    } catch {
      setState("error");
      setMessage("Could not read that text file in the browser.");
      clearFileInput(fileInputRef);
    }
  };

  const analyzeText = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentNotice(null);
    setResult(null);
    setCopied(false);

    const normalizedText = text.trim();
    if (!normalizedText) {
      setState("error");
      setMessage("Paste text or load a non-empty text file first.");
      return;
    }

    let nextResult: TextToolAnalysisResult;
    try {
      nextResult = config.analyze(text, options);
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Check the text and options, then try again."
      );
      return;
    }

    setState("loading");
    setMessage(null);

    try {
      const accessSnapshot = await fetchToolAccessStatus();
      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage("Analysis is ready. Sign in to view the result.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage("Analysis is ready. Upgrade to keep using text tools.");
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
      setState("ready");
      setMessage("Analysis complete.");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error ? error.message : "Analysis failed. Try again."
      );
    }
  };

  const copyAll = async () => {
    if (!result?.copyText) return;
    const visibleCopyText = `${result.summaryLabel}: ${result.summaryValue}\n\n${result.copyText}`;
    try {
      await navigator.clipboard.writeText(visibleCopyText);
      setCopied(true);
      setMessage("Copied result.");
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the result text manually.");
    }
  };

  return (
    <>
      <form className="space-y-5" onSubmit={analyzeText}>
        <div className="space-y-2">
          <label
            htmlFor={`${config.slug}-text`}
            className="text-sm font-medium text-foreground"
          >
            Text
          </label>
          <textarea
            id={`${config.slug}-text`}
            value={text}
            onChange={handleTextChange}
            placeholder={config.placeholder}
            className="min-h-64 w-full resize-y rounded-lg border bg-background p-3 text-sm leading-6 text-foreground shadow-sm outline-none transition focus:border-foreground/50 focus:ring-2 focus:ring-ring"
            spellCheck={false}
          />
        </div>

        <OptionControls
          config={config}
          options={options}
          onChange={handleOptionChange}
        />

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isBusy}>
            {state === "loading" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Analyze text
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={resetTool}
            disabled={isBusy && state !== "loading"}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>

        <ToolUploadDropZone
          accept={ACCEPT_ATTRIBUTE}
          ariaLabel={`Choose or drop a text file for ${config.name}`}
          className="min-h-44 w-full"
          disabled={isBusy}
          inputRef={fileInputRef}
          onFiles={handleFiles}
        >
          <div className="flex max-w-xl flex-col items-center gap-3">
            <div className="rounded-full bg-background p-3 shadow-sm">
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                Drop a text file here, or click to choose
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Browser-local reading for .txt, .md, .csv, .json, .xml, .html,
                and .log files up to 1 MB.
              </p>
            </div>
            {fileName ? (
              <p className="inline-flex items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-sm text-foreground">
                <FileText className="h-4 w-4" />
                {fileName}
              </p>
            ) : null}
          </div>
        </ToolUploadDropZone>

        <StatusMessage state={state} message={message} />
        {paymentNotice ? (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
            {paymentNotice.text}
          </div>
        ) : null}
      </form>

      {result && state === "ready" ? (
        <ResultPanel copied={copied} onCopy={copyAll} result={result} />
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

function OptionControls({
  config,
  onChange,
  options,
}: {
  config: TextToolConfig;
  onChange: (key: keyof TextToolOptions, value: number | string) => void;
  options: TextToolOptions;
}) {
  const visibleOptions = config.options ?? [];
  if (visibleOptions.length === 0) return null;

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/20 p-3">
      {visibleOptions.map((option) => {
        const value = options[option.kind];
        const id = `${config.slug}-${option.kind}`;

        if (option.kind === "blocklist") {
          return (
            <div key={option.kind} className="min-w-64 flex-1 space-y-1.5">
              <label htmlFor={id} className="text-sm font-medium">
                {option.label}
              </label>
              <textarea
                id={id}
                value={String(value)}
                onChange={(event) => onChange(option.kind, event.target.value)}
                placeholder={option.placeholder}
                className="h-20 w-full resize-y rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              {option.helper ? (
                <p className="text-xs text-muted-foreground">{option.helper}</p>
              ) : null}
            </div>
          );
        }

        return (
          <div
            key={option.kind}
            className="w-full max-w-xs space-y-1.5 sm:w-48"
          >
            <label htmlFor={id} className="text-sm font-medium">
              {option.label}
            </label>
            <input
              id={id}
              type={option.kind === "keyword" ? "text" : "number"}
              min={option.min}
              max={option.max}
              value={String(value)}
              onChange={(event) =>
                onChange(
                  option.kind,
                  option.kind === "keyword"
                    ? event.target.value
                    : Number(event.target.value)
                )
              }
              placeholder={option.placeholder}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            {option.helper ? (
              <p className="text-xs text-muted-foreground">{option.helper}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function ResultPanel({
  copied,
  onCopy,
  result,
}: {
  copied: boolean;
  onCopy: () => void;
  result: TextToolAnalysisResult;
}) {
  const hasDetails =
    (result.tables?.length ?? 0) > 0 || (result.textBlocks?.length ?? 0) > 0;

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">
                {result.summaryLabel}
              </p>
            </div>
            {result.isLarge ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {result.summaryValue}
              </p>
            ) : (
              <p className="mt-3 break-words font-mono text-2xl text-foreground">
                {result.summaryValue}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy all text analysis results"
            title={copied ? "Copied" : "Copy full result"}
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {copied ? "Copied result." : "Copy includes all visible result text."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {result.sections.map((section) => (
          <ResultSection key={section.title} section={section} />
        ))}
      </div>

      {hasDetails ? (
        <div className="space-y-4">
          {result.tables?.map((table) => (
            <ResultTable key={table.title} table={table} />
          ))}
          {result.textBlocks?.map((block) => (
            <ResultTextBlock key={block.title} block={block} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ResultSection({ section }: { section: TextToolResultSection }) {
  const rows = useMemo(
    () =>
      Object.entries(section.rows).filter(
        ([, value]) => value !== undefined && value !== null
      ),
    [section.rows]
  );

  return (
    <div className="rounded-lg border bg-background p-3">
      <p className="text-sm font-semibold text-foreground">{section.title}</p>
      <dl className="mt-2 space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium text-foreground">
              {String(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ResultTable({ table }: { table: TextToolResultTable }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <p className="text-sm font-semibold text-foreground">{table.title}</p>
      {table.rows.length > 0 ? (
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                {table.headers.map((header) => (
                  <th key={header} className="px-2 py-2 font-medium">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={`${table.title}-${rowIndex}`} className="border-b">
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${table.title}-${rowIndex}-${cellIndex}`}
                      className="max-w-[360px] break-words px-2 py-2 align-top"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          No matching rows found.
        </p>
      )}
    </div>
  );
}

function ResultTextBlock({ block }: { block: TextToolResultTextBlock }) {
  return (
    <div className="rounded-lg border bg-background p-3">
      <p className="text-sm font-semibold text-foreground">{block.title}</p>
      {block.text ? (
        <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted/30 p-3 text-sm text-foreground">
          {block.text}
        </pre>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          No text remains after this operation.
        </p>
      )}
    </div>
  );
}

function StatusMessage({
  message,
  state,
}: {
  message: string | null;
  state: ToolState;
}) {
  if (!message && state !== "loading") return null;

  const icon =
    state === "loading" ? (
      <Loader2 className="h-4 w-4 animate-spin" />
    ) : state === "locked" ? (
      <Lock className="h-4 w-4" />
    ) : state === "error" ? (
      <AlertTriangle className="h-4 w-4" />
    ) : (
      <CheckCircle2 className="h-4 w-4" />
    );

  return (
    <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
      {icon}
      <span>{message ?? "Analyzing text."}</span>
    </div>
  );
}

function initialOptionsForConfig(config: TextToolConfig): TextToolOptions {
  const options = { ...defaultOptions };
  for (const option of config.options ?? []) {
    options[option.kind] = option.defaultValue as never;
  }
  return options;
}

function isAcceptedTextFile(file: File) {
  const lowerName = file.name.toLocaleLowerCase("en-US");
  const hasAcceptedExtension = ACCEPTED_TEXT_FILE_EXTENSIONS.some((extension) =>
    lowerName.endsWith(extension)
  );
  if (hasAcceptedExtension) return true;

  const type = file.type.toLocaleLowerCase("en-US");
  return (
    type.startsWith("text/") ||
    type === "application/json" ||
    type.endsWith("+json") ||
    type === "application/xml" ||
    type.endsWith("+xml") ||
    type === "application/xhtml+xml"
  );
}

function clearFileInput(ref: React.RefObject<HTMLInputElement | null>) {
  if (ref.current) ref.current.value = "";
}
