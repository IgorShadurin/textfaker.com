import assert from "node:assert/strict";
import test from "node:test";
import {
  cmykRgbSupportedFileTypes,
  detectCmykRgbFileSupport,
  getCmykRgbAcceptValue,
  readCmykRgbMetadata,
} from "./cmyk-rgb-detector";

type TestFileInput = {
  buffer: Buffer;
  name: string;
  type: string;
};

test("CMYK vs RGB Detector accepts every listed image type", () => {
  const acceptValue = getCmykRgbAcceptValue();

  for (const fileType of cmykRgbSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectCmykRgbFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      }),
      fileType.extension
    );
  }
});

test("detects RGB-derived JPEG with three frame components", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createJpegFixture({
        adobeTransform: 1,
        channels: 3,
        componentIds: "123",
        height: 800,
        width: 1200,
      }),
      name: "rgb-photo.jpg",
      type: "image/jpeg",
    })
  );

  assert.equal(result.colorFamily, "rgb");
  assert.equal(result.colorMode, "YCbCr JPEG (RGB-derived)");
  assert.equal(result.channels, 3);
  assert.equal(result.width, 1200);
  assert.equal(result.height, 800);
});

test("detects YCCK JPEG as CMYK-derived", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createJpegFixture({
        adobeTransform: 2,
        channels: 4,
        componentIds: "CMYK",
        height: 900,
        width: 1600,
      }),
      name: "press-photo.jpg",
      type: "image/jpeg",
    })
  );

  assert.equal(result.colorFamily, "cmyk");
  assert.equal(result.colorMode, "YCCK JPEG (CMYK-derived)");
  assert.equal(result.confidence, "high");
});

test("detects PNG truecolor as RGB", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createPngFixture(640, 480, 6),
      name: "web-image.png",
      type: "image/png",
    })
  );

  assert.equal(result.colorFamily, "rgb");
  assert.equal(result.colorMode, "RGBA PNG truecolor");
  assert.equal(result.channels, 4);
});

test("detects extended WebP as RGB-oriented", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createWebPFixture({ alpha: true, height: 720, width: 1280 }),
      name: "browser-image.webp",
      type: "image/webp",
    })
  );

  assert.equal(result.colorFamily, "rgb");
  assert.equal(result.colorMode, "RGBA WebP");
  assert.equal(result.width, 1280);
  assert.equal(result.height, 720);
});

test("detects GIF as indexed RGB palette", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createGifFixture(320, 240),
      name: "palette-image.gif",
      type: "image/gif",
    })
  );

  assert.equal(result.colorFamily, "rgb");
  assert.equal(result.colorMode, "Indexed-color GIF (RGB palette)");
  assert.equal(result.width, 320);
  assert.equal(result.height, 240);
});

test("detects TIFF separated photometric mode as CMYK", async () => {
  const result = await readCmykRgbMetadata(
    createTestFile({
      buffer: createTiffFixture({
        height: 1800,
        photometric: 5,
        samplesPerPixel: 4,
        width: 2400,
      }),
      name: "print-file.tif",
      type: "image/tiff",
    })
  );

  assert.equal(result.colorFamily, "cmyk");
  assert.equal(result.colorMode, "CMYK TIFF (separated)");
  assert.equal(result.channels, 4);
});

test("rejects unsupported files", async () => {
  await assert.rejects(
    () =>
      readCmykRgbMetadata(
        createTestFile({
          buffer: Buffer.from("%PDF-1.4\n%%EOF"),
          name: "document.pdf",
          type: "application/pdf",
        })
      ),
    /Unsupported file type/
  );
});

function createTestFile({ buffer, name, type }: TestFileInput) {
  return {
    name,
    type,
    size: buffer.length,
    async arrayBuffer() {
      return buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength
      ) as ArrayBuffer;
    },
  };
}

