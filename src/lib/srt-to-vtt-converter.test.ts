import assert from "node:assert/strict";
import test from "node:test";
import {
  convertSrtToVtt,
  createVttDownloadName,
  parseSrtCues,
  srtToVttMaxCharacters,
  type SrtToVttWarning,
} from "./srt-to-vtt-converter";

const sampleSrt = `1
00:00:01,500 --> 00:00:03,000
Hello world.

2
00:00:04,250 --> 00:00:05,750
Second cue.
`;

test("converts SRT cues to WebVTT timestamps and omits numeric cue indexes", () => {
  const result = convertSrtToVtt(sampleSrt, "My Captions.srt");

  assert.equal(result.status, "pass");
  assert.equal(result.cueCount, 2);
  assert.equal(result.downloadName, "my-captions.vtt");
  assert.match(result.output, /^WEBVTT\n\n00:00:01\.500 --> 00:00:03\.000/m);
  assert.match(result.output, /Hello world\./);
  assert.doesNotMatch(result.output, /\n1\n00:00:01/);
  assert.match(result.copyText, /Warnings: none/);
});

test("preserves supported cue settings after timestamp conversion", () => {
  const result = convertSrtToVtt(`1
00:00:01,000 --> 00:00:02,000 align:center position:50%
Caption text`);

  assert.match(
    result.output,
    /00:00:01\.000 --> 00:00:02\.000 align:center position:50%/
  );
});

test("reports invalid blocks and keeps valid cues", () => {
  const warnings: SrtToVttWarning[] = [];
  const cues = parseSrtCues(
    `bad block

1
00:00:02,000 --> 00:00:03,000
Valid cue`,
    warnings
  );

  assert.equal(cues.length, 1);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].id, "invalid-block");
});

test("warns on overlap, empty text, and non-positive duration", () => {
  const result = convertSrtToVtt(`1
00:00:01,000 --> 00:00:05,000
First

2
00:00:04,000 --> 00:00:04,000

`);

  assert.equal(result.status, "warn");
  assert.ok(result.warnings.some((warning) => warning.id === "overlap"));
  assert.ok(
    result.warnings.some((warning) => warning.id === "non-positive-duration")
  );
  assert.ok(result.warnings.some((warning) => warning.id === "empty-text"));
});

test("creates stable VTT download names", () => {
  assert.equal(
    createVttDownloadName("Course Lesson 01.SRT"),
    "course-lesson-01.vtt"
  );
  assert.equal(createVttDownloadName("..."), "subtitles.vtt");
});

test("rejects empty, oversized, and timestamp-free input", () => {
  assert.throws(() => convertSrtToVtt(""), /non-empty/);
  assert.throws(
    () => convertSrtToVtt("x".repeat(srtToVttMaxCharacters + 1)),
    /under/
  );
  assert.throws(() => convertSrtToVtt("hello only"), /No valid SRT cues/);
});
