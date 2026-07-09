import assert from "node:assert/strict";
import test from "node:test";
import {
  detectPngLosslessOptimizerFileSupport,
  getPngLosslessOptimizerAcceptValue,
  optimizePngLossless,
} from "./png-lossless-optimizer";

type TestFileInput = {
  buffer: Buffer;
  name: string;
  type: string;
};

test("PNG Lossless Optimizer accepts PNG files", () => {
  const acceptValue = getPngLosslessOptimizerAcceptValue();

  assert.match(acceptValue, /\.png/);
  assert.match(acceptValue, /image\/png/);
  assert.ok(
    detectPngLosslessOptimizerFileSupport({
      name: "image.png",
      type: "image/png",
    })
  );
});

test("removes non-rendering metadata and combines IDAT chunks", async () => {
  const input = createPngFixture([
    pngChunk("IHDR", createIhdr()),
    pngChunk("sRGB", Buffer.from([0])),
    pngChunk("tEXt", Buffer.from("Comment\0Created by test", "latin1")),
    pngChunk("iTXt", Buffer.from("Description\0\0\0\0\0hello", "latin1")),
    pngChunk("IDAT", Buffer.from([1, 2, 3])),
    pngChunk("IDAT", Buffer.from([4, 5, 6])),
    pngChunk("pHYs", createPhys()),
    pngChunk("tIME", Buffer.from([0x07, 0xe8, 1, 1, 1, 1, 1])),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  const result = await optimizePngLossless(
    createTestFile({
      buffer: input,
      name: "metadata-heavy.png",
      type: "image/png",
    })
  );

  assert.equal(result.width, 1);
  assert.equal(result.height, 1);
  assert.equal(result.hasSavings, true);
  assert.equal(result.idatChunksBefore, 2);
  assert.equal(result.idatChunksAfter, 1);
  assert.equal(result.outputFileName, "metadata-heavy-lossless-optimized.png");
  assert.deepEqual(
    result.removedChunks.map((chunk) => chunk.type),
    ["iTXt", "pHYs", "tEXt", "tIME"]
  );
  assert.deepEqual(readChunkTypes(result.optimizedBytes), [
    "IHDR",
    "sRGB",
    "IDAT",
    "IEND",
  ]);
  assert.deepEqual(readIdatBytes(result.optimizedBytes), [1, 2, 3, 4, 5, 6]);
});

test("preserves color and transparency chunks", async () => {
  const input = createPngFixture([
    pngChunk("IHDR", createIhdr()),
    pngChunk("gAMA", Buffer.from([0, 0, 0xb1, 0x8f])),
    pngChunk("cHRM", Buffer.alloc(32)),
    pngChunk("tRNS", Buffer.from([0, 255])),
    pngChunk("IDAT", Buffer.from([9, 9, 9])),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  const result = await optimizePngLossless(
    createTestFile({
      buffer: input,
      name: "color.png",
      type: "image/png",
    })
  );

  assert.deepEqual(readChunkTypes(result.optimizedBytes), [
    "IHDR",
    "gAMA",
    "cHRM",
    "tRNS",
    "IDAT",
    "IEND",
  ]);
});

test("reports already optimized PNG files", async () => {
  const input = createPngFixture([
    pngChunk("IHDR", createIhdr()),
    pngChunk("IDAT", Buffer.from([1, 2, 3])),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  const result = await optimizePngLossless(
    createTestFile({
      buffer: input,
      name: "already.png",
      type: "image/png",
    })
  );

  assert.equal(result.hasSavings, false);
  assert.equal(result.isAlreadyOptimized, true);
  assert.equal(result.optimizedSize, result.originalSize);
});

test("rejects animated PNG files", async () => {
  const input = createPngFixture([
    pngChunk("IHDR", createIhdr()),
    pngChunk("acTL", Buffer.from([0, 0, 0, 2, 0, 0, 0, 0])),
    pngChunk("IDAT", Buffer.from([1, 2, 3])),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  await assert.rejects(
    () =>
      optimizePngLossless(
        createTestFile({
          buffer: input,
          name: "animated.png",
          type: "image/png",
        })
      ),
    /Animated PNG/
  );
});

test("rejects unsupported files", async () => {
  await assert.rejects(
    () =>
      optimizePngLossless(
        createTestFile({
          buffer: Buffer.from("not png"),
          name: "photo.jpg",
          type: "image/jpeg",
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

function createPngFixture(chunks: Buffer[]) {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ...chunks,
  ]);
}

function createIhdr() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return ihdr;
}

function createPhys() {
  const phys = Buffer.alloc(9);
  phys.writeUInt32BE(3780, 0);
  phys.writeUInt32BE(3780, 4);
  phys[8] = 1;
  return phys;
}

function pngChunk(type: string, data: Buffer) {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, "ascii");
  data.copy(chunk, 8);
  chunk.writeUInt32BE(
    crc32(chunk.subarray(4, 8 + data.length)),
    8 + data.length
  );
  return chunk;
}

function readChunkTypes(bytes: Uint8Array) {
  const types: string[] = [];
  let offset = 8;

  while (offset + 12 <= bytes.byteLength) {
    const length = readUint32(bytes, offset);
    const type = Buffer.from(bytes.subarray(offset + 4, offset + 8)).toString(
      "ascii"
    );
    types.push(type);
    offset += 12 + length;
    if (type === "IEND") break;
  }

  return types;
}

function readIdatBytes(bytes: Uint8Array) {
  const output: number[] = [];
  let offset = 8;

  while (offset + 12 <= bytes.byteLength) {
    const length = readUint32(bytes, offset);
    const type = Buffer.from(bytes.subarray(offset + 4, offset + 8)).toString(
      "ascii"
    );
    if (type === "IDAT") {
      output.push(...bytes.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
    if (type === "IEND") break;
  }

  return output;
}

function readUint32(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) * 0x1000000 +
      ((bytes[offset + 1] ?? 0) << 16) +
      ((bytes[offset + 2] ?? 0) << 8) +
      (bytes[offset + 3] ?? 0)) >>>
    0
  );
}

const crcTable = Array.from({ length: 256 }, (_, tableIndex) => {
  let value = tableIndex;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
