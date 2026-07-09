"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  audioEditorAcceptValue,
  calculatePeakAmplitude,
  calculatePeakNormalizeGain,
  clampAudioTrimRange,
  createWaveformPeaks,
  dbFromGain,
  detectNonSilentRange,
  encodeWavFromAudioBuffer,
  formatAudioTime,
  gainFromDb,
  getAudioDurationSec,
  getAudioOutputFileName,
  isSupportedAudioFile,
  parseAudioTime,
  type AudioTrimRange,
  type SilenceDetectionResult,
} from "@/lib/audio-editor";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  Pause,
  Play,
  RefreshCcw,
  UploadCloud,
  Volume2,
} from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type AudioEditorMode = "normalize" | "silence" | "trim" | "volume";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type LoadedAudio = {
  buffer: AudioBuffer;
  fileName: string;
  fileSize: number;
};

type ExportSummary = {
  durationSec: number;
  fileName: string;
  gainDb: number;
  title: string;
};

type AudioToolCopy = {
  defaultMessage: string;
  downloadLabel: string;
  exportSuffix: string;
  heading: string;
  loadedMessage: string;
  slug: string;
  title: string;
};

const maxAudioBytes = 100 * 1024 * 1024;
const defaultBars = 180;

const copyByMode: Record<AudioEditorMode, AudioToolCopy> = {
  normalize: {
    defaultMessage: "Choose audio to normalize peak level.",
    downloadLabel: "Download normalized WAV",
    exportSuffix: "normalized",
    heading: "Choose MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio.",
    loadedMessage:
      "Audio loaded. Choose a target peak, preview, or download WAV.",
    slug: "audio-loudness-normalizer",
    title: "Peak normalize audio",
  },
  silence: {
    defaultMessage: "Choose audio to remove leading and trailing silence.",
    downloadLabel: "Download silence-trimmed WAV",
    exportSuffix: "silence-trimmed",
    heading: "Choose MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio.",
    loadedMessage:
      "Audio loaded. Adjust the silence threshold, preview, or download WAV.",
    slug: "silence-trimmer",
    title: "Trim silence",
  },
  trim: {
    defaultMessage: "Choose audio to trim.",
    downloadLabel: "Download trimmed WAV",
    exportSuffix: "trimmed",
    heading: "Choose MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio.",
    loadedMessage: "Audio loaded. Set start and end, preview, or download WAV.",
    slug: "audio-trimmer",
    title: "Trim audio",
  },
  volume: {
    defaultMessage: "Choose audio to change volume.",
    downloadLabel: "Download volume-adjusted WAV",
    exportSuffix: "volume-adjusted",
    heading: "Choose MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio.",
    loadedMessage: "Audio loaded. Set gain, preview, or download WAV.",
    slug: "audio-volume-booster",
    title: "Change audio volume",
  },
};

