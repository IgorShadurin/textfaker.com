export type DpiPpiFileCategory = "image";

export type DpiPpiSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  category: DpiPpiFileCategory;
  notes: string;
};

export type DpiPpiDensityRecord = {
  source: string;
  x: number;
  y: number;
  unit: "ppi" | "pixels-per-centimeter" | "pixels-per-meter" | "aspect-ratio";
  xPpi?: number;
  yPpi?: number;
  unitLabel: string;
  note: string;
};

export type DpiPpiResult = {
  fileName: string;
  fileTypeLabel: string;
  width?: number;
  height?: number;
  densityRecords: DpiPpiDensityRecord[];
  hasDensityMetadata: boolean;
  printSizes: DpiPpiPrintSize[];
  warnings: string[];
};

export type DpiPpiPrintSize = {
  label: string;
  widthInches: number;
  heightInches: number;
};

type FileLike = {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

type ImageFacts = {
  width?: number;
  height?: number;
  densityRecords: DpiPpiDensityRecord[];
  warnings: string[];
};

const inchesPerMeter = 0.0254;

export const dpiPpiSupportedFileTypes: DpiPpiSupportedFileType[] = [
  {
    extension: ".jpg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    category: "image",
    notes: "Reads JFIF density and EXIF XResolution/YResolution tags.",
  },
  {
    extension: ".jpeg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    category: "image",
    notes: "Same density metadata handling as .jpg files.",
  },
  {
    extension: ".png",
    label: "PNG image",
    mimeTypes: ["image/png"],
    category: "image",
    notes: "Reads pHYs physical pixel dimension metadata when present.",
  },
  {
    extension: ".webp",
    label: "WebP image",
    mimeTypes: ["image/webp"],
    category: "image",
    notes: "Reads WebP canvas size and EXIF resolution tags when present.",
  },
  {
    extension: ".tif",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    category: "image",
    notes: "Reads TIFF XResolution, YResolution, and ResolutionUnit tags.",
  },
  {
    extension: ".tiff",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    category: "image",
    notes: "Same density metadata handling as .tif files.",
  },
];

const supportedByExtension = new Map(
  dpiPpiSupportedFileTypes.map((type) => [type.extension, type])
);

const supportedByMimeType = new Map(
  dpiPpiSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => [mimeType.toLowerCase(), type] as const)
  )
);

