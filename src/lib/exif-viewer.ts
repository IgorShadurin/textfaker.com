import { readVideoMetadata } from "@/lib/video-gps-metadata";

export type ExifViewerFileCategory =
  | "image"
  | "video"
  | "pdf"
  | "svg"
  | "sidecar"
  | "text";

export type ExifViewerSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  category: ExifViewerFileCategory;
  notes: string;
};

export type ExifViewerSupportedFileGroup = {
  title: string;
  description: string;
  fileTypes: ExifViewerSupportedFileType[];
};

export type ExifViewerMetadataItem = {
  label: string;
  value: string;
  important?: boolean;
};

export type ExifViewerMetadataGroup = {
  title: string;
  description: string;
  items: ExifViewerMetadataItem[];
};

export type ExifViewerResult = {
  fileName: string;
  fileTypeLabel: string;
  category: ExifViewerFileCategory;
  groups: ExifViewerMetadataGroup[];
  metadataItemCount: number;
  embeddedMetadataItemCount: number;
  warnings: string[];
};

type FileLike = {
  name: string;
  type: string;
  size: number;
  lastModified?: number;
  arrayBuffer(): Promise<ArrayBuffer>;
  slice?: (
    start?: number,
    end?: number
  ) => { arrayBuffer(): Promise<ArrayBuffer> };
};