export function AudioEditorTool({ mode }: { mode: AudioEditorMode }) {
  const copy = copyByMode[mode];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const [loadedAudio, setLoadedAudio] = useState<LoadedAudio | null>(null);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [gainDb, setGainDb] = useState(3);
  const [targetPeakDb, setTargetPeakDb] = useState(-1);
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-45);
  const [silenceResult, setSilenceResult] =
    useState<SilenceDetectionResult | null>(null);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(copy.defaultMessage);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [exportAccessGranted, setExportAccessGranted] = useState(false);
  const [exportSummary, setExportSummary] = useState<ExportSummary | null>(
    null
  );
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
  } = useToolAccess(copy.slug);

  const durationSec = loadedAudio ? getAudioDurationSec(loadedAudio.buffer) : 0;
  const effectiveRange = useMemo<AudioTrimRange>(() => {
    if (!loadedAudio) return { endSec: 0, startSec: 0 };
    if (mode === "trim" || mode === "silence") {
      return clampAudioTrimRange({ endSec, startSec }, durationSec);
    }
    return { endSec: durationSec, startSec: 0 };
  }, [durationSec, endSec, loadedAudio, mode, startSec]);
  const currentPeak = useMemo(() => {
    if (!loadedAudio) return 0;
    return calculatePeakAmplitude(loadedAudio.buffer);
  }, [loadedAudio]);
  const normalizeGain = useMemo(() => {
    if (!loadedAudio) return 1;
    return calculatePeakNormalizeGain(loadedAudio.buffer, targetPeakDb);
  }, [loadedAudio, targetPeakDb]);
  const exportGain = getExportGain({
    gainDb,
    mode,
    normalizeGain,
  });
  const exportGainDb = dbFromGain(exportGain);
  const isBusy =
    toolState === "loading" || isCreatingCheckoutSession || isProcessingPayment;
  const canExport =
    Boolean(loadedAudio) && effectiveRange.endSec > effectiveRange.startSec;

  const stopPreview = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        // Already stopped.
      }
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    setIsPreviewing(false);
  }, []);

  useEffect(() => {
    return () => {
      stopPreview();
      void playbackContextRef.current?.close();
      playbackContextRef.current = null;
    };
  }, [stopPreview]);

  useEffect(() => {
    if (!loadedAudio || mode !== "silence") return;

    const detected = detectNonSilentRange(
      loadedAudio.buffer,
      silenceThresholdDb,
      0.05
    );
    setSilenceResult(detected);
    setStartSec(detected.startSec);
    setEndSec(detected.endSec);
  }, [loadedAudio, mode, silenceThresholdDb]);

  const resetTool = useCallback(() => {
    stopPreview();
    setLoadedAudio(null);
    setWaveformPeaks([]);
    setStartSec(0);
    setEndSec(0);
    setGainDb(3);
    setTargetPeakDb(-1);
    setSilenceThresholdDb(-45);
    setSilenceResult(null);
    setToolState("idle");
    setMessage(copy.defaultMessage);
    setExportAccessGranted(false);
    setExportSummary(null);
    setPaymentNotice(null);
    if (inputRef.current) inputRef.current.value = "";
  }, [copy.defaultMessage, setPaymentNotice, stopPreview]);

  const handleFiles = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;

    stopPreview();
    setPaymentNotice(null);
    setExportSummary(null);
    setExportAccessGranted(false);

    if (!isSupportedAudioFile(file)) {
      setToolState("error");
      setMessage(
        `${file.name} is not supported here. Choose an MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio file.`
      );
      return;
    }

    if (file.size > maxAudioBytes) {
      setToolState("error");
      setMessage("Choose an audio file up to 100 MB.");
      return;
    }

    setToolState("loading");
    setMessage("Loading audio...");

    try {
      const audioContext = createAudioContext();
      const arrayBuffer = await file.arrayBuffer();
      const buffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
      await audioContext.close();
      const duration = getAudioDurationSec(buffer);
      const initialEnd = mode === "trim" ? Math.min(duration, 10) : duration;

      setLoadedAudio({
        buffer,
        fileName: file.name,
        fileSize: file.size,
      });
      setWaveformPeaks(createWaveformPeaks(buffer, defaultBars));
      setStartSec(0);
      setEndSec(initialEnd);
      setToolState("ready");
      setMessage(copy.loadedMessage);
    } catch {
      setLoadedAudio(null);
      setWaveformPeaks([]);
      setToolState("error");
      setMessage(
        "That audio file could not be decoded in this browser. Try MP3, WAV, M4A, AAC, OGG, FLAC, or WebM audio."
      );
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const ensureExportAccess = async () => {
    if (exportAccessGranted) return true;

    const accessSnapshot = await fetchToolAccessStatus();
    if (!accessSnapshot) {
      setToolState("error");
      setMessage("Failed to check tool access. Please try again.");
      return false;
    }
    if (accessSnapshot.access === "needs_login") {
      setToolState("locked");
      setMessage("Audio is ready. Sign in to download the output.");
      setShowLoginRequiredModal(true);
      return false;
    }
    if (accessSnapshot.access === "needs_payment") {
      setToolState("locked");
      setMessage("Audio is ready. Upgrade to keep downloading.");
      setShowPaymentRequiredModal(true);
      return false;
    }

    const recordedUse = await recordToolUse();
    if (!recordedUse) {
      setToolState("error");
      setMessage("Failed to record this tool use. Please try again.");
      return false;
    }

    setExportAccessGranted(true);
    return true;
  };

  const handlePreview = async () => {
    if (!loadedAudio) {
      setToolState("error");
      setMessage("Choose an audio file first.");
      return;
    }

    if (isPreviewing) {
      stopPreview();
      return;
    }

    stopPreview();

    try {
      const playbackContext =
        playbackContextRef.current ?? createAudioContext();
      playbackContextRef.current = playbackContext;
      if (playbackContext.state === "suspended") {
        await playbackContext.resume();
      }

      const source = playbackContext.createBufferSource();
      const gainNode = playbackContext.createGain();
      source.buffer = loadedAudio.buffer;
      gainNode.gain.value = exportGain;
      source.connect(gainNode);
      gainNode.connect(playbackContext.destination);
      source.onended = () => {
        source.disconnect();
        gainNode.disconnect();
        sourceRef.current = null;
        setIsPreviewing(false);
      };
      sourceRef.current = source;
      setIsPreviewing(true);
      source.start(
        0,
        effectiveRange.startSec,
        effectiveRange.endSec - effectiveRange.startSec
      );
    } catch {
      setToolState("error");
      setMessage("Could not play the preview in this browser.");
      setIsPreviewing(false);
    }
  };

  const handleDownload = async () => {
    if (!loadedAudio) {
      setToolState("error");
      setMessage("Choose an audio file first.");
      return;
    }
    if (!canExport) {
      setToolState("error");
      setMessage("Choose a range longer than 0 seconds.");
      return;
    }
    if (!(await ensureExportAccess())) return;

    stopPreview();
    setToolState("loading");
    setMessage("Preparing WAV...");

    try {
      const bytes = encodeWavFromAudioBuffer(loadedAudio.buffer, {
        endSec: effectiveRange.endSec,
        gain: exportGain,
        startSec: effectiveRange.startSec,
      });
      const fileName = getAudioOutputFileName(
        loadedAudio.fileName,
        copy.exportSuffix
      );
      downloadBlob(new Blob([bytes], { type: "audio/wav" }), fileName);
      setExportSummary({
        durationSec: effectiveRange.endSec - effectiveRange.startSec,
        fileName,
        gainDb: exportGainDb,
        title: copy.downloadLabel.replace(/^Download /, ""),
      });
      setToolState("ready");
      setMessage(`Downloaded ${fileName}.`);
    } catch {
      setToolState("error");
      setMessage("Could not export the edited audio.");
    }
  };

  const updateRange = (range: AudioTrimRange) => {
    const next = clampAudioTrimRange(range, durationSec);
    setStartSec(next.startSec);
    setEndSec(next.endSec);
    setExportSummary(null);
  };

  return (
    <>
      <div className="space-y-5">
        <ToolUploadDropZone
          accept={audioEditorAcceptValue}
          ariaLabel={`${copy.title}: choose or drop an audio file`}
          className="min-h-52 w-full"
          disabled={isBusy}
          inputRef={inputRef}
          onFiles={handleFiles}
        >
          <div className="flex max-w-xl flex-col items-center gap-3">
            <div className="rounded-full bg-background p-4 shadow-sm">
              <UploadCloud className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-lg font-semibold">{copy.title}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {copy.heading}
              </p>
            </div>
          </div>
        </ToolUploadDropZone>

        {loadedAudio ? (
          <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {loadedAudio.fileName}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatAudioTime(durationSec)} total,{" "}
                  {formatFileSize(loadedAudio.fileSize)}
                </p>
              </div>
              <div className="rounded-md border bg-background px-3 py-2 text-sm">
                <span className="text-muted-foreground">Output length </span>
                <span className="font-medium">
                  {formatAudioTime(
                    effectiveRange.endSec - effectiveRange.startSec
                  )}
                </span>
              </div>
            </div>

            <AudioWaveform
              durationSec={durationSec}
              endFraction={
                durationSec > 0 ? effectiveRange.endSec / durationSec : 0
              }
              peaks={waveformPeaks}
              startFraction={
                durationSec > 0 ? effectiveRange.startSec / durationSec : 0
              }
            />

            {mode === "trim" ? (
              <RangeControls
                durationSec={durationSec}
                endSec={effectiveRange.endSec}
                onChange={updateRange}
                startSec={effectiveRange.startSec}
              />
            ) : null}

            {mode === "silence" ? (
              <SilenceControls
                detection={silenceResult}
                durationSec={durationSec}
                endSec={effectiveRange.endSec}
                onRangeChange={updateRange}
                onThresholdChange={(value) => {
                  setSilenceThresholdDb(value);
                  setExportSummary(null);
                }}
                startSec={effectiveRange.startSec}
                thresholdDb={silenceThresholdDb}
              />
            ) : null}

            {mode === "volume" ? (
              <VolumeControls
                gainDb={gainDb}
                onChange={(value) => {
                  setGainDb(value);
                  setExportSummary(null);
                }}
              />
            ) : null}

            {mode === "normalize" ? (
              <NormalizeControls
                currentPeak={currentPeak}
                normalizeGain={normalizeGain}
                onChange={(value) => {
                  setTargetPeakDb(value);
                  setExportSummary(null);
                }}
                targetPeakDb={targetPeakDb}
              />
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handlePreview}
                disabled={isBusy || !canExport}
              >
                {isPreviewing ? (
                  <Pause className="mr-2 h-4 w-4" />
                ) : (
                  <Play className="mr-2 h-4 w-4" />
                )}
                {isPreviewing ? "Stop preview" : "Preview"}
              </Button>
              <Button type="button" onClick={handleDownload} disabled={isBusy}>
                {toolState === "loading" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                {copy.downloadLabel}
              </Button>
              <Button type="button" variant="ghost" onClick={resetTool}>
                <RefreshCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            </div>
          </div>
        ) : null}

        <StatusMessage
          message={paymentNotice?.text ?? message}
          state={toolState}
        />

        {exportSummary ? <ExportSummaryCard summary={exportSummary} /> : null}
      </div>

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

function RangeControls({
  durationSec,
  endSec,
  onChange,
  startSec,
}: {
  durationSec: number;
  endSec: number;
  onChange: (range: AudioTrimRange) => void;
  startSec: number;
}) {
  const step = durationSec > 600 ? 0.1 : 0.01;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <TimeField
          durationSec={durationSec}
          label="Start"
          onChange={(value) => onChange({ endSec, startSec: value })}
          valueSec={startSec}
        />
        <TimeField
          durationSec={durationSec}
          label="End"
          onChange={(value) => onChange({ endSec: value, startSec })}
          valueSec={endSec}
        />
      </div>

      <div className="space-y-3 rounded-md border bg-background p-3">
        <SliderRow
          label="Start"
          max={durationSec}
          min={0}
          onChange={(value) => onChange({ endSec, startSec: value })}
          step={step}
          value={startSec}
        />
        <SliderRow
          label="End"
          max={durationSec}
          min={0}
          onChange={(value) => onChange({ endSec: value, startSec })}
          step={step}
          value={endSec}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange({ endSec: durationSec, startSec: 0 })}
        >
          Full file
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({ endSec: Math.min(durationSec, 10), startSec: 0 })
          }
        >
          First 10 seconds
        </Button>
      </div>
    </div>
  );
}

