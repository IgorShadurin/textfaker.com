export type AudioBufferLike = {
  duration?: number;
  getChannelData: (channel: number) => Float32Array;
  length: number;
  numberOfChannels: number;
  sampleRate: number;
};

export type AudioTrimRange = {
  endSec: number;
  startSec: number;
};

export type SilenceDetectionResult = AudioTrimRange & {
  foundAudio: boolean;
  removedEndSec: number;
  removedStartSec: number;
};

export const audioEditorAcceptValue = [
  ".mp3",
  ".wav",
  ".m4a",
  ".aac",
  ".ogg",
  ".oga",
  ".flac",
  ".webm",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/flac",
  "audio/webm",
].join(",");

const supportedAudioExtensions = new Set([
  "aac",
  "flac",
  "m4a",
  "mp3",
  "oga",
  "ogg",
  "wav",
  "webm",
]);

const supportedAudioMimeTypes = new Set([
  "audio/aac",
  "audio/flac",
  "audio/mp3",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/wave",
  "audio/webm",
  "audio/x-flac",
  "audio/x-m4a",
  "audio/x-wav",
]);

const minimumAudioDurationSec = 0.01;

export function isSupportedAudioFile(file: Pick<File, "name" | "type">) {
  if (supportedAudioMimeTypes.has(file.type.toLowerCase())) return true;

  const extension = getFileExtension(file.name);
  return extension ? supportedAudioExtensions.has(extension) : false;
}

export function getAudioOutputFileName(fileName: string, suffix: string) {
  const cleanSuffix = suffix.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const baseName = fileName.replace(/\.[^.]+$/, "").trim() || "audio";
  return `${baseName}-${cleanSuffix}.wav`;
}

export function getAudioDurationSec(buffer: AudioBufferLike) {
  return buffer.duration ?? buffer.length / buffer.sampleRate;
}

export function clampAudioTrimRange(
  range: AudioTrimRange,
  durationSec: number
): AudioTrimRange {
  const duration = Math.max(0, durationSec);
  if (duration <= minimumAudioDurationSec) {
    return { endSec: duration, startSec: 0 };
  }

  const startSec = clamp(range.startSec, 0, duration - minimumAudioDurationSec);
  const endSec = clamp(
    range.endSec,
    startSec + minimumAudioDurationSec,
    duration
  );

  return {
    endSec: roundSeconds(endSec),
    startSec: roundSeconds(startSec),
  };
}

