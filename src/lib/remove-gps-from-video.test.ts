import assert from "node:assert/strict";
import test from "node:test";
import {
  detectRemoveGpsFromVideoFileSupport,
  getRemoveGpsFromVideoAcceptValue,
  getRemoveGpsFromVideoOutputInfo,
  removeGpsFromVideoBuffer,
  removeGpsFromVideoSupportedFileTypes,
} from "./remove-gps-from-video";
import { readVideoMetadata } from "./video-gps-metadata";

const gpsValue = "+53.9226+027.6239+220.022/";

function arrayBufferFromText(text: string) {
  const bytes = new TextEncoder().encode(text);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
}

test("remove GPS from video accepts every listed video type", () => {
  const acceptValue = getRemoveGpsFromVideoAcceptValue();

  for (const fileType of removeGpsFromVideoSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));

    const detected = detectRemoveGpsFromVideoFileSupport({
      name: `private-video${fileType.extension}`,
      type: fileType.inputMimeTypes[0] ?? "",
    });

    assert.equal(detected?.extension, fileType.extension);
  }
});

test("remove GPS from video uses gps-removed output names", () => {
  for (const fileType of removeGpsFromVideoSupportedFileTypes) {
    const outputInfo = getRemoveGpsFromVideoOutputInfo({
      name: `private-video${fileType.extension}`,
      type: fileType.inputMimeTypes[0] ?? "",
    });

    assert.ok(outputInfo, fileType.extension);
    assert.equal(
      outputInfo.outputFileName,
      `private-video-gps-removed${fileType.outputExtension}`
    );
    assert.equal(outputInfo.outputExtension, fileType.outputExtension);
    assert.equal(outputInfo.outputMimeType, fileType.outputMimeType);
  }
});

test("remove GPS from video rejects unsupported file containers", () => {
  for (const file of [
    { name: "photo.jpg", type: "image/jpeg" },
    { name: "document.pdf", type: "application/pdf" },
    { name: "archive.zip", type: "application/zip" },
  ]) {
    assert.equal(detectRemoveGpsFromVideoFileSupport(file), undefined);
    assert.equal(getRemoveGpsFromVideoOutputInfo(file), null);
  }
});

test("remove GPS from video patches readable ISO 6709 metadata", async () => {
  const source = arrayBufferFromText(
    `ftypqt moov com.apple.quicktime.location.ISO6709${gpsValue} mdat`
  );
  const before = await readVideoMetadata({
    async arrayBuffer() {
      return source;
    },
  });

  assert.equal(before.location?.rawLocation, gpsValue);

  const result = await removeGpsFromVideoBuffer(source);

  assert.ok(result);
  assert.equal(result.firstLocation.rawLocation, gpsValue);
  assert.equal(result.patchedByteRanges, 1);
  assert.deepEqual(result.removedGpsValues, [gpsValue]);

  const after = await readVideoMetadata({
    async arrayBuffer() {
      return result.cleanedBuffer;
    },
  });

  assert.equal(after.location, undefined);
});

test("remove GPS from video patches null-interleaved coordinate strings", async () => {
  const prefix = new TextEncoder().encode(
    "ftypqt com.apple.quicktime.location.ISO6709"
  );
  const suffix = new TextEncoder().encode(" mdat");
  const utf16LikeGps = new Uint8Array(gpsValue.length * 2);
  for (let index = 0; index < gpsValue.length; index += 1) {
    utf16LikeGps[index * 2] = gpsValue.charCodeAt(index);
    utf16LikeGps[index * 2 + 1] = 0;
  }
  const source = new Uint8Array(
    prefix.length + utf16LikeGps.length + suffix.length
  );
  source.set(prefix, 0);
  source.set(utf16LikeGps, prefix.length);
  source.set(suffix, prefix.length + utf16LikeGps.length);

  const result = await removeGpsFromVideoBuffer(
    source.buffer.slice(source.byteOffset, source.byteOffset + source.length)
  );

  assert.ok(result);
  assert.equal(result.patchedByteRanges, 1);

  const after = await readVideoMetadata({
    async arrayBuffer() {
      return result.cleanedBuffer;
    },
  });

  assert.equal(after.location, undefined);
});

test("remove GPS from video returns null when no GPS metadata exists", async () => {
  const result = await removeGpsFromVideoBuffer(
    arrayBufferFromText("ftypqt moov mdat no location here")
  );

  assert.equal(result, null);
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
