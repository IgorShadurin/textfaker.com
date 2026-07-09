import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import {
  detectIccProfileFileSupport,
  getIccProfileAcceptValue,
  iccProfileSupportedFileTypes,
  readIccProfileMetadata,
} from "./icc-profile";

type TestFileInput = {
  buffer: Buffer;
  name: string;
  type: string;
};

test("ICC Profile Viewer accepts profile files and supported image sources", () => {
  const acceptValue = getIccProfileAcceptValue();

  for (const fileType of iccProfileSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectIccProfileFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      }),
      fileType.extension
    );
  }
});

test("reads a standalone ICC profile header and tag table", async () => {
  const result = await readIccProfileMetadata(
    createTestFile({
      buffer: createIccProfileFixture(),
      name: "display-profile.icc",
      type: "application/vnd.iccprofile",
    })
  );

  assert.equal(result.hasProfile, true);
  assert.equal(result.fileTypeLabel, "ICC profile");
  assert.ok(result.profileFieldCount >= 18);
  assert.ok(
    result.profileSummary.some(
      (item) => item.label === "Color space" && item.value === "RGB (RGB)"
    )
  );
  assert.ok(
    result.groups.some((group) =>
      group.items.some(
        (item) =>
          item.label === "desc tag" &&
          item.value.includes("TextFaker Test RGB Profile")
      )
    )
  );
});

test("reports missing ICC profile for an untagged image without throwing", async () => {
  const buffer = await sharp({
    create: {
      background: "#336699",
      channels: 3,
      height: 12,
      width: 16,
    },
  })
    .png()
    .toBuffer();

  const result = await readIccProfileMetadata(
    createTestFile({
      buffer,
      name: "untagged.png",
      type: "image/png",
    })
  );

  assert.equal(result.hasProfile, false);
  assert.equal(result.profileFieldCount, 0);
  assert.ok(
    result.warnings.some((warning) =>
      warning.includes("No readable embedded ICC")
    )
  );
});

test("rejects invalid standalone ICC profile files", async () => {
  await assert.rejects(
    () =>
      readIccProfileMetadata(
        createTestFile({
          buffer: Buffer.from("not an icc profile"),
          name: "broken.icc",
          type: "application/vnd.iccprofile",
        })
      ),
    /too small|ICC profile signature/
  );
});

function createTestFile({ buffer, name, type }: TestFileInput) {
  return {
    name,
    type,
    size: buffer.length,
    lastModified: Date.UTC(2026, 5, 1, 1, 2, 3),
    async arrayBuffer() {
      return buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength
      ) as ArrayBuffer;
    },
  };
}

function createIccProfileFixture() {
  const descText = "TextFaker Test RGB Profile";
  const desc = Buffer.alloc(12 + descText.length + 1);
  desc.write("desc", 0, "ascii");
  desc.writeUInt32BE(descText.length + 1, 8);
  desc.write(descText, 12, "ascii");

  const copyrightText = "Public domain test profile";
  const copyright = Buffer.alloc(8 + copyrightText.length + 1);
  copyright.write("text", 0, "ascii");
  copyright.write(copyrightText, 8, "ascii");

  const tagCount = 2;
  const tagTableSize = 4 + tagCount * 12;
  const descOffset = align4(128 + tagTableSize);
  const copyrightOffset = align4(descOffset + desc.length);
  const totalSize = align4(copyrightOffset + copyright.length);
  const buffer = Buffer.alloc(totalSize);

  buffer.writeUInt32BE(totalSize, 0);
  buffer.write("tFKR", 4, "ascii");
  buffer[8] = 4;
  buffer[9] = 0x30;
  buffer[10] = 0;
  buffer.write("mntr", 12, "ascii");
  buffer.write("RGB ", 16, "ascii");
  buffer.write("XYZ ", 20, "ascii");
  writeIccDate(buffer, 24, 2026, 6, 1, 1, 2, 3);
  buffer.write("acsp", 36, "ascii");
  buffer.write("APPL", 40, "ascii");
  buffer.writeUInt32BE(0, 44);
  buffer.write("TFKR", 48, "ascii");
  buffer.write("TST1", 52, "ascii");
  buffer.writeUInt32BE(0, 56);
  buffer.writeUInt32BE(0, 60);
  buffer.writeUInt32BE(0, 64);
  writeS15Fixed16(buffer, 68, 0.9642);
  writeS15Fixed16(buffer, 72, 1);
  writeS15Fixed16(buffer, 76, 0.8249);
  buffer.write("TFKR", 80, "ascii");

  buffer.writeUInt32BE(tagCount, 128);
  writeTagEntry(buffer, 132, "desc", descOffset, desc.length);
  writeTagEntry(buffer, 144, "cprt", copyrightOffset, copyright.length);
  desc.copy(buffer, descOffset);
  copyright.copy(buffer, copyrightOffset);

  return buffer;
}

function writeTagEntry(
  buffer: Buffer,
  offset: number,
  signature: string,
  tagOffset: number,
  tagSize: number
) {
  buffer.write(signature, offset, "ascii");
  buffer.writeUInt32BE(tagOffset, offset + 4);
  buffer.writeUInt32BE(tagSize, offset + 8);
}

function writeIccDate(
  buffer: Buffer,
  offset: number,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number
) {
  for (const value of [year, month, day, hour, minute, second]) {
    buffer.writeUInt16BE(value, offset);
    offset += 2;
  }
}

function writeS15Fixed16(buffer: Buffer, offset: number, value: number) {
  buffer.writeInt32BE(Math.round(value * 65536), offset);
}

function align4(value: number) {
  return Math.ceil(value / 4) * 4;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
