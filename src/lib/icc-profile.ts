import {
  readExifViewerMetadata,
  type ExifViewerMetadataGroup,
  type ExifViewerMetadataItem,
} from "./exif-viewer";

export type IccProfileFileCategory = "image" | "profile";

export type IccProfileSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  category: IccProfileFileCategory;
  notes: string;
};

export type IccProfileResult = {
  fileName: string;
  fileTypeLabel: string;
  sourceCategory: IccProfileFileCategory;
  groups: ExifViewerMetadataGroup[];
  hasProfile: boolean;
  profileFieldCount: number;
  profileSummary: IccProfileSummaryItem[];
  warnings: string[];
};

export type IccProfileSummaryItem = {
  label: string;
  value: string;
};

type FileLike = {
  name: string;
  type: string;
  size: number;
  lastModified?: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

const fileDetailsGroupTitle = "File details";

export const iccProfileSupportedFileTypes: IccProfileSupportedFileType[] = [
  {
    extension: ".icc",
    label: "ICC profile",
    mimeTypes: ["application/vnd.iccprofile", "application/octet-stream"],
    category: "profile",
    notes: "Standalone ICC color profile file.",
  },
  {
    extension: ".icm",
    label: "ICM profile",
    mimeTypes: ["application/vnd.iccprofile", "application/octet-stream"],
    category: "profile",
    notes: "Windows-style ICC color profile file extension.",
  },
  {
    extension: ".jpg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    category: "image",
    notes: "Common photo format that can embed ICC color profiles.",
  },
  {
    extension: ".jpeg",
    label: "JPEG image",
    mimeTypes: ["image/jpeg"],
    category: "image",
    notes: "Same ICC profile handling as .jpg files.",
  },
  {
    extension: ".png",
    label: "PNG image",
    mimeTypes: ["image/png"],
    category: "image",
    notes: "Can include ICC profile chunks and other color metadata.",
  },
  {
    extension: ".webp",
    label: "WebP image",
    mimeTypes: ["image/webp"],
    category: "image",
    notes: "Can contain ICC, EXIF, and XMP metadata chunks.",
  },
  {
    extension: ".tif",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    category: "image",
    notes: "Print and scanning workflows often preserve ICC profiles.",
  },
  {
    extension: ".tiff",
    label: "TIFF image",
    mimeTypes: ["image/tiff"],
    category: "image",
    notes: "Same ICC profile handling as .tif files.",
  },
  {
    extension: ".heic",
    label: "HEIC image",
    mimeTypes: ["image/heic", "image/heic-sequence"],
    category: "image",
    notes: "Phone photo container that can carry color profile metadata.",
  },
  {
    extension: ".heif",
    label: "HEIF image",
    mimeTypes: ["image/heif", "image/heif-sequence"],
    category: "image",
    notes: "Related HEIF image container with profile metadata support.",
  },
  {
    extension: ".avif",
    label: "AVIF image",
    mimeTypes: ["image/avif"],
    category: "image",
    notes: "Modern image format that can carry ICC profile metadata.",
  },
];

const supportedByExtension = new Map(
  iccProfileSupportedFileTypes.map((type) => [
    type.extension.toLowerCase(),
    type,
  ])
);

const supportedByMimeType = new Map(
  iccProfileSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => [mimeType.toLowerCase(), type] as const)
  )
);

