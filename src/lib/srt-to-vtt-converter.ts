export type SrtToVttWarning = {
  cueIndex?: number;
  id: string;
  message: string;
};

export type SrtCue = {
  cueIndex: number;
  endMs: number;
  endTimestamp: string;
  rawIndex?: string;
  settings: string;
  startMs: number;
  startTimestamp: string;
  text: string[];
};

export type SrtToVttConversion = {
  copyText: string;
  cueCount: number;
  downloadName: string;
  durationLabel: string;
  inputLineCount: number;
  output: string;
  status: "pass" | "warn";
  summary: string;
  warnings: SrtToVttWarning[];
};

export const srtToVttToolSlug = "srt-to-vtt-converter";
export const srtToVttAcceptValue = "text/plain,.srt,application/x-subrip";
export const srtToVttMaxCharacters = 1_000_000;

const srtTimestampPattern =
  /^(\d{1,2}):([0-5]\d):([0-5]\d),(\d{1,3})\s*-->\s*(\d{1,2}):([0-5]\d):([0-5]\d),(\d{1,3})(.*)$/;

export function convertSrtToVtt(
  input: string,
  fileName = "subtitles.srt"
): SrtToVttConversion {
  const normalized = normalizeLineEndings(input).trim();
  if (!normalized) {
    throw new Error("Paste SRT text or choose a non-empty .srt file.");
  }
  if (normalized.length > srtToVttMaxCharacters) {
    throw new Error("Choose subtitle text under 1,000,000 characters.");
  }

  const warnings: SrtToVttWarning[] = [];
  const cues = parseSrtCues(normalized, warnings);
  if (cues.length === 0) {
    throw new Error("No valid SRT cues were found.");
  }

  const orderedCues = [...cues].sort((left, right) => {
    if (left.startMs !== right.startMs) return left.startMs - right.startMs;
    return left.cueIndex - right.cueIndex;
  });
  for (let index = 1; index < orderedCues.length; index += 1) {
    const previous = orderedCues[index - 1];
    const current = orderedCues[index];
    if (previous.endMs > current.startMs) {
      warnings.push({
        cueIndex: current.cueIndex,
        id: "overlap",
        message: `Cue ${current.cueIndex} starts before cue ${previous.cueIndex} ends.`,
      });
    }
  }

  const output = [
    "WEBVTT",
    "",
    ...orderedCues.flatMap((cue) => [
      `${cue.startTimestamp} --> ${cue.endTimestamp}${cue.settings}`,
      ...cue.text,
      "",
    ]),
  ].join("\n");
  const lastCue = orderedCues[orderedCues.length - 1];
  const result: SrtToVttConversion = {
    copyText: "",
    cueCount: orderedCues.length,
    downloadName: createVttDownloadName(fileName),
    durationLabel: formatMilliseconds(lastCue.endMs),
    inputLineCount: normalized.split("\n").length,
    output,
    status: warnings.length > 0 ? "warn" : "pass",
    summary:
      warnings.length > 0
        ? `Converted ${orderedCues.length} cue${
            orderedCues.length === 1 ? "" : "s"
          } with ${warnings.length} warning${warnings.length === 1 ? "" : "s"}.`
        : `Converted ${orderedCues.length} cue${
            orderedCues.length === 1 ? "" : "s"
          } to WebVTT.`,
    warnings,
  };
  result.copyText = buildSrtToVttCopyText(result);
  return result;
}

export function parseSrtCues(
  input: string,
  warnings: SrtToVttWarning[] = []
): SrtCue[] {
  const blocks = normalizeLineEndings(input)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  const cues: SrtCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trimEnd());
    const firstLine = lines[0]?.trim() ?? "";
    const timestampLineIndex = srtTimestampPattern.test(firstLine) ? 0 : 1;
    const timestampLine = lines[timestampLineIndex]?.trim() ?? "";
    const match = timestampLine.match(srtTimestampPattern);

    if (!match) {
      warnings.push({
        id: "invalid-block",
        message: `Skipped an SRT block without a valid timestamp: ${firstLine.slice(
          0,
          40
        )}`,
      });
      continue;
    }

    const startMs = timestampPartsToMs(match[1], match[2], match[3], match[4]);
    const endMs = timestampPartsToMs(match[5], match[6], match[7], match[8]);
    const cueIndex = cues.length + 1;
    const rawIndex =
      timestampLineIndex === 1 && /^\d+$/.test(firstLine)
        ? firstLine
        : undefined;
    const text = lines.slice(timestampLineIndex + 1);

    if (endMs <= startMs) {
      warnings.push({
        cueIndex,
        id: "non-positive-duration",
        message: `Cue ${cueIndex} ends at or before its start time.`,
      });
    }
    if (text.length === 0 || text.every((line) => line.trim() === "")) {
      warnings.push({
        cueIndex,
        id: "empty-text",
        message: `Cue ${cueIndex} has no subtitle text.`,
      });
    }

    cues.push({
      cueIndex,
      endMs,
      endTimestamp: formatVttTimestamp(endMs),
      rawIndex,
      settings: normalizeCueSettings(match[9] ?? ""),
      startMs,
      startTimestamp: formatVttTimestamp(startMs),
      text,
    });
  }

  return cues;
}

export function createVttDownloadName(fileName: string) {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `${base || "subtitles"}.vtt`;
}

export function buildSrtToVttCopyText(result: SrtToVttConversion) {
  const warningLines =
    result.warnings.length > 0
      ? [
          "Warnings:",
          ...result.warnings.map((warning) => `- ${warning.message}`),
        ]
      : ["Warnings: none"];
  return [
    "SRT to VTT Converter",
    result.summary,
    `Cue count: ${result.cueCount}`,
    `Duration: ${result.durationLabel}`,
    `Download name: ${result.downloadName}`,
    ...warningLines,
    "",
    result.output,
  ].join("\n");
}

export function normalizeLineEndings(input: string) {
  return input.replace(/\r\n?/g, "\n");
}

function timestampPartsToMs(
  hours: string,
  minutes: string,
  seconds: string,
  milliseconds: string
) {
  return (
    Number(hours) * 3_600_000 +
    Number(minutes) * 60_000 +
    Number(seconds) * 1000 +
    Number(milliseconds.padEnd(3, "0").slice(0, 3))
  );
}

function formatVttTimestamp(milliseconds: number) {
  const hours = Math.floor(milliseconds / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  const seconds = Math.floor((milliseconds % 60_000) / 1000);
  const ms = Math.floor(milliseconds % 1000);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${String(ms).padStart(
    3,
    "0"
  )}`;
}

function formatMilliseconds(milliseconds: number) {
  const hours = Math.floor(milliseconds / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  const seconds = Math.floor((milliseconds % 60_000) / 1000);
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function normalizeCueSettings(settings: string) {
  const trimmed = settings.trim();
  return trimmed ? ` ${trimmed}` : "";
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}
