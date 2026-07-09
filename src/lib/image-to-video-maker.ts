export type ImageToVideoFitMode = "contain" | "cover";

export type ImageToVideoSizePreset = {
  height: number;
  id: string;
  label: string;
  width: number;
};

export type ImageToVideoFormatOption = {
  extension: ".webm" | ".mp4";
  label: string;
  mimeType: string;
  notes: string;
};

export type ImageToVideoSettings = {
  backgroundColor: string;
  durationPerImage: number;
  fadeSeconds: number;
  fitMode: ImageToVideoFitMode;
  fps: number;
  height: number;
  mimeType: string;
  width: number;
};

export type ImageToVideoCopySummary = {
  fileName: string;
  format: ImageToVideoFormatOption;
  imageCount: number;
  inputFileNames: string[];
  outputSize: number;
  settings: ImageToVideoSettings;
  totalDuration: number;
};

type FileLike = Pick<File, "name" | "type">;

export const imageToVideoSupportedFileTypes = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPG photo",
    notes: "Decoded by the browser and drawn into the video canvas.",
  },
  {
    extension: ".jpeg",
    inputMimeTypes: ["image/jpeg"],
    label: "JPEG photo",
    notes: "Common camera and phone photo format.",
  },
  {
    extension: ".png",
    inputMimeTypes: ["image/png"],
    label: "PNG image",
    notes: "Transparency is composited over the selected background color.",
  },
  {
    extension: ".webp",
    inputMimeTypes: ["image/webp"],
    label: "WebP image",
    notes: "Static WebP files are supported when the browser can decode them.",
  },
  {
    extension: ".gif",
    inputMimeTypes: ["image/gif"],
    label: "GIF image",
    notes: "The browser-decoded image is used as a slide frame.",
  },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp"],
    label: "BMP image",
    notes: "Decoded locally and encoded into the selected video format.",
  },
  {
    extension: ".avif",
    inputMimeTypes: ["image/avif"],
    label: "AVIF image",
    notes: "Accepted when the current browser can decode AVIF.",
  },
  {
    extension: ".svg",
    inputMimeTypes: ["image/svg+xml"],
    label: "SVG image",
    notes: "Accepted when the browser can safely decode and draw it.",
  },
] as const;

export const imageToVideoSizePresets: ImageToVideoSizePreset[] = [
  { id: "square", label: "Square 1080", width: 1080, height: 1080 },
  { id: "landscape", label: "Landscape 1080p", width: 1920, height: 1080 },
  { id: "portrait", label: "Portrait 9:16", width: 1080, height: 1920 },
  { id: "hd720", label: "HD 720p", width: 1280, height: 720 },
  { id: "small", label: "Small preview", width: 640, height: 360 },
  { id: "custom", label: "Custom", width: 1280, height: 720 },
];

export const imageToVideoFormatCandidates: ImageToVideoFormatOption[] = [
  {
    extension: ".webm",
    label: "WebM VP9",
    mimeType: "video/webm;codecs=vp9",
    notes: "High-quality WebM when VP9 recording is available.",
  },
  {
    extension: ".webm",
    label: "WebM VP8",
    mimeType: "video/webm;codecs=vp8",
    notes: "Broad WebM fallback when VP8 recording is available.",
  },
  {
    extension: ".webm",
    label: "WebM",
    mimeType: "video/webm",
    notes: "Generic WebM recorder support reported by this browser.",
  },
  {
    extension: ".mp4",
    label: "MP4 H.264",
    mimeType: "video/mp4;codecs=avc1.42E01E",
    notes: "MP4 is shown only when MediaRecorder reports H.264 MP4 support.",
  },
  {
    extension: ".mp4",
    label: "MP4",
    mimeType: "video/mp4",
    notes: "Generic MP4 recorder support reported by this browser.",
  },
];

export const imageToVideoDefaultSettings: ImageToVideoSettings = {
  backgroundColor: "#111827",
  durationPerImage: 2,
  fadeSeconds: 0.3,
  fitMode: "contain",
  fps: 24,
  height: 720,
  mimeType: "video/webm",
  width: 1280,
};

const supportedByExtension = new Map<
  string,
  (typeof imageToVideoSupportedFileTypes)[number]