export function getIccProfileAcceptValue() {
  const extensions = iccProfileSupportedFileTypes.map((type) => type.extension);
  const mimeTypes = iccProfileSupportedFileTypes.flatMap(
    (type) => type.mimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectIccProfileFileSupport(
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

export async function readIccProfileMetadata(
  file: FileLike
): Promise<IccProfileResult> {
  const supportedType = detectIccProfileFileSupport(file);

  if (!supportedType) {
    throw new Error("Unsupported file type.");
  }

  if (supportedType.category === "profile") {
    return readStandaloneProfile(file, supportedType);
  }

  return readEmbeddedImageProfile(file, supportedType);
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

async function readStandaloneProfile(
  file: FileLike,
  supportedType: IccProfileSupportedFileType
): Promise<IccProfileResult> {
  const arrayBuffer = await file.arrayBuffer();
  const warnings: string[] = [];
  const parsed = parseStandaloneIccProfile(arrayBuffer, warnings);
  const groups = [
    createFileDetailsGroup(file, supportedType, arrayBuffer.byteLength),
    ...parsed.groups,
  ];
  const profileFieldCount = parsed.groups.reduce(
    (sum, group) => sum + group.items.length,
    0
  );

  return {
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    sourceCategory: supportedType.category,
    groups,
    hasProfile: true,
    profileFieldCount,
    profileSummary: buildSummary(parsed.groups),
    warnings,
  };
}

async function readEmbeddedImageProfile(
  file: FileLike,
  supportedType: IccProfileSupportedFileType
): Promise<IccProfileResult> {
  const metadata = await readExifViewerMetadata(file);
  const fileDetails = metadata.groups.find(
    (group) => group.title === fileDetailsGroupTitle
  );
  const iccGroups = metadata.groups.filter((group) => isIccProfileGroup(group));
  const groups = [...(fileDetails ? [fileDetails] : []), ...iccGroups];
  const profileFieldCount = iccGroups.reduce(
    (sum, group) => sum + group.items.length,
    0
  );
  const warnings = [...metadata.warnings];

  if (profileFieldCount === 0) {
    warnings.push("No readable embedded ICC color profile was found.");
  }

  return {
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    sourceCategory: supportedType.category,
    groups,
    hasProfile: profileFieldCount > 0,
    profileFieldCount,
    profileSummary: buildSummary(iccGroups),
    warnings,
  };
}

function isIccProfileGroup(group: ExifViewerMetadataGroup) {
  const title = group.title.toLowerCase();
  return title.includes("icc") || title.includes("color profile");
}

function createFileDetailsGroup(
  file: FileLike,
  supportedType: IccProfileSupportedFileType,
  byteLength: number
): ExifViewerMetadataGroup {
  const items: ExifViewerMetadataItem[] = [
    { label: "File name", value: file.name, important: true },
    { label: "Detected type", value: supportedType.label, important: true },
    { label: "Extension", value: supportedType.extension },
    { label: "MIME type", value: file.type || "Not provided" },
    { label: "Size", value: formatBytes(file.size || byteLength) },
  ];

  if (typeof file.lastModified === "number" && file.lastModified > 0) {
    items.push({
      label: "Last modified",
      value: new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(file.lastModified)),
    });
  }

  return {
    title: fileDetailsGroupTitle,
    description:
      "Basic properties from the selected local file before ICC metadata is interpreted.",
    items,
  };
}

function parseStandaloneIccProfile(
  arrayBuffer: ArrayBuffer,
  warnings: string[]
) {
  if (arrayBuffer.byteLength < 132) {
    throw new Error("This file is too small to be a valid ICC profile.");
  }

  const view = new DataView(arrayBuffer);
  const declaredSize = view.getUint32(0, false);
  const profileSignature = readAscii(view, 36, 4);

  if (profileSignature !== "acsp") {
    throw new Error("This file does not contain the ICC profile signature.");
  }

  if (declaredSize > arrayBuffer.byteLength) {
    warnings.push(
      `The ICC header declares ${formatBytes(
        declaredSize
      )}, but the selected file is ${formatBytes(arrayBuffer.byteLength)}.`
    );
  }

  const headerGroup: ExifViewerMetadataGroup = {
    title: "ICC profile header",
    description: "Header fields from the standalone ICC or ICM profile file.",
    items: [
      {
        label: "Profile size",
        value: formatBytes(declaredSize),
        important: true,
      },
      { label: "CMM type", value: signatureOrUnset(readAscii(view, 4, 4)) },
      {
        label: "Profile version",
        value: formatIccVersion(
          view.getUint8(8),
          view.getUint8(9),
          view.getUint8(10)
        ),
        important: true,
      },
      {
        label: "Profile/device class",
        value: formatProfileClass(readAscii(view, 12, 4)),
        important: true,
      },
      {
        label: "Color space",
        value: formatColorSpace(readAscii(view, 16, 4)),
        important: true,
      },
      {
        label: "Profile connection space",
        value: formatColorSpace(readAscii(view, 20, 4)),
        important: true,
      },
      { label: "Created", value: formatIccDate(view, 24) },
      { label: "File signature", value: profileSignature },
      {
        label: "Primary platform",
        value: signatureOrUnset(readAscii(view, 40, 4)),
      },
      {
        label: "Profile flags",
        value: formatHex(view.getUint32(44, false), 8),
      },
      {
        label: "Device manufacturer",
        value: signatureOrUnset(readAscii(view, 48, 4)),
      },
      {
        label: "Device model",
        value: signatureOrUnset(readAscii(view, 52, 4)),
      },
      {
        label: "Device attributes",
        value: `${formatHex(view.getUint32(56, false), 8)} ${formatHex(
          view.getUint32(60, false),
          8
        )}`,
      },
      {
        label: "Rendering intent",
        value: formatRenderingIntent(view.getUint32(64, false)),
        important: true,
      },
      {
        label: "PCS illuminant",
        value: formatXyzNumber(view, 68),
      },
      {
        label: "Profile creator",
        value: signatureOrUnset(readAscii(view, 80, 4)),
      },
      { label: "Profile ID", value: readHex(view, 84, 16) },
    ].filter((item) => item.value),
  };

  const tagCount = view.getUint32(128, false);
  const tagItems: ExifViewerMetadataItem[] = [
    { label: "Tag count", value: String(tagCount), important: true },
  ];
  const tagTableEnd = 132 + tagCount * 12;

  if (tagTableEnd > arrayBuffer.byteLength) {
    warnings.push("The ICC tag table is truncated.");
  } else {
    for (let index = 0; index < tagCount; index += 1) {
      const entryOffset = 132 + index * 12;
      const signature = readAscii(view, entryOffset, 4);
      const offset = view.getUint32(entryOffset + 4, false);
      const size = view.getUint32(entryOffset + 8, false);
      const parsedValue = parseIccTagValue(view, offset, size);
      tagItems.push({
        label: `${signature} tag`,
        value: parsedValue
          ? `${parsedValue} (${formatBytes(size)} at byte ${offset})`
          : `${formatBytes(size)} at byte ${offset}`,
      });
    }
  }

  const tagGroup: ExifViewerMetadataGroup = {
    title: "ICC profile tags",
    description:
      "Profile tag table entries. Text-like and numeric tags are summarized when they can be decoded safely in the browser.",
    items: tagItems,
  };

  return {
    groups: [headerGroup, tagGroup],
  };
}

function buildSummary(groups: ExifViewerMetadataGroup[]) {
  const wantedLabels = [
    "Profile description",
    "Profile Version",
    "Profile version",
    "Profile/device class",
    "Color Space",
    "Color space",
    "Profile Connection Space",
    "Profile connection space",
    "Rendering Intent",
    "Rendering intent",
    "Device Manufacturer",
    "Device manufacturer",
    "Device Model",
    "Device model",
    "Tag count",
  ];
  const items = groups.flatMap((group) => group.items);
  const summary: IccProfileSummaryItem[] = [];

  for (const label of wantedLabels) {
    const match = items.find(
      (item) => item.label.toLowerCase() === label.toLowerCase()
    );
    if (match && !summary.some((item) => item.label === match.label)) {
      summary.push({ label: match.label, value: match.value });
    }
  }

  if (summary.length > 0) return summary.slice(0, 8);

  return items
    .filter((item) => item.important)
    .map((item) => ({ label: item.label, value: item.value }))
    .slice(0, 8);
}

function parseIccTagValue(view: DataView, offset: number, size: number) {
  if (offset < 0 || size < 8 || offset + size > view.byteLength) {
    return "";
  }

  const type = readAscii(view, offset, 4);

  if (type === "desc") {
    const length = view.getUint32(offset + 8, false);
    if (length > 0 && offset + 12 + length <= offset + size) {
      return readAscii(view, offset + 12, length)
        .replace(/\0+$/g, "")
        .trim();
    }
  }

  if (type === "mluc") {
    const count = view.getUint32(offset + 8, false);
    const recordSize = view.getUint32(offset + 12, false);
    if (
      count > 0 &&
      recordSize >= 12 &&
      offset + 16 + recordSize <= offset + size
    ) {
      const recordOffset = offset + 16;
      const language = readAscii(view, recordOffset, 2);
      const country = readAscii(view, recordOffset + 2, 2);
      const length = view.getUint32(recordOffset + 4, false);
      const stringOffset = view.getUint32(recordOffset + 8, false);
      const absoluteTextOffset = offset + stringOffset;
      if (absoluteTextOffset + length <= offset + size) {
        const text = readUtf16Be(view, absoluteTextOffset, length).trim();
        return `${text} (${language}-${country})`;
      }
    }
  }

  if (type === "text") {
    return readAscii(view, offset + 8, size - 8)
      .replace(/\0+$/g, "")
      .trim();
  }

  if (type === "sig" && size >= 12) {
    return signatureOrUnset(readAscii(view, offset + 8, 4));
  }

  if (type === "XYZ ") {
    const values: string[] = [];
    for (
      let valueOffset = offset + 8;
      valueOffset + 12 <= offset + size;
      valueOffset += 12
    ) {
      values.push(formatXyzNumber(view, valueOffset));
      if (values.length === 3) break;
    }
    return values.join("; ");
  }

  if (type === "curv" && size >= 12) {
    const count = view.getUint32(offset + 8, false);
    if (count === 0) return "identity curve";
    if (count === 1 && size >= 14) {
      return `gamma ${(view.getUint16(offset + 12, false) / 256).toFixed(4)}`;
    }
    return `${count} curve value${count === 1 ? "" : "s"}`;
  }

  return type.trim() ? `${type} type` : "";
}

function readAscii(view: DataView, offset: number, length: number) {
  const chars: string[] = [];
  for (
    let index = 0;
    index < length && offset + index < view.byteLength;
    index += 1
  ) {
    const code = view.getUint8(offset + index);
    chars.push(code >= 32 && code <= 126 ? String.fromCharCode(code) : "\0");
  }
  return chars.join("");
}

function readUtf16Be(view: DataView, offset: number, byteLength: number) {
  const chars: string[] = [];
  for (let index = 0; index + 1 < byteLength; index += 2) {
    const code = view.getUint16(offset + index, false);
    if (code > 0) chars.push(String.fromCharCode(code));
  }
  return chars.join("");
}

function readHex(view: DataView, offset: number, length: number) {
  const bytes: string[] = [];
  for (
    let index = 0;
    index < length && offset + index < view.byteLength;
    index += 1
  ) {
    bytes.push(
      view
        .getUint8(offset + index)
        .toString(16)
        .padStart(2, "0")
    );
  }
  return bytes.join("");
}

function signatureOrUnset(signature: string) {
  const clean = signature.replace(/\0/g, "").trim();
  return clean || "Not set";
}

function formatIccVersion(major: number, minorByte: number, bugfix: number) {
  return `${major}.${minorByte >> 4}.${minorByte & 0x0f}.${bugfix}`;
}

function formatIccDate(view: DataView, offset: number) {
  const year = view.getUint16(offset, false);
  const month = view.getUint16(offset + 2, false);
  const day = view.getUint16(offset + 4, false);
  const hour = view.getUint16(offset + 6, false);
  const minute = view.getUint16(offset + 8, false);
  const second = view.getUint16(offset + 10, false);

  if (!year || !month || !day) return "Not set";

  return `${String(year).padStart(4, "0")}-${String(month).padStart(
    2,
    "0"
  )}-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
}

function formatProfileClass(signature: string) {
  const labels: Record<string, string> = {
    scnr: "Input device profile",
    mntr: "Display device profile",
    prtr: "Output device profile",
    link: "DeviceLink profile",
    spac: "Color space conversion profile",
    abst: "Abstract profile",
    nmcl: "Named color profile",
  };

  return `${labels[signature] ?? "Unknown profile class"} (${signature})`;
}

function formatColorSpace(signature: string) {
  const clean = signature.trim();
  const labels: Record<string, string> = {
    RGB: "RGB",
    CMYK: "CMYK",
    GRAY: "Gray",
    Lab: "CIELAB",
    XYZ: "CIEXYZ",
    Luv: "CIELUV",
    YCbCr: "YCbCr",
    HSV: "HSV",
    HLS: "HLS",
    Yxy: "CIEYxy",
  };

  return labels[clean]
    ? `${labels[clean]} (${clean})`
    : signatureOrUnset(signature);
}

function formatRenderingIntent(intent: number) {
  const labels = [
    "Perceptual",
    "Media-relative colorimetric",
    "Saturation",
    "ICC-absolute colorimetric",
  ];

  return labels[intent]
    ? `${labels[intent]} (${intent})`
    : `Unknown (${intent})`;
}

function formatXyzNumber(view: DataView, offset: number) {
  const x = readS15Fixed16(view, offset);
  const y = readS15Fixed16(view, offset + 4);
  const z = readS15Fixed16(view, offset + 8);

  return `X ${x.toFixed(4)}, Y ${y.toFixed(4)}, Z ${z.toFixed(4)}`;
}

function readS15Fixed16(view: DataView, offset: number) {
  return view.getInt32(offset, false) / 65536;
}

function formatHex(value: number, length: number) {
  return `0x${value.toString(16).padStart(length, "0")}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}