export function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00.000";

  const wholeSeconds = Math.floor(seconds);
  const milliseconds = Math.round((seconds - wholeSeconds) * 1000);
  const normalizedWholeSeconds =
    milliseconds === 1000 ? wholeSeconds + 1 : wholeSeconds;
  const normalizedMilliseconds = milliseconds === 1000 ? 0 : milliseconds;
  const hours = Math.floor(normalizedWholeSeconds / 3600);
  const minutes = Math.floor((normalizedWholeSeconds % 3600) / 60);
  const secs = normalizedWholeSeconds % 60;
  const ms = String(normalizedMilliseconds).padStart(3, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      secs
    ).padStart(2, "0")}.${ms}`;
  }

  return `${minutes}:${String(secs).padStart(2, "0")}.${ms}`;
}

export function parseAudioTime(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const parts = trimmed.split(":");
  if (parts.length > 3) return null;

  const numbers = parts.map((part) => Number(part));
  if (numbers.some((number) => !Number.isFinite(number) || number < 0)) {
    return null;
  }

  if (numbers.length === 1) return numbers[0]!;
  if (numbers.length === 2) {
    return numbers[0]! * 60 + numbers[1]!;
  }

  return numbers[0]! * 3600 + numbers[1]! * 60 + numbers[2]!;
}

export function createWaveformPeaks(
  buffer: AudioBufferLike,
  barCount = 160
): number[] {
  const bars = Math.max(1, Math.floor(barCount));
  const samplesPerBar = Math.max(1, Math.floor(buffer.length / bars));
  const peaks: number[] = [];

  for (let barIndex = 0; barIndex < bars; barIndex += 1) {
    const start = barIndex * samplesPerBar;
    const end =
      barIndex === bars - 1
        ? buffer.length
        : Math.min(buffer.length, start + samplesPerBar);
    let peak = 0;

    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = start; index < end; index += 1) {
        peak = Math.max(peak, Math.abs(data[index] ?? 0));
      }
    }

    peaks.push(clamp(peak, 0, 1));
  }

  const maxPeak = Math.max(...peaks, 0);
  if (maxPeak <= 0) return peaks.map(() => 0);

  return peaks.map((peak) => roundNumber(peak / maxPeak, 4));
}

export function detectNonSilentRange(
  buffer: AudioBufferLike,
  thresholdDb = -45,
  paddingSec = 0.05
): SilenceDetectionResult {
  const threshold = dbToAmplitude(thresholdDb);
  const paddingFrames = Math.max(0, Math.round(paddingSec * buffer.sampleRate));
  let firstAudibleFrame = -1;
  let lastAudibleFrame = -1;

  for (let frame = 0; frame < buffer.length; frame += 1) {
    if (frameIsAboveThreshold(buffer, frame, threshold)) {
      firstAudibleFrame = frame;
      break;
    }
  }

  for (let frame = buffer.length - 1; frame >= 0; frame -= 1) {
    if (frameIsAboveThreshold(buffer, frame, threshold)) {
      lastAudibleFrame = frame;
      break;
    }
  }

  const durationSec = getAudioDurationSec(buffer);
  if (firstAudibleFrame === -1 || lastAudibleFrame === -1) {
    return {
      endSec: durationSec,
      foundAudio: false,
      removedEndSec: 0,
      removedStartSec: 0,
      startSec: 0,
    };
  }

  const startFrame = Math.max(0, firstAudibleFrame - paddingFrames);
  const endFrame = Math.min(
    buffer.length,
    lastAudibleFrame + paddingFrames + 1
  );
  const range = clampAudioTrimRange(
    {
      endSec: endFrame / buffer.sampleRate,
      startSec: startFrame / buffer.sampleRate,
    },
    durationSec
  );

  return {
    ...range,
    foundAudio: true,
    removedEndSec: roundSeconds(durationSec - range.endSec),
    removedStartSec: roundSeconds(range.startSec),
  };
}

export function calculatePeakAmplitude(
  buffer: AudioBufferLike,
  range: AudioTrimRange = {
    endSec: getAudioDurationSec(buffer),
    startSec: 0,
  }
) {
  const normalizedRange = frameRangeFor(buffer, range);
  let peak = 0;

  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (
      let frame = normalizedRange.startFrame;
      frame < normalizedRange.endFrame;
      frame += 1
    ) {
      peak = Math.max(peak, Math.abs(data[frame] ?? 0));
    }
  }

  return peak;
}

export function gainFromDb(db: number) {
  return 10 ** (db / 20);
}

export function dbFromGain(gain: number) {
  if (!Number.isFinite(gain) || gain <= 0) return -Infinity;
  return 20 * Math.log10(gain);
}

export function calculatePeakNormalizeGain(
  buffer: AudioBufferLike,
  targetPeakDb = -1
) {
  const peak = calculatePeakAmplitude(buffer);
  if (peak <= 0) return 1;

  return clamp(gainFromDb(targetPeakDb) / peak, 0.01, 32);
}

export function encodeWavFromAudioBuffer(
  buffer: AudioBufferLike,
  options: {
    endSec?: number;
    gain?: number;
    startSec?: number;
  } = {}
) {
  const normalizedRange = frameRangeFor(buffer, {
    endSec: options.endSec ?? getAudioDurationSec(buffer),
    startSec: options.startSec ?? 0,
  });
  const channelCount = Math.max(1, Math.min(buffer.numberOfChannels, 32));
  const frameCount = Math.max(
    1,
    normalizedRange.endFrame - normalizedRange.startFrame
  );
  const bytesPerSample = 2;
  const blockAlign = channelCount * bytesPerSample;
  const byteRate = buffer.sampleRate * blockAlign;
  const dataSize = frameCount * blockAlign;
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);
  const gain = Number.isFinite(options.gain) ? options.gain! : 1;

  writeAscii(bytes, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(bytes, 8, "WAVE");
  writeAscii(bytes, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channelCount, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(bytes, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (
    let frame = normalizedRange.startFrame;
    frame < normalizedRange.endFrame;
    frame += 1
  ) {
    for (let channel = 0; channel < channelCount; channel += 1) {
      const data = buffer.getChannelData(channel);
      const sample = clamp((data[frame] ?? 0) * gain, -1, 1);
      const pcm = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, Math.round(pcm), true);
      offset += bytesPerSample;
    }
  }

  return bytes;
}

function frameRangeFor(buffer: AudioBufferLike, range: AudioTrimRange) {
  const durationSec = getAudioDurationSec(buffer);
  const normalizedRange = clampAudioTrimRange(range, durationSec);
  const startFrame = clamp(
    Math.floor(normalizedRange.startSec * buffer.sampleRate),
    0,
    Math.max(0, buffer.length - 1)
  );
  const endFrame = clamp(
    Math.ceil(normalizedRange.endSec * buffer.sampleRate),
    startFrame + 1,
    buffer.length
  );

  return { endFrame, startFrame };
}

function frameIsAboveThreshold(
  buffer: AudioBufferLike,
  frame: number,
  threshold: number
) {
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    if (Math.abs(data[frame] ?? 0) > threshold) return true;
  }

  return false;
}

function dbToAmplitude(db: number) {
  return gainFromDb(clamp(db, -120, 0));
}

function getFileExtension(fileName: string) {
  const extension = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return extension ?? null;
}

function writeAscii(bytes: Uint8Array, offset: number, text: string) {
  for (let index = 0; index < text.length; index += 1) {
    bytes[offset + index] = text.charCodeAt(index);
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function roundSeconds(value: number) {
  return roundNumber(value, 3);
}

function roundNumber(value: number, digits: number) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
