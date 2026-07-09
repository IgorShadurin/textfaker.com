import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePeakNormalizeGain,
  clampAudioTrimRange,
  createWaveformPeaks,
  detectNonSilentRange,
  encodeWavFromAudioBuffer,
  formatAudioTime,
  gainFromDb,
  getAudioOutputFileName,
  isSupportedAudioFile,
  parseAudioTime,
  type AudioBufferLike,
} from "./audio-editor";

test("formats and parses audio timestamps", () => {
  assert.equal(formatAudioTime(5.25), "0:05.250");
  assert.equal(formatAudioTime(65.5), "1:05.500");
  assert.equal(formatAudioTime(3661.125), "1:01:01.125");
  assert.equal(parseAudioTime("1:05.5"), 65.5);
  assert.equal(parseAudioTime("1:01:01.125"), 3661.125);
  assert.equal(parseAudioTime("bad"), null);
});

test("clamps trim ranges to the decoded duration", () => {
  assert.deepEqual(clampAudioTrimRange({ endSec: 99, startSec: -5 }, 12), {
    endSec: 12,
    startSec: 0,
  });
  assert.deepEqual(clampAudioTrimRange({ endSec: 4, startSec: 4 }, 12), {
    endSec: 4.01,
    startSec: 4,
  });
});

test("validates supported audio uploads by MIME type or extension", () => {
  assert.equal(isSupportedAudioFile({ name: "clip.mp3", type: "" }), true);
  assert.equal(
    isSupportedAudioFile({ name: "clip.wav", type: "audio/wav" }),
    true
  );
  assert.equal(
    isSupportedAudioFile({ name: "photo.webp", type: "image/webp" }),
    false
  );
  assert.equal(
    isSupportedAudioFile({ name: "legacy.wma", type: "audio/x-ms-wma" }),
    false
  );
});

test("creates safe output filenames", () => {
  assert.equal(
    getAudioOutputFileName("voice.memo.m4a", "trimmed"),
    "voice.memo-trimmed.wav"
  );
  assert.equal(
    getAudioOutputFileName("", "volume +6 dB"),
    "audio-volume-6-db.wav"
  );
});

test("detects audible range and waveform peaks", () => {
  const buffer = makeBuffer(100, 10, [[0, 0, 0, 0, 0, 0.2, 0.5, 0.3, 0, 0]]);

  assert.deepEqual(detectNonSilentRange(buffer, -30, 0), {
    endSec: 0.08,
    foundAudio: true,
    removedEndSec: 0.02,
    removedStartSec: 0.05,
    startSec: 0.05,
  });
  assert.deepEqual(createWaveformPeaks(buffer, 5), [0, 0, 0.4, 1, 0]);
});

test("computes peak normalization gain", () => {
  const buffer = makeBuffer(1000, 3, [[0.1, -0.5, 0.25]]);
  const gain = calculatePeakNormalizeGain(buffer, -6);
  assert.equal(
    Number(gain.toFixed(3)),
    Number((gainFromDb(-6) / 0.5).toFixed(3))
  );
});

test("encodes selected audio as 16-bit WAV", () => {
  const buffer = makeBuffer(8000, 4, [[0, 0.25, -0.25, 0.5]]);
  const wav = encodeWavFromAudioBuffer(buffer, {
    endSec: 0.0005,
    gain: 2,
    startSec: 0.000125,
  });
  const textDecoder = new TextDecoder();

  assert.equal(textDecoder.decode(wav.slice(0, 4)), "RIFF");
  assert.equal(textDecoder.decode(wav.slice(8, 12)), "WAVE");
  assert.equal(textDecoder.decode(wav.slice(36, 40)), "data");
  assert.equal(wav.length, 44 + 4 * 2);
});

function makeBuffer(
  sampleRate: number,
  length: number,
  channelSamples: number[][]
): AudioBufferLike {
  const channels = channelSamples.map((samples) => {
    const data = new Float32Array(length);
    for (let index = 0; index < samples.length; index += 1) {
      data[index] = samples[index]!;
    }
    return data;
  });

  return {
    duration: length / sampleRate,
    getChannelData(channel: number) {
      return channels[channel]!;
    },
    length,
    numberOfChannels: channels.length,
    sampleRate,
  };
}