function SilenceControls({
  detection,
  durationSec,
  endSec,
  onRangeChange,
  onThresholdChange,
  startSec,
  thresholdDb,
}: {
  detection: SilenceDetectionResult | null;
  durationSec: number;
  endSec: number;
  onRangeChange: (range: AudioTrimRange) => void;
  onThresholdChange: (value: number) => void;
  startSec: number;
  thresholdDb: number;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-background p-3">
        <SliderRow
          label={`Silence threshold ${thresholdDb} dB`}
          max={-20}
          min={-70}
          onChange={onThresholdChange}
          step={1}
          value={thresholdDb}
        />
        <p className="mt-2 text-sm text-muted-foreground">
          {detection?.foundAudio
            ? `Removing ${formatAudioTime(
                detection.removedStartSec
              )} at the start and ${formatAudioTime(
                detection.removedEndSec
              )} at the end.`
            : "No clear non-silent section was found. The full file is selected."}
        </p>
      </div>
      <RangeControls
        durationSec={durationSec}
        endSec={endSec}
        onChange={onRangeChange}
        startSec={startSec}
      />
    </div>
  );
}

function VolumeControls({
  gainDb,
  onChange,
}: {
  gainDb: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rounded-md border bg-background p-3">
      <SliderRow
        label={`Gain ${gainDb > 0 ? "+" : ""}${gainDb} dB`}
        max={12}
        min={-24}
        onChange={onChange}
        step={0.5}
        value={gainDb}
      />
      <p className="mt-2 text-sm text-muted-foreground">
        {gainDb === 0
          ? "Output keeps the original level."
          : `Output gain is ${gainFromDb(gainDb).toFixed(2)}x.`}
      </p>
    </div>
  );
}

