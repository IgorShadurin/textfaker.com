export type ExifRemoverFileType = {
  category: "photo";
  extension: string;
  inputMimeTypes: string[];
  label: string;
  notes: string;
  outputExtension: string;
  outputMimeType: string;
};

export type ExifRemoverOutputInfo = {
  changedFormat: boolean;
  outputExtension: string;
  outputFileName: string;
  outputMimeType: string;
  supportedType: ExifRemoverFileType;
};

type FileLike = Pick<File, "name" | "type">;

export const exifRemoverSupportedFileTypes: ExifRemoverFileType[] = [
  {
    category: "photo",
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes:
      "Re-encoded as a clean JPG copy to remove EXIF, GPS, XMP, IPTC, thumbnails, and camera tags.",
    outputExtension: ".jpg",
    outputMimeType: "image/jpeg",
  },
  {
    category: "photo",
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes:
      "Re-encoded as a clean JPEG copy to remove EXIF, GPS, XMP, IPTC, thumbnails, and camera tags.",
    outputExtension: ".jpg",
    outputMimeType: "image/jpeg",
  },
  {
    category: "photo",
    extension: ".png",
    inputMimeTypes: ["image/png"],
    label: "PNG image",
    notes:
      "Re-encoded as a clean PNG copy to remove text chunks, eXIf chunks, XMP, and color/profile metadata that browsers do not preserve through canvas export.",
    outputExtension: ".png",
    outputMimeType: "image/png",
  },
  {
    category: "photo",
    extension: ".webp",
    inputMimeTypes: ["image/webp"],
    label: "WebP image",
    notes:
      "Re-encoded as a clean WebP copy to remove embedded EXIF, XMP, and ICC-style metadata.",
    outputExtension: ".webp",
    outputMimeType: "image/webp",
  },
  {
    category: "photo",
    extension: ".avif",
    inputMimeTypes: ["image/avif"],
    label: "AVIF image",
    notes:
      "Decoded in the browser and exported as a clean WebP copy because browser canvas export support for AVIF is inconsistent.",
    outputExtension: ".webp",
    outputMimeType: "image/webp",
  },
];

const supportedByExtension = new Map(
  exifRemoverSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map(
  exifRemoverSupportedFileTypes.flatMap((fileType) =>
    fileType.inputMimeTypes.map(
      (mimeType) => [mimeType.toLowerCase(), fileType] as const
    )
  )
);

export function getExifRemoverAcceptValue() {
  const extensions = exifRemoverSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = exifRemoverSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectExifRemoverFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getExifRemoverOutputInfo(
  file: FileLike,
  outputSuffix = "metadata-removed"
): ExifRemoverOutputInfo | null {
  const supportedType = detectExifRemoverFileSupport(file);
  if (!supportedType) return null;

  const baseName = stripFileExtension(file.name) || "clean-image";
  const outputFileName = `${baseName}-${outputSuffix}${supportedType.outputExtension}`;

  return {
    changedFormat:
      getFileExtension(file.name) !== supportedType.outputExtension ||
      Boolean(
        file.type && file.type.toLowerCase() !== supportedType.outputMimeType
      ),
    outputExtension: supportedType.outputExtension,
    outputFileName,
    outputMimeType: supportedType.outputMimeType,
    supportedType,
  };
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function stripFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(0, index) : fileName;
}
