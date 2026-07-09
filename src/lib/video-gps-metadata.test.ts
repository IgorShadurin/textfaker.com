import assert from "node:assert/strict";
import test from "node:test";
import {
  getSupportedVideoAcceptValue,
  isSupportedVideoFile,
  parseIso6709Location,
  readVideoMetadata,
  supportedVideoFileExtensions,
} from "./video-gps-metadata";

function fileLikeFromText(text: string) {
  const bytes = new TextEncoder().encode(text);
  return {
    async arrayBuffer() {
      return bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      );
    },
  };
}

function slicedFileLikeFromText(text: string, size = text.length) {
  const bytes = new TextEncoder().encode(text);
  let fullArrayBufferReads = 0;

  return {
    get fullArrayBufferReads() {
      return fullArrayBufferReads;
    },
    name: "large.mov",
    size,
    slice(start = 0, end = size) {
      return {
        async arrayBuffer() {
          const safeStart = Math.max(0, Math.min(start, bytes.length));
          const safeEnd = Math.max(safeStart, Math.min(end, bytes.length));
          return bytes.buffer.slice(
            bytes.byteOffset + safeStart,
            bytes.byteOffset + safeEnd
          );
        },
      };
    },
    async arrayBuffer() {
      fullArrayBufferReads += 1;
      throw new Error("Full file read should not be used for sliced files.");
    },
  };
}

test("parses iPhone MOV ISO 6709 location metadata", () => {
  const location = parseIso6709Location(
    "com.apple.quicktime.location.ISO6709+53.9226+027.6239+220.022/"
  );

  assert.deepEqual(location, {
    latitude: 53.9226,
    longitude: 27.6239,
    altitude: 220.022,
    rawLocation: "+53.9226+027.6239+220.022/",
    source: "QuickTime location.ISO6709",
  });
});

test("parses generated non-library MOV-style coordinates", () => {
  const location = parseIso6709Location(
    "location-eng+12.3456-098.7654+11.500000/"
  );

  assert.deepEqual(location, {
    latitude: 12.3456,
    longitude: -98.7654,
    altitude: 11.5,
    rawLocation: "+12.3456-098.7654+11.500000/",
    source: "ISO 6709 location metadata",
  });
});

test("reads location metadata split across scan chunks", async () => {
  const prefix = "x".repeat(256 * 1024 - 8);
  const file = fileLikeFromText(
    `${prefix}com.apple.quicktime.location.ISO6709+53.9226+027.6239+220.022/`
  );

  const metadata = await readVideoMetadata(file);

  assert.equal(metadata.location?.latitude, 53.9226);
  assert.equal(metadata.location?.longitude, 27.6239);
  assert.equal(metadata.location?.altitude, 220.022);
});

test("reads large video metadata from file slices", async () => {
  const file = slicedFileLikeFromText(
    "ftypqt moov com.apple.quicktime.location.ISO6709+53.9226+027.6239+220.022/",
    5 * 1024 * 1024 * 1024
  );

  const metadata = await readVideoMetadata(file);

  assert.equal(metadata.location?.latitude, 53.9226);
  assert.equal(metadata.location?.longitude, 27.6239);
  assert.equal(file.fullArrayBufferReads, 0);
});

test("returns no location when the video metadata has no coordinates", async () => {
  const metadata = await readVideoMetadata(
    fileLikeFromText("ftypqt moov no location metadata here")
  );

  assert.equal(metadata.location, undefined);
});

test("detects supported video files by MIME type or extension", () => {
  assert.equal(isSupportedVideoFile({ name: "IMG_7495.MOV", type: "" }), true);
  assert.equal(isSupportedVideoFile({ name: "dashcam.M2TS", type: "" }), true);
  assert.equal(isSupportedVideoFile({ name: "route.webm", type: "" }), true);
  assert.equal(isSupportedVideoFile({ name: "archive.mkv", type: "" }), true);
  assert.equal(isSupportedVideoFile({ name: "clip.avi", type: "" }), true);
  assert.equal(
    isSupportedVideoFile({ name: "clip.bin", type: "video/quicktime" }),
    true
  );
  assert.equal(
    isSupportedVideoFile({ name: "clip.bin", type: "video/x-matroska" }),
    true
  );
  assert.equal(
    isSupportedVideoFile({ name: "photo.jpg", type: "image/jpeg" }),
    false
  );
});

test("exposes every supported video extension in the accept value", () => {
  const acceptValue = getSupportedVideoAcceptValue();

  for (const extension of supportedVideoFileExtensions) {
    assert.match(acceptValue, new RegExp(escapeRegExp(extension)));
  }
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