export function getDpiPpiAcceptValue() {
  const extensions = dpiPpiSupportedFileTypes.map((type) => type.extension);
  const mimeTypes = dpiPpiSupportedFileTypes.flatMap((type) => type.mimeTypes);

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectDpiPpiFileSupport(file: Pick<FileLike, "name" | "type">) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export async function readDpiPpiMetadata(
  file: FileLike
): Promise<DpiPpiResult> {
  const supportedType = detectDpiPpiFileSupport(file);

  if (!supportedType) {
    throw new Error("Unsupported file type.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const facts = readImageFacts(arrayBuffer, supportedType.extension);
  const densityRecords = dedupeDensityRecords(facts.densityRecords);
  const canonical = pickCanonicalDensity(densityRecords);

  return {
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    width: facts.width,
    height: facts.height,
    densityRecords,
    hasDensityMetadata: densityRecords.some(
      (record) =>
        typeof record.xPpi === "number" || record.unit === "aspect-ratio"
    ),
    printSizes:
      canonical && facts.width && facts.height
        ? buildPrintSizes(facts.width, facts.height, canonical)
        : [],
    warnings: facts.warnings,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function readImageFacts(
  arrayBuffer: ArrayBuffer,
  extension: string
): ImageFacts {
  const view = new DataView(arrayBuffer);

  if (isJpeg(view)) return readJpegFacts(view);
  if (isPng(view)) return readPngFacts(view);
  if (isWebP(view)) return readWebPFacts(view);
  if (isTiff(view)) return readTiffFacts(view);

  return {
    densityRecords: [],
    warnings: [
      `${extension.toUpperCase()} could not be recognized by signature.`,
    ],
  };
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

function isTiff(view: DataView) {
  if (view.byteLength < 8) return false;
  const marker = readAscii(view, 0, 2);
  const littleEndian = marker === "II";
  const bigEndian = marker === "MM";
  if (!littleEndian && !bigEndian) return false;

  return view.getUint16(2, littleEndian) === 42;
}

function readJpegFacts(view: DataView): ImageFacts {
  const facts: ImageFacts = { densityRecords: [], warnings: [] };
  let offset = 2;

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

    if (marker === 0xe0) {
      const density = readJfifDensity(view, dataOffset, dataLength);
      if (density) facts.densityRecords.push(density);
    }

    if (marker === 0xe1) {
      const exif = parseExifSegment(
        view,
        dataOffset,
        dataLength,
        "EXIF metadata"
      );
      facts.densityRecords.push(...exif.densityRecords);
      facts.warnings.push(...exif.warnings);
    }

    if (isJpegStartOfFrame(marker) && dataLength >= 6) {
      facts.height = view.getUint16(dataOffset + 1, false);
      facts.width = view.getUint16(dataOffset + 3, false);
    }

    offset = dataOffset + dataLength;
  }

  return facts;
}

function readJfifDensity(
  view: DataView,
  offset: number,
  length: number
): DpiPpiDensityRecord | null {
  if (length < 12 || readAscii(view, offset, 5) !== "JFIF\0") return null;

  const unit = view.getUint8(offset + 7);
  const xDensity = view.getUint16(offset + 8, false);
  const yDensity = view.getUint16(offset + 10, false);

  if (!xDensity || !yDensity) return null;

  if (unit === 1) {
    return densityRecord({
      source: "JPEG JFIF density",
      x: xDensity,
      y: yDensity,
      unit: "ppi",
      xPpi: xDensity,
      yPpi: yDensity,
      unitLabel: "pixels per inch",
      note: "JFIF density uses inch units, commonly shown as image DPI/PPI.",
    });
  }

  if (unit === 2) {
    return densityRecord({
      source: "JPEG JFIF density",
      x: xDensity,
      y: yDensity,
      unit: "pixels-per-centimeter",
      xPpi: xDensity * 2.54,
      yPpi: yDensity * 2.54,
      unitLabel: "pixels per centimeter",
      note: "JFIF density uses centimeter units; PPI is converted by multiplying by 2.54.",
    });
  }

  return densityRecord({
    source: "JPEG JFIF density",
    x: xDensity,
    y: yDensity,
    unit: "aspect-ratio",
    unitLabel: "no absolute unit",
    note: "JFIF unit 0 stores pixel aspect ratio only, not real DPI/PPI.",
  });
}

function isJpegStartOfFrame(marker: number) {
  return (
    marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
  );
}

function readPngFacts(view: DataView): ImageFacts {
  const facts: ImageFacts = { densityRecords: [], warnings: [] };
  let offset = 8;

  while (offset + 12 <= view.byteLength) {
    const length = view.getUint32(offset, false);
    const type = readAscii(view, offset + 4, 4);
    const dataOffset = offset + 8;
    const nextOffset = dataOffset + length + 4;

    if (dataOffset + length > view.byteLength) {
      facts.warnings.push("PNG chunk table is truncated.");
      break;
    }

    if (type === "IHDR" && length >= 8) {
      facts.width = view.getUint32(dataOffset, false);
      facts.height = view.getUint32(dataOffset + 4, false);
    }

    if (type === "pHYs" && length >= 9) {
      const xPixelsPerUnit = view.getUint32(dataOffset, false);
      const yPixelsPerUnit = view.getUint32(dataOffset + 4, false);
      const unit = view.getUint8(dataOffset + 8);

      if (unit === 1) {
        facts.densityRecords.push(
          densityRecord({
            source: "PNG pHYs chunk",
            x: xPixelsPerUnit,
            y: yPixelsPerUnit,
            unit: "pixels-per-meter",
            xPpi: xPixelsPerUnit * inchesPerMeter,
            yPpi: yPixelsPerUnit * inchesPerMeter,
            unitLabel: "pixels per meter",
            note: "PNG pHYs stores pixels per meter; PPI is converted by multiplying by 0.0254.",
          })
        );
      } else {
        facts.densityRecords.push(
          densityRecord({
            source: "PNG pHYs chunk",
            x: xPixelsPerUnit,
            y: yPixelsPerUnit,
            unit: "aspect-ratio",
            unitLabel: "unit unknown",
            note: "PNG pHYs unit 0 stores pixel aspect ratio only, not real DPI/PPI.",
          })
        );
      }
    }

    if (type === "IEND") break;
    offset = nextOffset;
  }

  return facts;
}

function readWebPFacts(view: DataView): ImageFacts {
  const facts: ImageFacts = { densityRecords: [], warnings: [] };
  let offset = 12;

  while (offset + 8 <= view.byteLength) {
    const type = readAscii(view, offset, 4);
    const length = view.getUint32(offset + 4, true);
    const dataOffset = offset + 8;
    const paddedLength = length + (length % 2);

    if (dataOffset + length > view.byteLength) {
      facts.warnings.push("WebP chunk table is truncated.");
      break;
    }

    if (type === "VP8X" && length >= 10) {
      facts.width = readUint24Little(view, dataOffset + 4) + 1;
      facts.height = readUint24Little(view, dataOffset + 7) + 1;
    }

    if (type === "EXIF") {
      const exif = parseExifSegment(
        view,
        dataOffset,
        length,
        "WebP EXIF chunk"
      );
      facts.densityRecords.push(...exif.densityRecords);
      facts.warnings.push(...exif.warnings);
    }

    offset = dataOffset + paddedLength;
  }

  return facts;
}

function readTiffFacts(view: DataView): ImageFacts {
  const parsed = parseTiffData(view, 0, "TIFF metadata");

  return {
    width: parsed.width,
    height: parsed.height,
    densityRecords: parsed.densityRecords,
    warnings: parsed.warnings,
  };
}

function parseExifSegment(
  view: DataView,
  offset: number,
  length: number,
  source: string
) {
  const warnings: string[] = [];
  let tiffOffset = offset;

  if (length >= 6 && readAscii(view, offset, 6) === "Exif\0\0") {
    tiffOffset = offset + 6;
  }

  if (tiffOffset + 8 > offset + length) {
    warnings.push(`${source} is too small to contain TIFF resolution tags.`);
    return { densityRecords: [], warnings };
  }

  try {
    return parseTiffData(view, tiffOffset, source);
  } catch (error) {
    warnings.push(
      error instanceof Error
        ? `${source} could not be parsed: ${error.message}`
        : `${source} could not be parsed.`
    );
    return { densityRecords: [], warnings };
  }
}

function parseTiffData(view: DataView, tiffOffset: number, source: string) {
  const warnings: string[] = [];
  const marker = readAscii(view, tiffOffset, 2);
  const littleEndian = marker === "II";
  const bigEndian = marker === "MM";

  if (!littleEndian && !bigEndian) {
    throw new Error("TIFF byte order is missing.");
  }

  if (view.getUint16(tiffOffset + 2, littleEndian) !== 42) {
    throw new Error("TIFF magic number is missing.");
  }

  const firstIfdOffset = view.getUint32(tiffOffset + 4, littleEndian);
  const tags = readTiffIfd(view, tiffOffset, firstIfdOffset, littleEndian);
  const xResolution = tags.get(0x011a);
  const yResolution = tags.get(0x011b);
  const resolutionUnit = tags.get(0x0128);
  const width = tags.get(0x0100);
  const height = tags.get(0x0101);
  const densityRecords: DpiPpiDensityRecord[] = [];

  if (typeof xResolution === "number" && typeof yResolution === "number") {
    const unitCode = typeof resolutionUnit === "number" ? resolutionUnit : 2;
    densityRecords.push(
      densityFromResolutionTags(xResolution, yResolution, unitCode, source)
    );
  } else if (xResolution || yResolution || resolutionUnit) {
    warnings.push(`${source} has incomplete resolution tags.`);
  }

  return {
    width: typeof width === "number" ? width : undefined,
    height: typeof height === "number" ? height : undefined,
    densityRecords,
    warnings,
  };
}

function readTiffIfd(
  view: DataView,
  tiffOffset: number,
  ifdOffset: number,
  littleEndian: boolean
) {
  const values = new Map<number, number | string>();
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
  if (count !== 1) return undefined;

  if (type === 3) return view.getUint16(valueOffset, littleEndian);
  if (type === 4) return view.getUint32(valueOffset, littleEndian);
  if (type === 5) {
    const rationalOffset =
      tiffOffset + view.getUint32(valueOffset, littleEndian);
    if (rationalOffset + 8 > view.byteLength) return undefined;

    const numerator = view.getUint32(rationalOffset, littleEndian);
    const denominator = view.getUint32(rationalOffset + 4, littleEndian);
    return denominator ? numerator / denominator : undefined;
  }

  return undefined;
}

function densityFromResolutionTags(
  xResolution: number,
  yResolution: number,
  unitCode: number,
  source: string
) {
  if (unitCode === 3) {
    return densityRecord({
      source,
      x: xResolution,
      y: yResolution,
      unit: "pixels-per-centimeter",
      xPpi: xResolution * 2.54,
      yPpi: yResolution * 2.54,
      unitLabel: "pixels per centimeter",
      note: "ResolutionUnit is centimeters; PPI is converted by multiplying by 2.54.",
    });
  }

  if (unitCode === 2) {
    return densityRecord({
      source,
      x: xResolution,
      y: yResolution,
      unit: "ppi",
      xPpi: xResolution,
      yPpi: yResolution,
      unitLabel: "pixels per inch",
      note: "ResolutionUnit is inches, commonly shown as image DPI/PPI.",
    });
  }

  return densityRecord({
    source,
    x: xResolution,
    y: yResolution,
    unit: "aspect-ratio",
    unitLabel: "no absolute unit",
    note: "ResolutionUnit has no absolute unit, so these values are not real DPI/PPI.",
  });
}

function densityRecord(record: DpiPpiDensityRecord): DpiPpiDensityRecord {
  return {
    ...record,
    xPpi:
      typeof record.xPpi === "number" ? roundDensity(record.xPpi) : undefined,
    yPpi:
      typeof record.yPpi === "number" ? roundDensity(record.yPpi) : undefined,
  };
}

function dedupeDensityRecords(records: DpiPpiDensityRecord[]) {
  const seen = new Set<string>();
  const unique: DpiPpiDensityRecord[] = [];

  for (const record of records) {
    const key = `${record.source}-${record.x}-${record.y}-${record.unit}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(record);
    }
  }

  return unique;
}

function pickCanonicalDensity(records: DpiPpiDensityRecord[]) {
  return records.find(
    (record) =>
      typeof record.xPpi === "number" && typeof record.yPpi === "number"
  );
}

function buildPrintSizes(
  width: number,
  height: number,
  density: DpiPpiDensityRecord
) {
  if (!density.xPpi || !density.yPpi) return [];

  return [
    {
      label: "At embedded PPI",
      widthInches: roundSize(width / density.xPpi),
      heightInches: roundSize(height / density.yPpi),
    },
    {
      label: "At 300 PPI",
      widthInches: roundSize(width / 300),
      heightInches: roundSize(height / 300),
    },
    {
      label: "At 150 PPI",
      widthInches: roundSize(width / 150),
      heightInches: roundSize(height / 150),
    },
  ];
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

function roundDensity(value: number) {
  return Math.round(value * 100) / 100;
}

function roundSize(value: number) {
  return Math.round(value * 100) / 100;
}
