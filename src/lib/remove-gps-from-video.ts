import {
  isSupportedVideoFile,
  parseIso6709Location,
  readVideoMetadata,
  type VideoGpsResult,
} from "./video-gps-metadata";

export type RemoveGpsFromVideoFileType = {
  extension: string;
  inputMimeTypes: string[];
  label: string;
  outputExtension: string;
  outputMimeType: string;
};

export type RemoveGpsFromVideoOutputInfo = {
  changedFormat: boolean;
  outputExtension: string;
  outputFileName: string;
  outputMimeType: string;
  supportedType: RemoveGpsFromVideoFileType;
};

export type RemoveGpsFromVideoResult = {
  cleanedBuffer: ArrayBuffer;
  firstLocation: VideoGpsResult;
  patchedByteRanges: number;
  removedGpsValues: string[];
};

type FileLike = Pick<File, "name" | "type">;

const iso6709Pattern =
  /([+-](?:[0-8]\d|90)(?:\.\d+)?)([+-](?:0\d\d|1[0-7]\d|180)(?:\.\d+)?)([+-]\d+(?:\.\d+)?)?\/?/g;

export const removeGpsFromVideoSupportedFileTypes: RemoveGpsFromVideoFileType[] =
  [
    {
      extension: ".mov",
      inputMimeTypes: ["video/quicktime"],
      label: "MOV video",
      outputExtension: ".mov",
      outputMimeType: "video/quicktime",
    },
    {
      extension: ".mp4",
      inputMimeTypes: ["video/mp4"],
      label: "MP4 video",
      outputExtension: ".mp4",
      outputMimeType: "video/mp4",
    },
    {
      extension: ".m4v",
      inputMimeTypes: ["video/x-m4v"],
      label: "M4V video",
      outputExtension: ".m4v",
      outputMimeType: "video/x-m4v",
    },
    {
      extension: ".3gp",
      inputMimeTypes: ["video/3gpp"],
      label: "3GP video",
      outputExtension: ".3gp",
      outputMimeType: "video/3gpp",
    },
    {
      extension: ".3g2",
      inputMimeTypes: ["video/3gpp2"],
      label: "3G2 video",
      outputExtension: ".3g2",
      outputMimeType: "video/3gpp2",
    },
    {
      extension: ".qt",
      inputMimeTypes: ["video/quicktime"],
      label: "QuickTime video",
      outputExtension: ".mov",
      outputMimeType: "video/quicktime",
    },
  ];

const supportedByExtension = new Map(
  removeGpsFromVideoSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map(
  removeGpsFromVideoSupportedFileTypes.flatMap((fileType) =>
    fileType.inputMimeTypes.map(
      (mimeType) => [mimeType.toLowerCase(), fileType] as const
    )
  )
);

export function getRemoveGpsFromVideoAcceptValue() {
  const extensions = removeGpsFromVideoSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = removeGpsFromVideoSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectRemoveGpsFromVideoFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getRemoveGpsFromVideoOutputInfo(
  file: FileLike
): RemoveGpsFromVideoOutputInfo | null {
  if (!isSupportedVideoFile(file)) return null;

  const supportedType = detectRemoveGpsFromVideoFileSupport(file);
  if (!supportedType) return null;

  const baseName = stripFileExtension(file.name) || "clean-video";
  const outputFileName = `${baseName}-gps-removed${supportedType.outputExtension}`;

  return {
    changedFormat:
      getFileExtension(file.name) !== supportedType.outputExtension,
    outputExtension: supportedType.outputExtension,
    outputFileName,
    outputMimeType: supportedType.outputMimeType,
    supportedType,
  };
}

export async function removeGpsFromVideoBuffer(
  buffer: ArrayBuffer
): Promise<RemoveGpsFromVideoResult | null> {
  const beforeMetadata = await readVideoMetadata({
    async arrayBuffer() {
      return buffer;
    },
  });

  if (!beforeMetadata.location) {
    return null;
  }

  const bytes = new Uint8Array(buffer);
  const rawValues = collectIso6709Values(bytes);
  if (!rawValues.includes(beforeMetadata.location.rawLocation)) {
    rawValues.unshift(beforeMetadata.location.rawLocation);
  }

  const cleanedBytes = new Uint8Array(buffer.slice(0));
  let patchedByteRanges = 0;

  for (const rawValue of rawValues) {
    patchedByteRanges += patchRawValue(cleanedBytes, rawValue);
  }

  if (patchedByteRanges === 0) {
    throw new Error("The video GPS value was found but could not be removed.");
  }

  const cleanedBuffer = cleanedBytes.buffer.slice(
    cleanedBytes.byteOffset,
    cleanedBytes.byteOffset + cleanedBytes.byteLength
  );
  const afterMetadata = await readVideoMetadata({
    async arrayBuffer() {
      return cleanedBuffer;
    },
  });

  if (afterMetadata.location) {
    throw new Error("Readable GPS metadata is still present after cleanup.");
  }

  return {
    cleanedBuffer,
    firstLocation: beforeMetadata.location,
    patchedByteRanges,
    removedGpsValues: rawValues,
  };
}

function collectIso6709Values(bytes: Uint8Array) {
  const decoder = new TextDecoder("iso-8859-1");
  const chunkSize = 256 * 1024;
  const values: string[] = [];
  const seen = new Set<string>();
  let carry = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(
      offset,
      Math.min(offset + chunkSize, bytes.length)
    );
    const compact = `${carry}${decoder.decode(chunk)}`.replace(/\u0000/g, "");

    for (const match of compact.matchAll(iso6709Pattern)) {
      const rawValue = match[0];
      if (!rawValue || seen.has(rawValue)) continue;
      if (!parseIso6709Location(rawValue)) continue;

      seen.add(rawValue);
      values.push(rawValue);
    }

    carry = compact.slice(-256);
  }

  return values;
}

function patchRawValue(bytes: Uint8Array, rawValue: string) {
  let patched = 0;
  for (const pattern of createBytePatterns(rawValue)) {
    let fromIndex = 0;
    while (fromIndex < bytes.length) {
      const index = indexOfBytes(bytes, pattern, fromIndex);
      if (index < 0) break;

      overwriteWithSpaces(bytes, index, pattern);
      patched += 1;
      fromIndex = index + pattern.length;
    }
  }

  return patched;
}

function createBytePatterns(value: string) {
  const ascii = new TextEncoder().encode(value);
  const utf16Le = new Uint8Array(value.length * 2);
  const utf16Be = new Uint8Array(value.length * 2);

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    utf16Le[index * 2] = code;
    utf16Le[index * 2 + 1] = 0;
    utf16Be[index * 2] = 0;
    utf16Be[index * 2 + 1] = code;
  }

  return [ascii, utf16Le, utf16Be];
}

function indexOfBytes(
  haystack: Uint8Array,
  needle: Uint8Array,
  fromIndex: number
) {
  if (needle.length === 0) return -1;

  const maxIndex = haystack.length - needle.length;
  for (let index = fromIndex; index <= maxIndex; index += 1) {
    let matched = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return index;
  }

  return -1;
}

function overwriteWithSpaces(
  bytes: Uint8Array,
  startIndex: number,
  pattern: Uint8Array
) {
  for (let offset = 0; offset < pattern.length; offset += 1) {
    if (pattern[offset] !== 0) {
      bytes[startIndex + offset] = 0x20;
    }
  }
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function stripFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(0, index) : fileName;
}
