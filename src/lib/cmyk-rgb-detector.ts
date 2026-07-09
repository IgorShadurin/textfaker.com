export type CmykRgbColorFamily =
  | "cmyk"
  | "rgb"
  | "grayscale"
  | "lab"
  | "unknown";

export type CmykRgbConfidence = "high" | "medium" | "limited";

export type CmykRgbSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  notes: string;
};

export type CmykRgbEvidence = {
  label: string;
  value: string;
};

export type CmykRgbResult = {
  fileName: string;
  fileTypeLabel: string;
  width?: number;
  height?: number;
  colorFamily: CmykRgbColorFamily;
  colorMode: string;
  channels?: number;
  confidence: CmykRgbConfidence;
  evidence: CmykRgbEvidence[];
  hasColorMode: boolean;
  recommendation: string;
  warnings: string[];
};

type FileLike = {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

type ParsedColor = Omit<CmykRgbResult, "fileName" | "fileTypeLabel">;

export const cmykRgbSupportedFileTypes: CmykRgbSupportedFileType[] = [
  {
    extension: ".jpg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    notes:
      "Reads JPEG frame components and Adobe APP14 transform when present.",
  },
  {
    extension: ".jpeg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    notes: "Same color-mode detection as .jpg files.",
  },
  {
    extension: ".png",
    label: "PNG image",
    mimeTypes: ["image/png"],
    notes: "Reads PNG IHDR color type and bit depth.",
  },
  {
    extension: ".webp",
    label: "WebP image",
    mimeTypes: ["image/webp"],
    notes:
      "Reads WebP container and canvas information; WebP pixel data is RGB-oriented.",
  },
  {
    extension: ".gif",
    label: "GIF image",
    mimeTypes: ["image/gif"],
    notes: "Reads GIF logical screen and palette-based RGB status.",
  },
  {
    extension: ".tif",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    notes: "Reads TIFF PhotometricInterpretation and SamplesPerPixel.",
  },
  {
    extension: ".tiff",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    notes: "Same color-mode detection as .tif files.",
  },
];

const supportedByExtension = new Map(
  cmykRgbSupportedFileTypes.map((type) => [type.extension, type])
);

const supportedByMimeType = new Map(
  cmykRgbSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => [mimeType.toLowerCase(), type] as const)
  )
);

