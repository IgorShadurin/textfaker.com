export type VideoGpsResult = {
  latitude: number;
  longitude: number;
  altitude?: number;
  rawLocation: string;
  source: string;
};

export type ParsedVideoMetadata = {
  location?: VideoGpsResult;
};

export const supportedVideoFileExtensions = [
  ".3g2",
  ".3gp",
  ".avi",
  ".flv",
  ".m2ts",
  ".m4v",
  ".mkv",
  ".mov",
  ".mp4",
  ".mpeg",
  ".mpg",
  ".mts",
  ".ogv",
  ".qt",
  ".ts",
  ".webm",
  ".wmv",
];

export const supportedVideoMimeTypeValues = [
  "video/3gpp",
  "video/3gpp2",
  "video/avi",
  "video/mp2t",
  "video/mp4",
  "video/mpeg",
  "video/ogg",
  "video/quicktime",
  "video/webm",
  "video/x-flv",
  "video/x-m4v",
  "video/x-matroska",
  "video/x-ms-wmv",
  "video/x-msvideo",
  "application/ogg",
];

const supportedVideoMimeTypes = new Set(supportedVideoMimeTypeValues);

const iso6709Pattern =
  /([+-](?:[0-8]\d|90)(?:\.\d+)?)([+-](?:0\d\d|1[0-7]\d|180)(?:\.\d+)?)([+-]\d+(?:\.\d+)?)?\/?/;

type BlobLike = {
  arrayBuffer(): Promise<ArrayBuffer>;
};

type FileLike = BlobLike & {
  size?: number;
  slice?: (start?: number, end?: number) => BlobLike;
};

export function isSupportedVideoFile(file: Pick<File, "name" | "type">) {
  const fileType = file.type.toLowerCase();

  return (
    supportedVideoMimeTypes.has(fileType) ||
    fileType.startsWith("video/") ||
    supportedVideoFileExtensions.includes(getFileExtension(file.name))
  );
}

export function getSupportedVideoAcceptValue() {
  return Array.from(
    new Set([...supportedVideoMimeTypeValues, ...supportedVideoFileExtensions])
  ).join(",");
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

export function parseIso6709Location(rawValue: string): VideoGpsResult | null {
  const match = rawValue.match(iso6709Pattern);
  if (!match) return null;

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  const altitude =
    typeof match[3] === "string" && match[3] ? Number(match[3]) : undefined;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return {
    latitude,
    longitude,
    altitude: Number.isFinite(altitude) ? altitude : undefined,
    rawLocation: match[0],
    source: rawValue.includes("com.apple.quicktime.location.ISO6709")
      ? "QuickTime location.ISO6709"
      : "ISO 6709 location metadata",
  };
}

export async function readVideoMetadata(
  file: FileLike
): Promise<ParsedVideoMetadata> {
  if (typeof file.size === "number" && typeof file.slice === "function") {
    return readVideoMetadataFromSlices(
      file as FileLike & {
        size: number;
        slice: (start?: number, end?: number) => BlobLike;
      }
    );
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return readVideoMetadataFromBytes(bytes);
}

async function readVideoMetadataFromSlices(
  file: FileLike & {
    size: number;
    slice: (start?: number, end?: number) => BlobLike;
  }
): Promise<ParsedVideoMetadata> {
  const chunkSize = 512 * 1024;
  let carry = "";

  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunkBuffer = await file
      .slice(offset, Math.min(offset + chunkSize, file.size))
      .arrayBuffer();
    const result = readVideoLocationFromChunk(
      new Uint8Array(chunkBuffer),
      carry
    );

    if (result.location) {
      return { location: result.location };
    }

    carry = result.carry;
  }

  return {};
}

function readVideoMetadataFromBytes(bytes: Uint8Array): ParsedVideoMetadata {
  const decoder = new TextDecoder("iso-8859-1");
  const chunkSize = 256 * 1024;
  let carry = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const result = readVideoLocationFromChunk(
      bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)),
      carry,
      decoder
    );

    if (result.location) {
      return { location: result.location };
    }

    carry = result.carry;
  }

  return {};
}

function readVideoLocationFromChunk(
  chunk: Uint8Array,
  carry: string,
  decoder = new TextDecoder("iso-8859-1")
) {
  const text = `${carry}${decoder.decode(chunk)}`;
  const compact = text.replace(/\u0000/g, "");
  const location = parseIso6709Location(compact);

  return {
    carry: compact.slice(-256),
    location: location ?? undefined,
  };
}
