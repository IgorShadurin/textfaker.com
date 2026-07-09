import assert from "node:assert/strict";
import test from "node:test";
import {
  detectDpiPpiFileSupport,
  dpiPpiSupportedFileTypes,
  getDpiPpiAcceptValue,
  readDpiPpiMetadata,
} from "./dpi-ppi-metadata";

type TestFileInput = {
  buffer: Buffer;
  name: string;
  type: string;
};

test("DPI/PPI Metadata Checker accepts every listed image type", () => {
  const acceptValue = getDpiPpiAcceptValue();

  for (const fileType of dpiPpiSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectDpiPpiFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      }),
      fileType.extension
    );
  }
});

test("reads JPEG JFIF DPI and pixel dimensions", async () => {
  const result = await readDpiPpiMetadata(
    createTestFile({
      buffer: createJpegWithJfifDensity(1200, 800, 300, 300),
      name: "print-photo.jpg",
      type: "image/jpeg",
    })
  );

  assert.equal(result.hasDensityMetadata, true);
  assert.equal(result.width, 1200);
  assert.equal(result.height, 800);
  assert.equal(result.densityRecords[0]?.source, "JPEG JFIF density");
  assert.equal(result.densityRecords[0]?.xPpi, 300);
  assert.equal(result.printSizes[0]?.widthInches, 4);
});

test("reads PNG pHYs pixels per meter as converted PPI", async () => {
  const result = await readDpiPpiMetadata(
    createTestFile({
      buffer: createPngWithPhys(3000, 2000, 11811, 11811, 1),
      name: "press-export.png",
      type: "image/png",
    })
  );

  assert.equal(result.hasDensityMetadata, true);
  assert.equal(result.width, 3000);
  assert.equal(result.height, 2000);
  assert.equal(result.densityRecords[0]?.source, "PNG pHYs chunk");
  assert.equal(result.densityRecords[0]?.xPpi, 300);
});

test("reads TIFF resolution tags", async () => {
  const result = await readDpiPpiMetadata(
    createTestFile({
      buffer: createTiffWithResolution(2400, 1800, 240, 240, 2),
      name: "scan.tif",
      type: "image/tiff",
    })
  );

  assert.equal(result.hasDensityMetadata, true);
  assert.equal(result.width, 2400);
  assert.equal(result.height, 1800);
  assert.equal(result.densityRecords[0]?.source, "TIFF metadata");
  assert.equal(result.densityRecords[0]?.xPpi, 240);
});

test("reports missing DPI/PPI metadata for an untagged PNG", async () => {
  const result = await readDpiPpiMetadata(
    createTestFile({
      buffer: createPngWithoutPhys(640, 480),
      name: "untagged.png",
      type: "image/png",
    })
  );

  assert.equal(result.hasDensityMetadata, false);
  assert.equal(result.width, 640);
  assert.equal(result.height, 480);
  assert.equal(result.densityRecords.length, 0);
});

test("rejects unsupported files", async () => {
  await assert.rejects(
    () =>
      readDpiPpiMetadata(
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

function createJpegWithJfifDensity(
  width: number,
  height: number,
  xDensity: number,
  yDensity: number
) {
  const app0 = Buffer.alloc(14);
  app0.write("JFIF\0", 0, "binary");
  app0[5] = 1;
  app0[6] = 2;
  app0[7] = 1;
  app0.writeUInt16BE(xDensity, 8);
  app0.writeUInt16BE(yDensity, 10);

  const sof0 = Buffer.alloc(10);
  sof0[0] = 8;
  sof0.writeUInt16BE(height, 1);
  sof0.writeUInt16BE(width, 3);
  sof0[5] = 3;

  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    jpegSegment(0xe0, app0),
    jpegSegment(0xc0, sof0),
    Buffer.from([0xff, 0xd9]),
  ]);
}

function jpegSegment(marker: number, data: Buffer) {
  const segment = Buffer.alloc(4 + data.length);
  segment[0] = 0xff;
  segment[1] = marker;
  segment.writeUInt16BE(data.length + 2, 2);
  data.copy(segment, 4);
  return segment;
}

function createPngWithPhys(
  width: number,
  height: number,
  xPixelsPerUnit: number,
  yPixelsPerUnit: number,
  unit: number
) {
  const phys = Buffer.alloc(9);
  phys.writeUInt32BE(xPixelsPerUnit, 0);
  phys.writeUInt32BE(yPixelsPerUnit, 4);
  phys[8] = unit;

  return Buffer.concat([
    pngSignature(),
    pngChunk("IHDR", pngIhdr(width, height)),
    pngChunk("pHYs", phys),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function createPngWithoutPhys(width: number, height: number) {
  return Buffer.concat([
    pngSignature(),
    pngChunk("IHDR", pngIhdr(width, height)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function pngSignature() {
  return Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function pngIhdr(width: number, height: number) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return ihdr;
}

function pngChunk(type: string, data: Buffer) {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, "ascii");
  data.copy(chunk, 8);
  return chunk;
}

function createTiffWithResolution(
  width: number,
  height: number,
  xResolution: number,
  yResolution: number,
  unit: number
) {
  const tagCount = 5;
  const ifdOffset = 8;
  const ifdSize = 2 + tagCount * 12 + 4;
  const xRationalOffset = ifdOffset + ifdSize;
  const yRationalOffset = xRationalOffset + 8;
  const buffer = Buffer.alloc(yRationalOffset + 8);

  buffer.write("II", 0, "ascii");
  buffer.writeUInt16LE(42, 2);
  buffer.writeUInt32LE(ifdOffset, 4);
  buffer.writeUInt16LE(tagCount, ifdOffset);
  writeTiffLongTag(buffer, ifdOffset + 2, 0x0100, width);
  writeTiffLongTag(buffer, ifdOffset + 14, 0x0101, height);
  writeTiffRationalTag(buffer, ifdOffset + 26, 0x011a, xRationalOffset);
  writeTiffRationalTag(buffer, ifdOffset + 38, 0x011b, yRationalOffset);
  writeTiffShortTag(buffer, ifdOffset + 50, 0x0128, unit);
  buffer.writeUInt32LE(xResolution, xRationalOffset);
  buffer.writeUInt32LE(1, xRationalOffset + 4);
  buffer.writeUInt32LE(yResolution, yRationalOffset);
  buffer.writeUInt32LE(1, yRationalOffset + 4);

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

function writeTiffRationalTag(
  buffer: Buffer,
  offset: number,
  tag: number,
  valueOffset: number
) {
  buffer.writeUInt16LE(tag, offset);
  buffer.writeUInt16LE(5, offset + 2);
  buffer.writeUInt32LE(1, offset + 4);
  buffer.writeUInt32LE(valueOffset, offset + 8);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