export function getCmykRgbAcceptValue() {
  const extensions = cmykRgbSupportedFileTypes.map((type) => type.extension);
  const mimeTypes = cmykRgbSupportedFileTypes.flatMap((type) => type.mimeTypes);

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectCmykRgbFileSupport(
  file: Pick<FileLike, "name" | "type">
) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export async function readCmykRgbMetadata(
  file: FileLike
): Promise<CmykRgbResult> {
  const supportedType = detectCmykRgbFileSupport(file);

  if (!supportedType) {
    throw new Error("Unsupported file type.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const view = new DataView(arrayBuffer);
  const parsed = parseColorMode(view);

  return {
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    ...parsed,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function parseColorMode(view: DataView): ParsedColor {
  if (isJpeg(view)) return parseJpegColor(view);
  if (isPng(view)) return parsePngColor(view);
  if (isWebP(view)) return parseWebPColor(view);
  if (isGif(view)) return parseGifColor(view);
  if (isTiff(view)) return parseTiffColor(view);

  return unknownResult("The file signature was not recognized.");
}

function isJpeg(view: DataView) {
  return (
    view.byteLength >= 2 &&
    view.getUint8(0) === 0xff &&
    view.getUint8(1) === 0xd8
  );
}

function isPng(view: DataView) {
  return (
    view.byteLength >= 8 &&
    view.getUint32(0, false) === 0x89504e47 &&
    view.getUint32(4, false) === 0x0d0a1a0a
  );
}

function isWebP(view: DataView) {
  return (
    view.byteLength >= 12 &&
    readAscii(view, 0, 4) === "RIFF" &&
    readAscii(view, 8, 4) === "WEBP"
  );
}

function isGif(view: DataView) {
  const signature = readAscii(view, 0, 6);
  return signature === "GIF87a" || signature === "GIF89a";
}

function isTiff(view: DataView) {
  if (view.byteLength < 8) return false;
  const marker = readAscii(view, 0, 2);
  const littleEndian = marker === "II";
  const bigEndian = marker === "MM";
  if (!littleEndian && !bigEndian) return false;

  return view.getUint16(2, littleEndian) === 42;
}

function parseJpegColor(view: DataView): ParsedColor {
  let offset = 2;
  let adobeTransform: number | undefined;
  let adobeFound = false;
  let jfifFound = false;
  let width: number | undefined;
  let height: number | undefined;
  let channels: number | undefined;
  let componentIds: number[] = [];
  const warnings: string[] = [];

  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) {
      offset += 1;
      continue;
    }

    while (offset < view.byteLength && view.getUint8(offset) === 0xff) {
      offset += 1;
    }

    const marker = view.getUint8(offset);
    offset += 1;

    if (marker === 0xd9 || marker === 0xda) break;
    if (marker >= 0xd0 && marker <= 0xd7) continue;
    if (offset + 2 > view.byteLength) break;

    const length = view.getUint16(offset, false);
    const dataOffset = offset + 2;
    const dataLength = length - 2;
    if (length < 2 || dataOffset + dataLength > view.byteLength) break;

    if (
      marker === 0xe0 &&
      dataLength >= 5 &&
      readAscii(view, dataOffset, 5) === "JFIF\0"
    ) {
      jfifFound = true;
    }

    if (
      marker === 0xee &&
      dataLength >= 12 &&
      readAscii(view, dataOffset, 5) === "Adobe"
    ) {
      adobeFound = true;
      adobeTransform = view.getUint8(dataOffset + 11);
    }

    if (isJpegStartOfFrame(marker) && dataLength >= 6) {
      height = view.getUint16(dataOffset + 1, false);
      width = view.getUint16(dataOffset + 3, false);
      channels = view.getUint8(dataOffset + 5);
      componentIds = [];

      for (let index = 0; index < channels; index += 1) {
        const componentOffset = dataOffset + 6 + index * 3;
        if (componentOffset < dataOffset + dataLength) {
          componentIds.push(view.getUint8(componentOffset));
        }
      }
    }

    offset = dataOffset + dataLength;
  }

  if (!channels) {
    return unknownResult("No JPEG start-of-frame marker was found.");
  }

  const evidence: CmykRgbEvidence[] = [
    { label: "Container", value: "JPEG" },
    { label: "Frame components", value: String(channels) },
    ...(componentIds.length
      ? [{ label: "Component IDs", value: formatComponentIds(componentIds) }]
      : []),
    ...(jfifFound ? [{ label: "JFIF marker", value: "Present" }] : []),
    ...(adobeFound
      ? [
          {
            label: "Adobe APP14 transform",
            value: formatAdobeTransform(adobeTransform),
          },
        ]
      : []),
  ];

  if (channels === 1) {
    return result({
      channels,
      colorFamily: "grayscale",
      colorMode: "Grayscale JPEG",
      confidence: "high",
      evidence,
      height,
      width,
      warnings,
    });
  }

  if (channels === 3) {
    const isExplicitRgb =
      adobeTransform === 0 || formatComponentIds(componentIds) === "RGB";
    return result({
      channels,
      colorFamily: "rgb",
      colorMode: isExplicitRgb ? "RGB JPEG" : "YCbCr JPEG (RGB-derived)",
      confidence:
        adobeFound || jfifFound || componentIds.length > 0 ? "high" : "medium",
      evidence,
      height,
      width,
      warnings,
    });
  }

  if (channels === 4) {
    const colorMode =
      adobeTransform === 2
        ? "YCCK JPEG (CMYK-derived)"
        : adobeTransform === 0
        ? "CMYK JPEG"
        : "Likely CMYK/YCCK JPEG";

    return result({
      channels,
      colorFamily: "cmyk",
      colorMode,
      confidence: adobeFound ? "high" : "medium",
      evidence,
      height,
      width,
      warnings,
    });
  }

  return result({
    channels,
    colorFamily: "unknown",
    colorMode: `${channels}-component JPEG`,
    confidence: "limited",
    evidence,
    height,
    width,
    warnings: [
      ...warnings,
      "This JPEG uses an uncommon component count, so RGB vs CMYK cannot be classified confidently.",
    ],
  });
}

function isJpegStartOfFrame(marker: number) {
  return (
    marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
  );
}

function parsePngColor(view: DataView): ParsedColor {
  if (view.byteLength < 33 || readAscii(view, 12, 4) !== "IHDR") {
    return unknownResult("PNG IHDR chunk was not found.");
  }

  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  const bitDepth = view.getUint8(24);
  const colorType = view.getUint8(25);
  const evidence: CmykRgbEvidence[] = [
    { label: "Container", value: "PNG" },
    {
      label: "PNG color type",
      value: `${colorType} (${formatPngColorType(colorType)})`,
    },
    { label: "Bit depth", value: String(bitDepth) },
  ];

  if (colorType === 0) {
    return result({
      channels: 1,
      colorFamily: "grayscale",
      colorMode: "Grayscale PNG",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (colorType === 2) {
    return result({
      channels: 3,
      colorFamily: "rgb",
      colorMode: "RGB PNG truecolor",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (colorType === 3) {
    return result({
      channels: 1,
      colorFamily: "rgb",
      colorMode: "Indexed-color PNG (RGB palette)",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (colorType === 4) {
    return result({
      channels: 2,
      colorFamily: "grayscale",
      colorMode: "Grayscale PNG with alpha",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (colorType === 6) {
    return result({
      channels: 4,
      colorFamily: "rgb",
      colorMode: "RGBA PNG truecolor",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  return result({
    colorFamily: "unknown",
    colorMode: "Unknown PNG color type",
    confidence: "limited",
    evidence,
    height,
    width,
    warnings: ["This PNG color type is not recognized by the detector."],
  });
}

function parseWebPColor(view: DataView): ParsedColor {
  let offset = 12;
  let width: number | undefined;
  let height: number | undefined;
  let alpha = false;
  const evidence: CmykRgbEvidence[] = [{ label: "Container", value: "WebP" }];
  const warnings: string[] = [];

  while (offset + 8 <= view.byteLength) {
    const type = readAscii(view, offset, 4);
    const length = view.getUint32(offset + 4, true);
    const dataOffset = offset + 8;
    const paddedLength = length + (length % 2);

    if (dataOffset + length > view.byteLength) {
      warnings.push("WebP chunk table is truncated.");
      break;
    }

    if (type === "VP8X" && length >= 10) {
      alpha = Boolean(view.getUint8(dataOffset) & 0x10);
      width = readUint24Little(view, dataOffset + 4) + 1;
      height = readUint24Little(view, dataOffset + 7) + 1;
      evidence.push({
        label: "VP8X alpha",
        value: alpha ? "Present" : "Not present",
      });
    }

    if (type === "VP8 " && length >= 10) {
      const frameOffset = dataOffset + 6;
      if (
        frameOffset + 4 <= view.byteLength &&
        view.getUint8(frameOffset) === 0x9d &&
        view.getUint8(frameOffset + 1) === 0x01 &&
        view.getUint8(frameOffset + 2) === 0x2a
      ) {
        width = view.getUint16(frameOffset + 3, true) & 0x3fff;
        height = view.getUint16(frameOffset + 5, true) & 0x3fff;
      }
    }

    if (type === "VP8L" && length >= 5 && view.getUint8(dataOffset) === 0x2f) {
      const b0 = view.getUint8(dataOffset + 1);
      const b1 = view.getUint8(dataOffset + 2);
      const b2 = view.getUint8(dataOffset + 3);
      const b3 = view.getUint8(dataOffset + 4);
      width = 1 + (((b1 & 0x3f) << 8) | b0);
      height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      alpha = true;
    }

    offset = dataOffset + paddedLength;
  }

  return result({
    channels: alpha ? 4 : 3,
    colorFamily: "rgb",
    colorMode: alpha ? "RGBA WebP" : "RGB WebP",
    confidence: "high",
    evidence: [
      ...evidence,
      {
        label: "CMYK support",
        value:
          "WebP pixel data is RGB-oriented; CMYK is not a WebP color mode.",
      },
    ],
    height,
    width,
    warnings,
  });
}

function parseGifColor(view: DataView): ParsedColor {
  const width = view.byteLength >= 10 ? view.getUint16(6, true) : undefined;
  const height = view.byteLength >= 10 ? view.getUint16(8, true) : undefined;
  const packed = view.byteLength >= 11 ? view.getUint8(10) : 0;
  const hasGlobalPalette = Boolean(packed & 0x80);
  const paletteSize = hasGlobalPalette ? 2 ** ((packed & 0x07) + 1) : undefined;

  return result({
    channels: 1,
    colorFamily: "rgb",
    colorMode: "Indexed-color GIF (RGB palette)",
    confidence: "high",
    evidence: [
      { label: "Container", value: readAscii(view, 0, 6) },
      {
        label: "Global color table",
        value: hasGlobalPalette ? "Present" : "Not present",
      },
      ...(paletteSize
        ? [{ label: "Palette size", value: `${paletteSize} colors` }]
        : []),
    ],
    height,
    width,
  });
}

function parseTiffColor(view: DataView): ParsedColor {
  const marker = readAscii(view, 0, 2);
  const littleEndian = marker === "II";
  const firstIfdOffset = view.getUint32(4, littleEndian);
  const tags = readTiffIfd(view, 0, firstIfdOffset, littleEndian);
  const width = numberTag(tags, 0x0100);
  const height = numberTag(tags, 0x0101);
  const photometric = numberTag(tags, 0x0106);
  const samplesPerPixel = numberTag(tags, 0x0115);
  const bitsPerSample = tags.get(0x0102);
  const evidence: CmykRgbEvidence[] = [
    { label: "Container", value: "TIFF" },
    {
      label: "PhotometricInterpretation",
      value:
        typeof photometric === "number"
          ? `${photometric} (${formatTiffPhotometric(photometric)})`
          : "Missing",
    },
    ...(typeof samplesPerPixel === "number"
      ? [{ label: "SamplesPerPixel", value: String(samplesPerPixel) }]
      : []),
    ...(bitsPerSample
      ? [
          {
            label: "BitsPerSample",
            value: Array.isArray(bitsPerSample)
              ? bitsPerSample.join(", ")
              : String(bitsPerSample),
          },
        ]
      : []),
  ];

  if (photometric === 5) {
    return result({
      channels: samplesPerPixel,
      colorFamily: "cmyk",
      colorMode: "CMYK TIFF (separated)",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (photometric === 2) {
    return result({
      channels: samplesPerPixel,
      colorFamily: "rgb",
      colorMode: "RGB TIFF",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (photometric === 6) {
    return result({
      channels: samplesPerPixel,
      colorFamily: "rgb",
      colorMode: "YCbCr TIFF (RGB-derived)",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (photometric === 3) {
    return result({
      channels: samplesPerPixel,
      colorFamily: "rgb",
      colorMode: "Palette-color TIFF (RGB palette)",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (photometric === 0 || photometric === 1) {
    return result({
      channels: samplesPerPixel ?? 1,
      colorFamily: "grayscale",
      colorMode: "Grayscale TIFF",
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  if (photometric === 8 || photometric === 9 || photometric === 10) {
    return result({
      channels: samplesPerPixel,
      colorFamily: "lab",
      colorMode: `${formatTiffPhotometric(photometric)} TIFF`,
      confidence: "high",
      evidence,
      height,
      width,
    });
  }

  return result({
    channels: samplesPerPixel,
    colorFamily: "unknown",
    colorMode: "Unknown TIFF color mode",
    confidence: "limited",
    evidence,
    height,
    width,
    warnings: [
      "The TIFF photometric interpretation is missing or not handled.",
    ],
  });
}

function readTiffIfd(
  view: DataView,
  tiffOffset: number,
  ifdOffset: number,
  littleEndian: boolean
) {
  const values = new Map<number, number | number[] | string>();
  const absoluteIfdOffset = tiffOffset + ifdOffset;
  if (absoluteIfdOffset + 2 > view.byteLength) return values;

  const entryCount = view.getUint16(absoluteIfdOffset, littleEndian);
  for (let index = 0; index < entryCount; index += 1) {
    const entryOffset = absoluteIfdOffset + 2 + index * 12;
    if (entryOffset + 12 > view.byteLength) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const count = view.getUint32(entryOffset + 4, littleEndian);
    const value = readTiffTagValue(
      view,
      tiffOffset,
      entryOffset + 8,
      type,
      count,
      littleEndian
    );

    if (typeof value !== "undefined") values.set(tag, value);
  }

  return values;
}

function readTiffTagValue(
  view: DataView,
  tiffOffset: number,
  valueOffset: number,
  type: number,
  count: number,
  littleEndian: boolean
) {
  const typeSize = getTiffTypeSize(type);
  if (!typeSize) return undefined;

  const byteLength = typeSize * count;
  const dataOffset =
    byteLength <= 4
      ? valueOffset
      : tiffOffset + view.getUint32(valueOffset, littleEndian);
  if (dataOffset + byteLength > view.byteLength) return undefined;

  if (type === 3) {
    const values = Array.from({ length: count }, (_, index) =>
      view.getUint16(dataOffset + index * 2, littleEndian)
    );
    return count === 1 ? values[0] : values;
  }

  if (type === 4) {
    const values = Array.from({ length: count }, (_, index) =>
      view.getUint32(dataOffset + index * 4, littleEndian)
    );
    return count === 1 ? values[0] : values;
  }

  if (type === 2) {
    return readAscii(view, dataOffset, byteLength).replace(/\0+$/g, "");
  }

  return undefined;
}

function getTiffTypeSize(type: number) {
  if (type === 1 || type === 2) return 1;
  if (type === 3) return 2;
  if (type === 4) return 4;
  return 0;
}

function numberTag(tags: Map<number, number | number[] | string>, tag: number) {
  const value = tags.get(tag);
  return typeof value === "number" ? value : undefined;
}

function result(params: {
  channels?: number;
  colorFamily: CmykRgbColorFamily;
  colorMode: string;
  confidence: CmykRgbConfidence;
  evidence: CmykRgbEvidence[];
  height?: number;
  width?: number;
  warnings?: string[];
}): ParsedColor {
  return {
    channels: params.channels,
    colorFamily: params.colorFamily,
    colorMode: params.colorMode,
    confidence: params.confidence,
    evidence: params.evidence,
    hasColorMode: params.colorFamily !== "unknown",
    height: params.height,
    recommendation: recommendationFor(params.colorFamily),
    warnings: params.warnings ?? [],
    width: params.width,
  };
}

function unknownResult(warning: string): ParsedColor {
  return result({
    colorFamily: "unknown",
    colorMode: "Unknown color mode",
    confidence: "limited",
    evidence: [],
    warnings: [warning],
  });
}

function recommendationFor(colorFamily: CmykRgbColorFamily) {
  if (colorFamily === "cmyk") {
    return "This file is CMYK or CMYK-derived. That can fit print handoff workflows, but many web and app pipelines expect RGB.";
  }
  if (colorFamily === "rgb") {
    return "This file is RGB, RGB-derived, or palette-based RGB. That fits web and screen workflows and may need conversion only when a print provider specifically requests CMYK.";
  }
  if (colorFamily === "grayscale") {
    return "This file is grayscale. It is neither RGB nor CMYK, so check whether your print or web workflow accepts grayscale images.";
  }
  if (colorFamily === "lab") {
    return "This file uses a Lab-style color mode. Convert only according to the target print, design, or archive workflow.";
  }
  return "The color mode could not be classified from the file headers. Use a dedicated desktop prepress tool for high-risk print handoff.";
}

function formatComponentIds(ids: number[]) {
  const printable = ids.map((id) =>
    id >= 32 && id <= 126 ? String.fromCharCode(id) : String(id)
  );
  return printable.join("");
}

function formatAdobeTransform(transform: number | undefined) {
  if (transform === 0) return "0 (unknown/RGB or CMYK, no transform)";
  if (transform === 1) return "1 (YCbCr)";
  if (transform === 2) return "2 (YCCK)";
  if (typeof transform === "number") return `${transform} (unknown)`;
  return "Missing";
}

function formatPngColorType(colorType: number) {
  const labels: Record<number, string> = {
    0: "grayscale",
    2: "truecolor RGB",
    3: "indexed color",
    4: "grayscale with alpha",
    6: "truecolor RGB with alpha",
  };

  return labels[colorType] ?? "unknown";
}

function formatTiffPhotometric(value: number) {
  const labels: Record<number, string> = {
    0: "WhiteIsZero grayscale",
    1: "BlackIsZero grayscale",
    2: "RGB",
    3: "Palette color",
    5: "Separated CMYK",
    6: "YCbCr",
    8: "CIELab",
    9: "ICCLab",
    10: "ITULab",
  };

  return labels[value] ?? "unknown";
}

function readAscii(view: DataView, offset: number, length: number) {
  const chars: string[] = [];
  for (
    let index = 0;
    index < length && offset + index < view.byteLength;
    index += 1
  ) {
    chars.push(String.fromCharCode(view.getUint8(offset + index)));
  }
  return chars.join("");
}

function readUint24Little(view: DataView, offset: number) {
  return (
    view.getUint8(offset) |
    (view.getUint8(offset + 1) << 8) |
    (view.getUint8(offset + 2) << 16)
  );
}