function createJpegFixture({
  adobeTransform,
  channels,
  componentIds,
  height,
  width,
}: {
  adobeTransform?: number;
  channels: number;
  componentIds: string;
  height: number;
  width: number;
}) {
  const app0 = Buffer.alloc(14);
  app0.write("JFIF\0", 0, "binary");
  app0[5] = 1;
  app0[6] = 2;

  const sof0 = Buffer.alloc(6 + channels * 3);
  sof0[0] = 8;
  sof0.writeUInt16BE(height, 1);
  sof0.writeUInt16BE(width, 3);
  sof0[5] = channels;
  for (let index = 0; index < channels; index += 1) {
    sof0[6 + index * 3] = componentIds.charCodeAt(index) || index + 1;
    sof0[7 + index * 3] = 0x11;
    sof0[8 + index * 3] = 0;
  }

  const segments = [Buffer.from([0xff, 0xd8]), jpegSegment(0xe0, app0)];

  if (typeof adobeTransform === "number") {
    const adobe = Buffer.alloc(12);
    adobe.write("Adobe", 0, "ascii");
    adobe.writeUInt16BE(100, 5);
    adobe[11] = adobeTransform;
    segments.push(jpegSegment(0xee, adobe));
  }

  segments.push(jpegSegment(0xc0, sof0), Buffer.from([0xff, 0xd9]));
  return Buffer.concat(segments);
}

function jpegSegment(marker: number, data: Buffer) {
  const segment = Buffer.alloc(4 + data.length);
  segment[0] = 0xff;
  segment[1] = marker;
  segment.writeUInt16BE(data.length + 2, 2);
  data.copy(segment, 4);
  return segment;
}

function createPngFixture(width: number, height: number, colorType: number) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function pngChunk(type: string, data: Buffer) {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, "ascii");
  data.copy(chunk, 8);
  return chunk;
}

function createWebPFixture({
  alpha,
  height,
  width,
}: {
  alpha: boolean;
  height: number;
  width: number;
}) {
  const vp8x = Buffer.alloc(10);
  vp8x[0] = alpha ? 0x10 : 0;
  writeUint24Little(vp8x, 4, width - 1);
  writeUint24Little(vp8x, 7, height - 1);
  const chunk = webpChunk("VP8X", vp8x);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(4 + chunk.length, 0);

  return Buffer.concat([
    Buffer.from("RIFF"),
    riffSize,
    Buffer.from("WEBP"),
    chunk,
  ]);
}

function webpChunk(type: string, data: Buffer) {
  const padding = data.length % 2;
  const chunk = Buffer.alloc(8 + data.length + padding);
  chunk.write(type, 0, "ascii");
  chunk.writeUInt32LE(data.length, 4);
  data.copy(chunk, 8);
  return chunk;
}

function writeUint24Little(buffer: Buffer, offset: number, value: number) {
  buffer[offset] = value & 0xff;
  buffer[offset + 1] = (value >> 8) & 0xff;
  buffer[offset + 2] = (value >> 16) & 0xff;
}

function createGifFixture(width: number, height: number) {
  const header = Buffer.alloc(13);
  header.write("GIF89a", 0, "ascii");
  header.writeUInt16LE(width, 6);
  header.writeUInt16LE(height, 8);
  header[10] = 0x80;

  return Buffer.concat([header, Buffer.from([0, 0, 0, 255, 255, 255, 0x3b])]);
}

function createTiffFixture({
  height,
  photometric,
  samplesPerPixel,
  width,
}: {
  height: number;
  photometric: number;
  samplesPerPixel: number;
  width: number;
}) {
  const tagCount = 4;
  const ifdOffset = 8;
  const buffer = Buffer.alloc(2 + ifdOffset + tagCount * 12 + 4);

  buffer.write("II", 0, "ascii");
  buffer.writeUInt16LE(42, 2);
  buffer.writeUInt32LE(ifdOffset, 4);
  buffer.writeUInt16LE(tagCount, ifdOffset);
  writeTiffLongTag(buffer, ifdOffset + 2, 0x0100, width);
  writeTiffLongTag(buffer, ifdOffset + 14, 0x0101, height);
  writeTiffShortTag(buffer, ifdOffset + 26, 0x0106, photometric);
  writeTiffShortTag(buffer, ifdOffset + 38, 0x0115, samplesPerPixel);

  return buffer;
}

function writeTiffShortTag(
  buffer: Buffer,
  offset: number,
  tag: number,
  value: number
) {
  buffer.writeUInt16LE(tag, offset);
  buffer.writeUInt16LE(3, offset + 2);
  buffer.writeUInt32LE(1, offset + 4);
  buffer.writeUInt16LE(value, offset + 8);
}

function writeTiffLongTag(
  buffer: Buffer,
  offset: number,
  tag: number,
  value: number
) {
  buffer.writeUInt16LE(tag, offset);
  buffer.writeUInt16LE(4, offset + 2);
  buffer.writeUInt32LE(1, offset + 4);
  buffer.writeUInt32LE(value, offset + 8);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
