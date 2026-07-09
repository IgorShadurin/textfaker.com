"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  convertSrtToVtt,
  srtToVttAcceptValue,
  srtToVttToolSlug,
  type SrtToVttConversion,
} from "@/lib/srt-to-vtt-converter";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  UploadCloud,
} from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";

type ToolState = "error" | "idle" | "locked" | "ready" | "working";

export function SrtToVttConverterTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ToolState>("idle");
  const [inputText, setInputText] = useState("");
  const [fileName, setFileName] = useState("subtitles.srt");
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<SrtToVttConversion | null>(null);
  const [copied, setCopied] = useState(false);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(srtToVttToolSlug);

  const resetTool = useCallback(() => {
    setInputText("");
    setFileName("subtitles.srt");
    setMessage(null);
    setResult(null);
    setCopied(false);
    setState("idle");
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const readFile = useCallback(async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setState("error");
      setMessage("Choose an SRT file up to 2 MB for local text conversion.");
      return;
    }
    const text = await file.text();
    setInputText(text);
    setFileName(file.name);
    setMessage(`Loaded ${file.name}. Review or edit the text, then convert.`);
    setResult(null);
    setCopied(false);
    setState("idle");
  }, []);

  const convert = useCallback(async () => {
    setPaymentNotice(null);
    setCopied(false);
    setResult(null);
    setMessage(null);
    setState("working");

    let nextResult: SrtToVttConversion;
    try {
      nextResult = convertSrtToVtt(inputText, fileName);
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "This SRT text could not be converted."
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
      setMessage("SRT to VTT result is ready. Sign in to view it.");
      setShowLoginRequiredModal(true);
      return;
    }
    if (accessSnapshot.access === "needs_payment") {
      setState("locked");
      setMessage("SRT to VTT result is ready. Upgrade to keep converting.");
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
  }, [
    fetchToolAccessStatus,
    fileName,
    inputText,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
  ]);

  const copyResult = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const downloadResult = () => {
    if (!result) return;
    const blob = new Blob([result.output], { type: "text/vtt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = result.downloadName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border bg-background p-4 md:p-5">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Paste SRT subtitles</h2>
        </div>
        <textarea
          value={inputText}
          onChange={(event) => {
            setInputText(event.target.value);
            setResult(null);
            setMessage(null);
            setState("idle");
          }}
          placeholder={`1
00:00:01,500 --> 00:00:03,000
Hello world.`}
          className="mt-4 min-h-72 w-full resize-y rounded-lg border bg-background p-4 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          spellCheck={false}
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={convert}
            disabled={state === "working" || inputText.trim().length === 0}
          >
            {state === "working" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="mr-2 h-4 w-4" />
            )}
            Convert to VTT
          </Button>
          <Button type="button" variant="outline" onClick={resetTool}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </section>

      <ToolUploadDropZone
        accept={srtToVttAcceptValue}
        ariaLabel="Choose an SRT subtitle file"
        className="min-h-52"
        inputRef={inputRef}
        onFiles={readFile}
      >
        <UploadCloud className="mb-4 h-10 w-10 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Choose an SRT file</h2>
        <p className="mt-2 max-w-lg text-muted-foreground">
          Optional file input. The text is read locally and placed in the editor
          above before conversion.
        </p>
        <Button type="button" variant="outline" className="mt-5">
          <FileText className="mr-2 h-4 w-4" />
          Select .srt file
        </Button>
      </ToolUploadDropZone>

      {(state === "error" || state === "locked") && message && (
        <StatusCard
          icon={
            state === "locked" ? (
              <Lock className="h-6 w-6" />
            ) : (
              <AlertTriangle className="h-6 w-6" />
            )
          }
          title={state === "locked" ? "Result locked" : "Conversion failed"}
          text={message}
        />
      )}

      {message && state === "idle" && (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          {message}
        </div>
      )}

      {result && (
        <section className="space-y-4">
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-emerald-950">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="text-xl font-semibold">WebVTT file ready</h2>
                  <p className="mt-2 text-emerald-900">{result.summary}</p>
                  <p className="mt-1 text-sm text-emerald-800">
                    {result.cueCount} cues, duration {result.durationLabel},
                    output {result.downloadName}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={copyResult}>
                  <Copy className="mr-2 h-4 w-4" />
                  {copied ? "Copied" : "Copy result"}
                </Button>
                <Button type="button" onClick={downloadResult}>
                  <Download className="mr-2 h-4 w-4" />
                  Download VTT
                </Button>
              </div>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
              <h3 className="font-semibold">Warnings</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {result.warnings.map((warning, index) => (
                  <li key={`${warning.id}-${index}`}>{warning.message}</li>
                ))}
              </ul>
            </div>
          )}

          <textarea
            value={result.output}
            readOnly
            className="min-h-96 w-full resize-y rounded-lg border bg-background p-4 font-mono text-sm outline-none"
            spellCheck={false}
          />
        </section>
      )}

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
    </div>
  );
}

function StatusCard({
  icon,
  text,
  title,
}: {
  icon: ReactNode;
  text: string;
  title: string;
}) {
  return (
    <div className="rounded-lg border bg-background p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-muted-foreground">{icon}</div>
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-2 text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
}