function NormalizeControls({
  currentPeak,
  normalizeGain,
  onChange,
  targetPeakDb,
}: {
  currentPeak: number;
  normalizeGain: number;
  onChange: (value: number) => void;
  targetPeakDb: number;
}) {
  const currentPeakDb = currentPeak > 0 ? dbFromGain(currentPeak) : -Infinity;

  return (
    <div className="rounded-md border bg-background p-3">
      <SliderRow
        label={`Target peak ${targetPeakDb} dB`}
        max={0}
        min={-12}
        onChange={onChange}
        step={0.5}
        value={targetPeakDb}
      />
      <p className="mt-2 text-sm text-muted-foreground">
        Current peak{" "}
        {Number.isFinite(currentPeakDb)
          ? `${currentPeakDb.toFixed(1)} dB`
          : "not detected"}
        , output gain {dbFromGain(normalizeGain).toFixed(1)} dB.
      </p>
    </div>
  );
}

function TimeField({
  durationSec,
  label,
  onChange,
  valueSec,
}: {
  durationSec: number;
  label: string;
  onChange: (value: number) => void;
  valueSec: number;
}) {
  const [draft, setDraft] = useState(formatAudioTime(valueSec));

  useEffect(() => {
    setDraft(formatAudioTime(valueSec));
  }, [valueSec]);

  const commit = () => {
    const parsed = parseAudioTime(draft);
    if (parsed === null) {
      setDraft(formatAudioTime(valueSec));
      return;
    }
    onChange(Math.min(durationSec, Math.max(0, parsed)));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  };

  return (
    <label className="space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      <input
        value={draft}
        onBlur={commit}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          setDraft(event.target.value)
        }
        onKeyDown={handleKeyDown}
        inputMode="decimal"
        className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}

