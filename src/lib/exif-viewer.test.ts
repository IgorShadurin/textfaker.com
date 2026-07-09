import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import {
  detectExifViewerFileSupport,
  exifViewerSupportedFileTypes,
  getExifViewerAcceptValue,
  readExifViewerMetadata,
  type ExifViewerSupportedFileType,
} from "./exif-viewer";

type TestFileInput = {
  buffer: Buffer;
  name: string;
  type: string;
};

function toArrayBuffer(buffer: Buffer) {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

function createTestFile({ buffer, name, type }: TestFileInput) {
  return {
    name,
    type,
    size: buffer.length,
    lastModified: Date.UTC(2026, 5, 1, 1, 2, 3),
    async arrayBuffer() {
      return toArrayBuffer(buffer);
    },
  };
}

function createSlicedTestFile({ buffer, name, type }: TestFileInput) {
  let fullArrayBufferReads = 0;

  return {
    get fullArrayBufferReads() {
      return fullArrayBufferReads;
    },
    name,
    type,
    size: buffer.length + 5 * 1024 * 1024 * 1024,
    lastModified: Date.UTC(2026, 5, 1, 1, 2, 3),
    slice(start = 0, end = buffer.length) {
      return {
        async arrayBuffer() {
          const safeStart = Math.max(0, Math.min(start, buffer.length));
          const safeEnd = Math.max(safeStart, Math.min(end, buffer.length));
          return toArrayBuffer(buffer.subarray(safeStart, safeEnd));
        },
      };
    },
    async arrayBuffer() {
      fullArrayBufferReads += 1;
      throw new Error("Full file read should not be used for sliced files.");
    },
  };
}

async function createRasterFixture(extension: string) {
  const image = sharp({
    create: {
      background: "#336699",
      channels: 3,
      height: 12,
      width: 16,
    },
  });

  if (extension === ".jpg" || extension === ".jpeg") {
    return image.jpeg().toBuffer();
  }
  if (extension === ".png") return image.png().toBuffer();
  if (extension === ".webp") return image.webp().toBuffer();
  if (extension === ".tif" || extension === ".tiff") {
    return image.tiff().toBuffer();
  }
  if (extension === ".avif") return image.avif().toBuffer();
  if (extension === ".gif") return image.gif().toBuffer();

  return Buffer.from("container fixture without encoded sample metadata");
}

async function createFixtureForType(fileType: ExifViewerSupportedFileType) {
  const ext = fileType.extension;

  if (fileType.category === "image") {
    return createRasterFixture(ext);
  }

  if (fileType.category === "video") {
    return Buffer.from(
      `ftypqt moov com.apple.quicktime.location.ISO6709+12.3456-098.7654+11.500000/ ${ext}`
    );
  }

  if (ext === ".pdf") {
    return Buffer.from(
      "%PDF-1.4\n1 0 obj\n<< /Title (Fixture PDF) /Author (TextFaker Test) /Producer (Unit Test) /CreationDate (D:20260601010203Z) >>\nendobj\n%%EOF"
    );
  }

  if (ext === ".svg") {
    return Buffer.from(
      '<svg width="16" height="12" viewBox="0 0 16 12"><title>Fixture SVG</title><desc>Metadata test SVG</desc><metadata><rdf:RDF><dc:title>Fixture XMP Title</dc:title></rdf:RDF></metadata></svg>'
    );
  }

  if (ext === ".xmp" || ext === ".xml") {
    return Buffer.from(
      "<x:xmpmeta><rdf:RDF><dc:title>Fixture XMP</dc:title><dc:creator>TextFaker Test</dc:creator><tiff:Make>Test Camera</tiff:Make><tiff:Model>Metadata One</tiff:Model></rdf:RDF></x:xmpmeta>"
    );
  }

  if (ext === ".json") {
    return Buffer.from(
      JSON.stringify({
        camera: "Test Camera",
        model: "Metadata One",
        title: "Fixture JSON",
      })
    );
  }

  if (ext === ".csv") {
    return Buffer.from("field,value\ncamera,Test Camera\nmodel,Metadata One\n");
  }

  return Buffer.from("camera=Test Camera\nmodel=Metadata One\n");
}

test("accepts every file type listed for the EXIF Viewer page", () => {
  const acceptValue = getExifViewerAcceptValue();

  for (const fileType of exifViewerSupportedFileTypes) {
    assert.match(acceptValue, new RegExp(escapeRegExp(fileType.extension)));
    assert.ok(
      detectExifViewerFileSupport({
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      }),
      `Expected support for ${fileType.extension}`
    );
  }
});

test("reads every listed EXIF Viewer file type without uploading", async () => {
  for (const fileType of exifViewerSupportedFileTypes) {
    const buffer = await createFixtureForType(fileType);
    const result = await readExifViewerMetadata(
      createTestFile({
        buffer,
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      })
    );

    assert.equal(result.fileTypeLabel, fileType.label);
    assert.ok(result.metadataItemCount >= 5, fileType.extension);
    assert.ok(
      result.groups.some((group) => group.title === "File details"),
      fileType.extension
    );
  }
});

test("extracts video location metadata from supported video containers", async () => {
  const videoTypes = exifViewerSupportedFileTypes.filter(
    (fileType) => fileType.category === "video"
  );

  for (const fileType of videoTypes) {
    const result = await readExifViewerMetadata(
      createTestFile({
        buffer: await createFixtureForType(fileType),
        name: `fixture${fileType.extension}`,
        type: fileType.mimeTypes[0] ?? "",
      })
    );

    assert.ok(
      result.groups.some((group) =>
        group.items.some(
          (item) =>
            item.label === "GPS coordinates" &&
            item.value === "12.3456000, -98.7654000"
        )
      ),
      fileType.extension
    );
  }
});

test("reads EXIF Viewer video metadata from slices for large files", async () => {
  const movType = exifViewerSupportedFileTypes.find(
    (fileType) => fileType.extension === ".mov"
  );
  assert.ok(movType);
  const file = createSlicedTestFile({
    buffer: await createFixtureForType(movType),
    name: "large.mov",
    type: "video/quicktime",
  });

  const result = await readExifViewerMetadata(file);

  assert.ok(
    result.groups.some((group) =>
      group.items.some(
        (item) =>
          item.label === "GPS coordinates" &&
          item.value === "12.3456000, -98.7654000"
      )
    )
  );
  assert.equal(file.fullArrayBufferReads, 0);
});

test("extracts document and sidecar metadata fields", async () => {
  const extensions = [".pdf", ".svg", ".xmp", ".xml", ".json", ".csv"];

  for (const extension of extensions) {
    const fileType = exifViewerSupportedFileTypes.find(
      (supportedType) => supportedType.extension === extension
    );
    assert.ok(fileType);

    const result = await readExifViewerMetadata(
      createTestFile({
        buffer: await createFixtureForType(fileType),
        name: `fixture${extension}`,
        type: fileType.mimeTypes[0] ?? "",
      })
    );

    assert.ok(
      result.embeddedMetadataItemCount > 0,
      `Expected embedded metadata for ${extension}`
    );
  }
});

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