export const exifViewerSupportedFileGroups: ExifViewerSupportedFileGroup[] = [
  {
    title: "Photos and images",
    description:
      "Image files can expose EXIF, GPS, XMP, IPTC, ICC, MPF, MakerNote, dimensions, and other embedded metadata when present.",
    fileTypes: [
      {
        extension: ".jpg",
        label: "JPEG image",
        mimeTypes: ["image/jpeg"],
        category: "image",
        notes: "Common camera and phone photo format with broad EXIF support.",
      },
      {
        extension: ".jpeg",
        label: "JPEG image",
        mimeTypes: ["image/jpeg"],
        category: "image",
        notes: "Same metadata handling as .jpg files.",
      },
      {
        extension: ".jxl",
        label: "JPEG XL image",
        mimeTypes: ["image/jxl"],
        category: "image",
        notes:
          "Reads available Exif or XMP metadata when the browser library can decode the container.",
      },
      {
        extension: ".dng",
        label: "DNG raw image",
        mimeTypes: ["image/x-adobe-dng"],
        category: "image",
        notes:
          "Reads TIFF/EXIF-style metadata from DNG files when the header is browser-readable.",
      },
      {
        extension: ".tif",
        label: "TIFF image",
        mimeTypes: ["image/tiff"],
        category: "image",
        notes: "Often used by scanners, archives, and editing workflows.",
      },
      {
        extension: ".tiff",
        label: "TIFF image",
        mimeTypes: ["image/tiff"],
        category: "image",
        notes: "Same metadata handling as .tif files.",
      },
      {
        extension: ".png",
        label: "PNG image",
        mimeTypes: ["image/png"],
        category: "image",
        notes:
          "Can contain XMP, ICC, image dimensions, and sometimes Exif chunks.",
      },
      {
        extension: ".heic",
        label: "HEIC image",
        mimeTypes: ["image/heic", "image/heic-sequence"],
        category: "image",
        notes: "Common iPhone photo container with Exif and GPS support.",
      },
      {
        extension: ".heif",
        label: "HEIF image",
        mimeTypes: ["image/heif", "image/heif-sequence"],
        category: "image",
        notes:
          "Related HEIF container with Exif, XMP, ICC, and thumbnail support.",
      },
      {
        extension: ".avif",
        label: "AVIF image",
        mimeTypes: ["image/avif"],
        category: "image",
        notes: "Can contain Exif, XMP, ICC, and thumbnail metadata.",
      },
      {
        extension: ".webp",
        label: "WebP image",
        mimeTypes: ["image/webp"],
        category: "image",
        notes: "Can contain Exif, XMP, ICC, thumbnail, and image details.",
      },
      {
        extension: ".gif",
        label: "GIF image",
        mimeTypes: ["image/gif"],
        category: "image",
        notes:
          "Shows GIF header and image details; EXIF does not apply to GIF.",
      },
    ],
  },
  {
    title: "Videos",
    description:
      "Video files are checked for readable QuickTime, ISO-style, and container-level location strings plus file-level details.",
    fileTypes: [
      {
        extension: ".mov",
        label: "QuickTime movie",
        mimeTypes: ["video/quicktime"],
        category: "video",
        notes:
          "Common iPhone video format; can include ISO 6709 location strings.",
      },
      {
        extension: ".mp4",
        label: "MP4 video",
        mimeTypes: ["video/mp4"],
        category: "video",
        notes:
          "Checks for readable QuickTime/ISO media metadata stored in the file.",
      },
      {
        extension: ".m4v",
        label: "M4V video",
        mimeTypes: ["video/x-m4v", "video/mp4"],
        category: "video",
        notes: "Apple-style MP4 variant with similar metadata handling.",
      },
      {
        extension: ".3gp",
        label: "3GP video",
        mimeTypes: ["video/3gpp"],
        category: "video",
        notes: "Mobile video container checked for readable location strings.",
      },
      {
        extension: ".3g2",
        label: "3G2 video",
        mimeTypes: ["video/3gpp2"],
        category: "video",
        notes: "Mobile video container checked for readable location strings.",
      },
      {
        extension: ".qt",
        label: "QuickTime file",
        mimeTypes: ["video/quicktime"],
        category: "video",
        notes: "Legacy QuickTime extension checked with the MOV parser path.",
      },
      {
        extension: ".avi",
        label: "AVI video",
        mimeTypes: ["video/x-msvideo", "video/avi"],
        category: "video",
        notes:
          "Scans common AVI files for readable location strings when present.",
      },
      {
        extension: ".mkv",
        label: "Matroska video",
        mimeTypes: ["video/x-matroska"],
        category: "video",
        notes:
          "Scans MKV containers for readable location strings when present.",
      },
      {
        extension: ".webm",
        label: "WebM video",
        mimeTypes: ["video/webm"],
        category: "video",
        notes: "Scans WebM files for readable metadata strings when present.",
      },
      {
        extension: ".mts",
        label: "MTS video",
        mimeTypes: ["video/mp2t"],
        category: "video",
        notes:
          "Scans AVCHD-style transport streams for readable location strings when present.",
      },
      {
        extension: ".m2ts",
        label: "M2TS video",
        mimeTypes: ["video/mp2t"],
        category: "video",
        notes:
          "Scans transport-stream camera video for readable location strings when present.",
      },
      {
        extension: ".ts",
        label: "MPEG-TS video",
        mimeTypes: ["video/mp2t", "video/x-mpegts"],
        category: "video",
        notes:
          "Scans MPEG transport streams for readable location strings when present.",
      },
      {
        extension: ".mpeg",
        label: "MPEG video",
        mimeTypes: ["video/mpeg"],
        category: "video",
        notes: "Scans MPEG files for readable metadata strings when present.",
      },
      {
        extension: ".mpg",
        label: "MPEG video",
        mimeTypes: ["video/mpeg"],
        category: "video",
        notes: "Same metadata scan path as .mpeg files.",
      },
      {
        extension: ".wmv",
        label: "WMV video",
        mimeTypes: ["video/x-ms-wmv"],
        category: "video",
        notes: "Scans WMV files for readable coordinate strings when present.",
      },
      {
        extension: ".flv",
        label: "FLV video",
        mimeTypes: ["video/x-flv"],
        category: "video",
        notes: "Scans FLV files for readable metadata strings when present.",
      },
      {
        extension: ".ogv",
        label: "Ogg video",
        mimeTypes: ["video/ogg", "application/ogg"],
        category: "video",
        notes:
          "Scans Ogg video files for readable metadata strings when present.",
      },
    ],
  },
  {
    title: "Documents and sidecars",
    description:
      "These files do not use camera EXIF in the same way, but the viewer can expose document info, XMP sidecar fields, SVG metadata, and useful file details.",
    fileTypes: [
      {
        extension: ".pdf",
        label: "PDF document",
        mimeTypes: ["application/pdf"],
        category: "pdf",
        notes:
          "Reads common PDF document info fields and embedded XMP snippets when available.",
      },
      {
        extension: ".svg",
        label: "SVG image",
        mimeTypes: ["image/svg+xml"],
        category: "svg",
        notes:
          "Reads title, description, dimensions, viewBox, and metadata element signals.",
      },
      {
        extension: ".xmp",
        label: "XMP sidecar",
        mimeTypes: ["application/rdf+xml", "application/xml", "text/xml"],
        category: "sidecar",
        notes:
          "Reads common XMP sidecar tags used by photo and media workflows.",
      },
      {
        extension: ".xml",
        label: "XML metadata file",
        mimeTypes: ["application/xml", "text/xml"],
        category: "sidecar",
        notes: "Reads common XMP-style XML metadata fields when present.",
      },
      {
        extension: ".json",
        label: "JSON metadata file",
        mimeTypes: ["application/json"],
        category: "text",
        notes: "Shows document statistics and top-level JSON keys.",
      },
      {
        extension: ".txt",
        label: "Text metadata file",
        mimeTypes: ["text/plain"],
        category: "text",
        notes: "Shows safe document statistics without uploading the text.",
      },
      {
        extension: ".csv",
        label: "CSV metadata export",
        mimeTypes: ["text/csv"],
        category: "text",
        notes: "Shows row, column, and size details for metadata exports.",
      },
    ],
  },
];