>(
  imageToVideoSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<
  string,
  (typeof imageToVideoSupportedFileTypes)[number]
>();

for (const fileType of imageToVideoSupportedFileTypes) {
  for (const mimeType of fileType.inputMimeTypes) {
    if (!supportedByMimeType.has(mimeType)) {
      supportedByMimeType.set(mimeType, fileType);
    }
  }
}

export function getImageToVideoAcceptValue() {
  const extensions = imageToVideoSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = imageToVideoSupportedFileTypes.flatMap(
    (fileType) => fileType.inputMimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectImageToVideoFileSupport(file: FileLike) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getSupportedImageToVideoFormats(
  isTypeSupported: (mimeType: string) => boolean
) {
  return imageToVideoFormatCandidates.filter((format) =>
    isTypeSupported(format.mimeType)
  );
}

export function getImageToVideoFormatByMimeType(mimeType: string) {
  return imageToVideoFormatCandidates.find(
    (format) => format.mimeType === mimeType
  );
}

export function getImageToVideoOutputFileName({
  firstFileName,
  format,
}: {
  firstFileName: string;
  format: ImageToVideoFormatOption;
}) {
  const baseName = sanitizeFileBaseName(
    stripFileExtension(firstFileName) || "image-video"
  );
  return `${baseName}-image-video${format.extension}`;
}

export function validateImageToVideoSettings(settings: ImageToVideoSettings) {
  const errors: string[] = [];

  if (
    !Number.isFinite(settings.width) ||
    settings.width < 160 ||
    settings.width > 3840
  ) {
    errors.push("Choose an output width from 160 to 3840 pixels.");
  }

  if (
    !Number.isFinite(settings.height) ||
    settings.height < 160 ||
    settings.height > 3840
  ) {
    errors.push("Choose an output height from 160 to 3840 pixels.");
  }

  if (
    !Number.isFinite(settings.durationPerImage) ||
    settings.durationPerImage < 0.25 ||
    settings.durationPerImage > 30
  ) {
    errors.push("Choose a duration from 0.25 to 30 seconds per image.");
  }

  if (!Number.isFinite(settings.fps) || settings.fps < 1 || settings.fps > 60) {
    errors.push("Choose an FPS value from 1 to 60.");
  }

  if (
    !Number.isFinite(settings.fadeSeconds) ||
    settings.fadeSeconds < 0 ||
    settings.fadeSeconds > 3
  ) {
    errors.push("Choose a fade from 0 to 3 seconds.");
  }

  if (settings.fadeSeconds >= settings.durationPerImage) {
    errors.push("Keep the fade shorter than the duration per image.");
  }

  if (!/^#[0-9a-f]{6}$/i.test(settings.backgroundColor)) {
    errors.push("Choose a six-digit background color.");
  }

  if (settings.fitMode !== "contain" && settings.fitMode !== "cover") {
    errors.push("Choose contain or cover fit mode.");
  }

  if (!getImageToVideoFormatByMimeType(settings.mimeType)) {
    errors.push("Choose a supported output video format.");
  }

  return errors;
}

export function formatImageToVideoDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "Unknown";
  if (seconds < 60) return `${trimNumber(seconds)} sec`;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds - minutes * 60;
  return `${minutes} min ${trimNumber(remainingSeconds)} sec`;
}

export function getImageToVideoTotalDuration({
  durationPerImage,
  imageCount,
}: {
  durationPerImage: number;
  imageCount: number;
}) {
  if (!Number.isFinite(durationPerImage) || imageCount <= 0) return 0;
  return imageCount * durationPerImage;
}

export function createImageToVideoCopyText(summary: ImageToVideoCopySummary) {
  const transition =
    summary.settings.fadeSeconds > 0
      ? `Fade ${formatImageToVideoDuration(summary.settings.fadeSeconds)}`
      : "No transition";

  return [
    "Tool: Image to Video Maker",
    `Output file: ${summary.fileName}`,
    `Images: ${summary.imageCount}`,
    `Input files: ${summary.inputFileNames.join(", ")}`,
    `Total duration: ${formatImageToVideoDuration(summary.totalDuration)}`,
    `Output dimensions: ${summary.settings.width} x ${summary.settings.height}`,
    `FPS: ${summary.settings.fps}`,
    `Fit mode: ${summary.settings.fitMode}`,
    `Background: ${summary.settings.backgroundColor}`,
    `Transition: ${transition}`,
    `Format: ${summary.format.label}`,
    `MIME type: ${summary.format.mimeType}`,
    `Output size: ${formatImageToVideoBytes(summary.outputSize)}`,
  ].join("\n");
}

export function formatImageToVideoBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  const precision = value >= 10 || exponent === 0 ? 0 : 1;
  const formattedValue = value.toFixed(precision).replace(/\.0$/, "");

  return `${formattedValue} ${units[exponent]}`;
}

function getFileExtension(fileName: string) {
  const match = fileName.toLowerCase().match(/\.[a-z0-9]+$/);
  return match?.[0];
}

function stripFileExtension(fileName: string) {
  return fileName.replace(/\.[^.]+$/, "");
}

function sanitizeFileBaseName(value: string) {
  const sanitized = value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");

  return sanitized || "image-video";
}

function trimNumber(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