function SliderRow({
  label,
  max,
  min,
  onChange,
  step,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  value: number;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-foreground"
      />
    </label>
  );
}

function AudioWaveform({
  durationSec,
  endFraction,
  peaks,
  startFraction,
}: {
  durationSec: number;
  endFraction: number;
  peaks: number[];
  startFraction: number;
}) {
  const width = Math.max(1, peaks.length);
  const height = 72;
  const startIndex = Math.floor(startFraction * width);
  const endIndex = Math.ceil(endFraction * width);

  return (
    <div className="rounded-md border bg-background p-3">
      <svg
        aria-label="Audio waveform"
        className="h-24 w-full"
        preserveAspectRatio="none"
        viewBox={`0 0 ${width} ${height}`}
      >
        {peaks.map((peak, index) => {
          const barHeight = Math.max(2, peak * (height - 8));
          const selected = index >= startIndex && index <= endIndex;
          return (
            <rect
              key={index}
              x={index}
              y={(height - barHeight) / 2}
              width={0.72}
              height={barHeight}
              rx={0.25}
              className={cn(
                selected ? "text-foreground" : "text-muted-foreground/30"
              )}
              fill="currentColor"
            />
          );
        })}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>0:00.000</span>
        <span>{formatAudioTime(durationSec)}</span>
      </div>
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
  if (!message) return null;

  const isError = state === "error" || state === "locked";

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border p-3 text-sm",
        isError
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      )}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      )}
      <p>{message}</p>
    </div>
  );
}

function ExportSummaryCard({ summary }: { summary: ExportSummary }) {
  return (
    <div className="rounded-lg border bg-muted/15 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-background p-2">
          <Volume2 className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{summary.title}</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">File</dt>
              <dd className="truncate font-medium">{summary.fileName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Duration</dt>
              <dd className="font-medium">
                {formatAudioTime(summary.durationSec)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Gain</dt>
              <dd className="font-medium">
                {Number.isFinite(summary.gainDb)
                  ? `${summary.gainDb.toFixed(1)} dB`
                  : "No change"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

function createAudioContext() {
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextClass) {
    throw new Error("This browser does not support local audio editing.");
  }

  return new AudioContextClass();
}

function getExportGain({
  gainDb,
  mode,
  normalizeGain,
}: {
  gainDb: number;
  mode: AudioEditorMode;
  normalizeGain: number;
}) {
  if (mode === "volume") return gainFromDb(gainDb);
  if (mode === "normalize") return normalizeGain;
  return 1;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