export const exifViewerSupportedFileTypes =
  exifViewerSupportedFileGroups.flatMap((group) => group.fileTypes);

const supportedByExtension = new Map(
  exifViewerSupportedFileTypes.map((type) => [
    type.extension.toLowerCase(),
    type,
  ])
);

const supportedByMimeType = new Map(
  exifViewerSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => [mimeType.toLowerCase(), type] as const)
  )
);

const fileDetailsGroupTitle = "File details";
const maxMetadataItems = 260;
const imageMetadataScanBytes = 64 * 1024 * 1024;
const documentMetadataScanBytes = 16 * 1024 * 1024;

export function getExifViewerAcceptValue() {
  const extensions = exifViewerSupportedFileTypes.map((type) => type.extension);
  const mimeTypes = exifViewerSupportedFileTypes.flatMap(
    (type) => type.mimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectExifViewerFileSupport(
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

function getMetadataScanLimit(fileType: ExifViewerSupportedFileType) {
  return fileType.category === "image"
    ? imageMetadataScanBytes
    : documentMetadataScanBytes;
}

async function readMetadataArrayBuffer(file: FileLike, maxBytes: number) {
  if (
    typeof file.slice === "function" &&
    file.size > maxBytes &&
    maxBytes > 0
  ) {
    return {
      arrayBuffer: await file.slice(0, maxBytes).arrayBuffer(),
      wasTruncated: true,
    };
  }

  return {
    arrayBuffer: await file.arrayBuffer(),
    wasTruncated: false,
  };
}

export async function readExifViewerMetadata(
  file: FileLike
): Promise<ExifViewerResult> {
  const supportedType = detectExifViewerFileSupport(file);

  if (!supportedType) {
    throw new Error("Unsupported file type.");
  }

  const warnings: string[] = [];
  const groups: ExifViewerMetadataGroup[] = [
    createFileDetailsGroup(file, supportedType, file.size),
  ];

  if (supportedType.category === "video") {
    groups.push(...(await readVideoGroups(file, warnings)));
  } else {
    const { arrayBuffer, wasTruncated } = await readMetadataArrayBuffer(
      file,
      getMetadataScanLimit(supportedType)
    );

    if (wasTruncated) {
      warnings.push(
        `This ${supportedType.label} is ${formatBytes(
          file.size
        )}; only the first ${formatBytes(
          arrayBuffer.byteLength
        )} was scanned locally for metadata to keep the browser responsive.`
      );
    }

    if (supportedType.category === "image") {
      groups.push(
        ...(await readImageGroups(arrayBuffer, supportedType, warnings))
      );
    } else if (supportedType.category === "pdf") {
      groups.push(...readPdfGroups(arrayBuffer, warnings));
    } else if (supportedType.category === "svg") {
      groups.push(...readSvgGroups(arrayBuffer, warnings));
    } else if (supportedType.category === "sidecar") {
      groups.push(...readXmpSidecarGroups(arrayBuffer, warnings));
    } else {
      groups.push(
        ...readTextDocumentGroups(arrayBuffer, supportedType, warnings)
      );
    }
  }

  const limitedGroups = limitMetadataGroups(
    groups.filter((group) => group.items.length > 0),
    warnings
  );
  const metadataItemCount = limitedGroups.reduce(
    (sum, group) => sum + group.items.length,
    0
  );
  const embeddedMetadataItemCount = limitedGroups
    .filter((group) => group.title !== fileDetailsGroupTitle)
    .reduce((sum, group) => sum + group.items.length, 0);

  return {
    fileName: file.name,
    fileTypeLabel: supportedType.label,
    category: supportedType.category,
    groups: limitedGroups,
    metadataItemCount,
    embeddedMetadataItemCount,
    warnings,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function createFileDetailsGroup(
  file: FileLike,
  supportedType: ExifViewerSupportedFileType,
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
      "Basic properties from the selected local file before embedded metadata is interpreted.",
    items,
  };
}

async function readImageGroups(
  arrayBuffer: ArrayBuffer,
  supportedType: ExifViewerSupportedFileType,
  warnings: string[]
): Promise<ExifViewerMetadataGroup[]> {
  if (supportedType.extension === ".avif") {
    return readAvifGroups(arrayBuffer, warnings);
  }

  try {
    const ExifReaderModule = await import("exifreader");
    const loadExifReader =
      (
        ExifReaderModule as typeof ExifReaderModule & {
          default?: { load: typeof ExifReaderModule.load };
        }
      ).default?.load ?? ExifReaderModule.load;
    const tags = await loadExifReader(arrayBuffer, {
      async: true,
      expanded: true,
    });

    return normalizeExifReaderGroups(tags);
  } catch (error) {
    warnings.push(
      error instanceof Error
        ? `Image metadata could not be parsed: ${error.message}`
        : "Image metadata could not be parsed."
    );
    return [];
  }
}

async function readAvifGroups(
  arrayBuffer: ArrayBuffer,
  warnings: string[]
): Promise<ExifViewerMetadataGroup[]> {
  try {
    const exifr = await import("exifr");
    const metadata = (await exifr.parse(arrayBuffer, true)) as unknown as
      | Record<string, unknown>
      | undefined;

    if (!metadata || Object.keys(metadata).length === 0) {
      warnings.push("No AVIF EXIF or XMP metadata was found.");
      return [];
    }

    return [
      {
        title: "AVIF image metadata",
        description:
          "AVIF metadata fields parsed through the browser-safe image metadata path.",
        items: Object.entries(metadata)
          .map(([label, value]) => ({
            label: label.replace(/([a-z])([A-Z])/g, "$1 $2"),
            value: stringifyMetadataValue(value),
            important: isImportantMetadataLabel(label),
          }))
          .filter((item) => item.value),
      },
    ];
  } catch (error) {
    warnings.push(
      error instanceof Error
        ? `AVIF metadata could not be parsed: ${error.message}`
        : "AVIF metadata could not be parsed."
    );
    return [];
  }
}

async function readVideoGroups(
  file: FileLike,
  warnings: string[]
): Promise<ExifViewerMetadataGroup[]> {
  try {
    const metadata = await readVideoMetadata(file);

    if (!metadata.location) {
      warnings.push(
        "No readable QuickTime or ISO 6709 location string was found in this video."
      );
      return [];
    }

    const location = metadata.location;

    return [
      {
        title: "Video location metadata",
        description:
          "QuickTime or ISO media metadata found in the selected video file.",
        items: [
          {
            label: "GPS coordinates",
            value: `${location.latitude.toFixed(
              7
            )}, ${location.longitude.toFixed(7)}`,
            important: true,
          },
          { label: "Latitude", value: location.latitude.toFixed(7) },
          { label: "Longitude", value: location.longitude.toFixed(7) },
          ...(typeof location.altitude === "number"
            ? [
                {
                  label: "Altitude",
                  value: `${location.altitude.toFixed(2)} m`,
                },
              ]
            : []),
          { label: "Source", value: location.source },
          { label: "Raw location", value: location.rawLocation },
        ],
      },
    ];
  } catch (error) {
    warnings.push(
      error instanceof Error
        ? `Video metadata could not be parsed: ${error.message}`
        : "Video metadata could not be parsed."
    );
    return [];
  }
}

function normalizeExifReaderGroups(tags: unknown): ExifViewerMetadataGroup[] {
  if (!isRecord(tags)) return [];

  return Object.entries(tags)
    .map(([groupName, groupValue]) => {
      const items = isRecord(groupValue)
        ? Object.entries(groupValue)
            .map(([label, value]) => normalizeExifReaderItem(label, value))
            .filter((item): item is ExifViewerMetadataItem => Boolean(item))
        : [];

      return {
        title: formatGroupName(groupName),
        description: getGroupDescription(groupName),
        items,
      };
    })
    .filter((group) => group.items.length > 0);
}

function normalizeExifReaderItem(
  label: string,
  rawTag: unknown
): ExifViewerMetadataItem | null {
  if (label.toLowerCase().includes("thumbnail")) return null;

  let value: unknown = rawTag;

  if (isRecord(rawTag)) {
    value =
      rawTag.description ??
      rawTag.value ??
      rawTag.attributes ??
      rawTag.fileDataOffset ??
      rawTag;
  }

  const text = stringifyMetadataValue(value);
  if (!text) return null;

  return {
    label: label.replace(/([a-z])([A-Z])/g, "$1 $2"),
    value: text,
    important: isImportantMetadataLabel(label),
  };
}

function readPdfGroups(
  arrayBuffer: ArrayBuffer,
  warnings: string[]
): ExifViewerMetadataGroup[] {
  const text = decodeLatin1(arrayBuffer);
  const items: ExifViewerMetadataItem[] = [];
  const fields = [
    "Title",
    "Author",
    "Subject",
    "Keywords",
    "Creator",
    "Producer",
    "CreationDate",
    "ModDate",
  ];

  for (const field of fields) {
    const value = readPdfInfoValue(text, field);
    if (value) {
      items.push({
        label: field,
        value,
        important: ["Title", "Author", "CreationDate"].includes(field),
      });
    }
  }

  const xmpItems = readCommonXmlMetadata(text);
  if (items.length === 0 && xmpItems.length === 0) {
    warnings.push("No common PDF document info or XMP metadata was found.");
  }

  return [
    {
      title: "PDF document info",
      description:
        "Common PDF metadata fields extracted from the document info dictionary.",
      items,
    },
    {
      title: "Embedded XMP metadata",
      description: "XMP-style metadata fields found inside the file.",
      items: xmpItems,
    },
  ];
}

function readSvgGroups(
  arrayBuffer: ArrayBuffer,
  warnings: string[]
): ExifViewerMetadataGroup[] {
  const text = decodeUtf8(arrayBuffer);
  const svgTag = text.match(/<svg\b([^>]*)>/i)?.[1] ?? "";
  const items: ExifViewerMetadataItem[] = [
    ...readAttributeItem(svgTag, "width", "Width"),
    ...readAttributeItem(svgTag, "height", "Height"),
    ...readAttributeItem(svgTag, "viewBox", "ViewBox"),
    ...readElementItem(text, "title", "Title", true),
    ...readElementItem(text, "desc", "Description", true),
  ];

  if (/<metadata\b/i.test(text)) {
    items.push({
      label: "Metadata element",
      value: "Present",
      important: true,
    });
  }

  const xmpItems = readCommonXmlMetadata(text);
  if (items.length === 0 && xmpItems.length === 0) {
    warnings.push(
      "No SVG title, description, dimensions, or metadata element was found."
    );
  }

  return [
    {
      title: "SVG metadata",
      description:
        "Visible SVG document metadata and dimension fields extracted from the XML.",
      items,
    },
    {
      title: "Embedded XMP metadata",
      description: "XMP-style metadata fields found inside the SVG.",
      items: xmpItems,
    },
  ];
}

function readXmpSidecarGroups(
  arrayBuffer: ArrayBuffer,
  warnings: string[]
): ExifViewerMetadataGroup[] {
  const text = decodeUtf8(arrayBuffer);
  const items = readCommonXmlMetadata(text);

  if (items.length === 0) {
    warnings.push("No common XMP-style metadata fields were found.");
  }

  return [
    {
      title: "XMP sidecar metadata",
      description:
        "Common XMP, Dublin Core, TIFF, Photoshop, and EXIF fields extracted from the XML text.",
      items,
    },
  ];
}

function readTextDocumentGroups(
  arrayBuffer: ArrayBuffer,
  supportedType: ExifViewerSupportedFileType,
  warnings: string[]
): ExifViewerMetadataGroup[] {
  const text = decodeUtf8(arrayBuffer);
  const lines = text.length ? text.split(/\r\n|\r|\n/) : [];
  const items: ExifViewerMetadataItem[] = [
    { label: "Characters", value: String(text.length) },
    { label: "Lines", value: String(lines.length) },
  ];

  if (supportedType.extension === ".json") {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (isRecord(parsed)) {
        items.push({
          label: "Top-level keys",
          value: Object.keys(parsed).slice(0, 30).join(", ") || "None",
          important: true,
        });
      } else if (Array.isArray(parsed)) {
        items.push({
          label: "JSON array items",
          value: String(parsed.length),
          important: true,
        });
      }
    } catch {
      warnings.push(
        "JSON could not be parsed, so only text statistics are shown."
      );
    }
  }

  if (supportedType.extension === ".csv") {
    const firstLine = lines[0] ?? "";
    items.push({
      label: "Estimated columns",
      value: String(firstLine ? firstLine.split(",").length : 0),
      important: true,
    });
  }

  return [
    {
      title: "Text file details",
      description:
        "Safe local statistics for text-based metadata exports and sidecar files.",
      items,
    },
  ];
}

function readCommonXmlMetadata(text: string): ExifViewerMetadataItem[] {
  const fields = [
    ["dc:title", "Title"],
    ["dc:creator", "Creator"],
    ["dc:description", "Description"],
    ["xmp:CreatorTool", "Creator Tool"],
    ["xmp:CreateDate", "Create Date"],
    ["xmp:ModifyDate", "Modify Date"],
    ["photoshop:DateCreated", "Date Created"],
    ["tiff:Make", "Camera Make"],
    ["tiff:Model", "Camera Model"],
    ["exif:DateTimeOriginal", "Date Time Original"],
    ["exif:GPSLatitude", "GPS Latitude"],
    ["exif:GPSLongitude", "GPS Longitude"],
  ] as const;

  return fields.flatMap(([tagName, label]) => {
    const escapedTag = tagName.replace(":", "\\:");
    const regex = new RegExp(
      `<${escapedTag}[^>]*>([\\s\\S]*?)<\\/${escapedTag}>`,
      "i"
    );
    const value = text.match(regex)?.[1];
    if (!value) return [];

    return [
      {
        label,
        value: cleanXmlText(value),
        important: /title|creator|make|model|gps/i.test(label),
      },
    ];
  });
}

function readPdfInfoValue(text: string, field: string) {
  const match = text.match(
    new RegExp(`/${field}\\s*(\\((?:\\\\.|[^\\\\)])*\\)|<[^>]*>)`, "i")
  );
  if (!match?.[1]) return undefined;

  const rawValue = match[1];
  if (rawValue.startsWith("<")) {
    return decodePdfHexString(rawValue.slice(1, -1));
  }

  return rawValue
    .slice(1, -1)
    .replace(/\\([nrtbf()\\])/g, (_, escaped: string) => {
      const values: Record<string, string> = {
        b: "\b",
        f: "\f",
        n: "\n",
        r: "\r",
        t: "\t",
        "(": "(",
        ")": ")",
        "\\": "\\",
      };
      return values[escaped] ?? escaped;
    })
    .trim();
}

function decodePdfHexString(value: string) {
  const bytes = value
    .replace(/[^a-f0-9]/gi, "")
    .match(/.{1,2}/g)
    ?.map((byte) => Number.parseInt(byte, 16));

  if (!bytes?.length) return "";

  return new TextDecoder().decode(new Uint8Array(bytes)).trim();
}

function readAttributeItem(
  attributeText: string,
  attributeName: string,
  label: string
): ExifViewerMetadataItem[] {
  const value = attributeText.match(
    new RegExp(`${attributeName}=["']([^"']+)["']`, "i")
  )?.[1];

  return value ? [{ label, value, important: true }] : [];
}

function readElementItem(
  text: string,
  tagName: string,
  label: string,
  important = false
): ExifViewerMetadataItem[] {
  const value = text.match(
    new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i")
  )?.[1];

  return value ? [{ label, value: cleanXmlText(value), important }] : [];
}

function cleanXmlText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function limitMetadataGroups(
  groups: ExifViewerMetadataGroup[],
  warnings: string[]
) {
  let remaining = maxMetadataItems;
  const limitedGroups: ExifViewerMetadataGroup[] = [];

  for (const group of groups) {
    if (remaining <= 0) break;

    const items = group.items.slice(0, remaining);
    remaining -= items.length;
    limitedGroups.push({ ...group, items });
  }

  const originalCount = groups.reduce(
    (sum, group) => sum + group.items.length,
    0
  );
  if (originalCount > maxMetadataItems) {
    warnings.push(
      `Showing the first ${maxMetadataItems} metadata fields to keep the browser responsive.`
    );
  }

  return limitedGroups;
}

function formatGroupName(groupName: string) {
  const knownNames: Record<string, string> = {
    exif: "EXIF metadata",
    file: "Image file details",
    gif: "GIF image details",
    gps: "GPS metadata",
    icc: "ICC color profile",
    ifd0: "Image IFD metadata",
    iptc: "IPTC metadata",
    jfif: "JFIF metadata",
    mpf: "MPF metadata",
    png: "PNG image details",
    thumbnail: "Embedded thumbnail",
    xmp: "XMP metadata",
  };

  return (
    knownNames[groupName.toLowerCase()] ??
    groupName.replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase()
  );
}

function getGroupDescription(groupName: string) {
  const descriptions: Record<string, string> = {
    exif: "Camera, exposure, lens, capture time, orientation, and related EXIF tags.",
    gps: "Location metadata such as latitude, longitude, altitude, and GPS timestamp.",
    xmp: "Extensible Metadata Platform fields often used by editing and asset workflows.",
    iptc: "Photo journalism and rights metadata used by publishing workflows.",
    icc: "Color profile metadata used for display and print color management.",
    file: "Image header and file-level details reported by the metadata parser.",
  };

  return (
    descriptions[groupName.toLowerCase()] ??
    "Metadata fields found in this part of the file."
  );
}

function isImportantMetadataLabel(label: string) {
  return /make|model|date|gps|latitude|longitude|artist|author|copyright|creator|title|orientation|width|height/i.test(
    label
  );
}

function stringifyMetadataValue(value: unknown): string {
  if (value === null || typeof value === "undefined") return "";
  if (typeof value === "string") return truncate(value.trim());
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();
  if (value instanceof ArrayBuffer)
    return `[binary data: ${value.byteLength} bytes]`;
  if (ArrayBuffer.isView(value)) {
    return `[binary data: ${value.byteLength} bytes]`;
  }
  if (Array.isArray(value)) {
    return truncate(
      value
        .slice(0, 20)
        .map((item) => stringifyMetadataValue(item))
        .filter(Boolean)
        .join(", ")
    );
  }
  if (isRecord(value)) {
    const entries = Object.entries(value)
      .slice(0, 12)
      .map(
        ([key, nestedValue]) => `${key}: ${stringifyMetadataValue(nestedValue)}`
      )
      .filter((entry) => !entry.endsWith(": "));
    return truncate(entries.join("; "));
  }

  return truncate(String(value));
}

function truncate(value: string, maxLength = 240) {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1)}…`;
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

function decodeUtf8(arrayBuffer: ArrayBuffer) {
  return new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
}

function decodeLatin1(arrayBuffer: ArrayBuffer) {
  return new TextDecoder("iso-8859-1").decode(arrayBuffer);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
