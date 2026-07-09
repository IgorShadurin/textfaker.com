import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
  uniqueToolRepairRecommendations,
} from "./tool-repair-recommendations";

export type VisaPhotoStatus = "pass" | "warn" | "fail";

export type VisaPhotoSizeRule = {
  maxBytes?: number;
  minBytes?: number;
};

export type VisaPhotoDimensionRule = {
  maxHeight?: number;
  maxWidth?: number;
  minHeight?: number;
  minWidth?: number;
  preferredHeight?: number;
  preferredWidth?: number;
};

export type VisaPhotoAspectRule =
  | { mode: "square"; tolerance: number }
  | { mode: "portrait"; tolerance?: number }
  | { mode: "none" };

export type VisaPhotoPreset = {
  acceptedMimeTypes: string[];
  acceptedExtensions: string[];
  aspectRule: VisaPhotoAspectRule;
  dimensionRule?: VisaPhotoDimensionRule;
  fileSizeRule?: VisaPhotoSizeRule;
  id: string;
  label: string;
  notes: string;
};

export type VisaPhotoInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  width: number;
};

export type VisaPhotoCheck = {
  label: string;
  measured: string;
  required: string;
  status: VisaPhotoStatus;
};

export type VisaPhotoAnalysis = {
  aspectRatio: string;
  byteSize: number;
  checks: VisaPhotoCheck[];
  decimalKb: number;
  decimalMb: number;
  extension: string;
  fileName: string;
  fileSizeLabel: string;
  formatLabel: string;
  height: number;
  overallStatus: VisaPhotoStatus;
  preset: VisaPhotoPreset;
  summary: string;
  width: number;
};

export type CustomVisaPhotoRuleInput = {
  allowedFormats?: string;
  maxHeight?: number;
  maxKb?: number;
  maxWidth?: number;
  minHeight?: number;
  minKb?: number;
  minWidth?: number;
  requirePortrait?: boolean;
  requireSquare?: boolean;
};

export const visaPhotoToolSlug = "visa-photo-file-size-checker";

const decimalKb = 1000;
const decimalMb = 1000 * 1000;

export const visaPhotoSupportedFileTypes = [
  {
    extension: ".jpg",
    label: "JPG/JPEG",
    mimeTypes: ["image/jpeg"],
  },
  {
    extension: ".png",
    label: "PNG",
    mimeTypes: ["image/png"],
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeTypes: ["image/webp"],
  },
  {
    extension: ".avif",
    label: "AVIF",
    mimeTypes: ["image/avif"],
  },
];

export const visaPhotoPresets: VisaPhotoPreset[] = [
  {
    id: "us-visa-dv",
    label: "U.S. visa or Diversity Visa upload",
    notes:
      "Checks the measurable U.S. digital image rules: JPEG, square image, 600-1200 px, and 240 KB or less.",
    acceptedMimeTypes: ["image/jpeg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    aspectRule: { mode: "square", tolerance: 0 },
    dimensionRule: {
      minWidth: 600,
      minHeight: 600,
      maxWidth: 1200,
      maxHeight: 1200,
    },
    fileSizeRule: { maxBytes: 240 * decimalKb },
  },
  {
    id: "india-online-visa",
    label: "India online visa upload",
    notes:
      "Checks the official India Visa Online upload guidance: JPEG, square image, 350-1000 px, and 10-300 KB.",
    acceptedMimeTypes: ["image/jpeg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    aspectRule: { mode: "square", tolerance: 0 },
    dimensionRule: {
      minWidth: 350,
      minHeight: 350,
      maxWidth: 1000,
      maxHeight: 1000,
    },
    fileSizeRule: { minBytes: 10 * decimalKb, maxBytes: 300 * decimalKb },
  },
  {
    id: "uk-visa-permission",
    label: "UK visa or permission digital photo",
    notes:
      "Checks the measurable UK visa photo formatting rules: JPG/JPEG, at least 600 x 750 px, 50 KB to 6 MB, and vertical orientation.",
    acceptedMimeTypes: ["image/jpeg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    aspectRule: { mode: "portrait" },
    dimensionRule: {
      minWidth: 600,
      minHeight: 750,
    },
    fileSizeRule: { minBytes: 50 * decimalKb, maxBytes: 6 * decimalMb },
  },
  {
    id: "australia-citizenship-online",
    label: "Australia citizenship online photo",
    notes:
      "Checks the measurable online citizenship photo guidance: JPEG, 70 KB to 3.5 MB, with 1200 x 1600 px as the preferred resolution.",
    acceptedMimeTypes: ["image/jpeg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    aspectRule: { mode: "portrait" },
    dimensionRule: {
      preferredWidth: 1200,
      preferredHeight: 1600,
    },
    fileSizeRule: { minBytes: 70 * decimalKb, maxBytes: 3.5 * decimalMb },
  },
];

const supportedMimeTypes = new Set(
  visaPhotoSupportedFileTypes.flatMap((type) => type.mimeTypes)
);
const supportedExtensions = new Set(
  visaPhotoSupportedFileTypes.flatMap((type) =>
    type.extension === ".jpg" ? [".jpg", ".jpeg"] : [type.extension]
  )
);

export function getVisaPhotoAcceptValue() {
  return [
    ...Array.from(supportedMimeTypes),
    ...Array.from(supportedExtensions),
  ].join(",");
}

export function getVisaPhotoFileExtension(fileName: string) {
  const trimmed = fileName.trim().toLowerCase();
  if (!trimmed.includes(".")) return "";
  const extension = trimmed.split(".").pop();
  return extension ? `.${extension}` : "";
}

export function detectVisaPhotoFileSupport(
  file: Pick<File, "name" | "size" | "type">
) {
  const mimeType = file.type.toLowerCase();
  const extension = getVisaPhotoFileExtension(file.name);
  const matchedBy = supportedMimeTypes.has(mimeType)
    ? "mime"
    : supportedExtensions.has(extension)
    ? "extension"
    : "none";

  return {
    extension,
    isEmpty: file.size <= 0,
    isSupported: matchedBy !== "none" && file.size > 0,
    matchedBy,
    mimeType,
  };
}

export function getVisaPhotoPresetById(id: string) {
  return visaPhotoPresets.find((preset) => preset.id === id);
}

export function createCustomVisaPhotoPreset(
  input: CustomVisaPhotoRuleInput
): VisaPhotoPreset {
  const acceptedExtensions = parseAcceptedExtensions(input.allowedFormats);
  const acceptedMimeTypes: string[] = [];
  for (const extension of acceptedExtensions) {
    const mimeType = extensionToMimeType(extension);
    if (mimeType) acceptedMimeTypes.push(mimeType);
  }
  const requireSquare = Boolean(input.requireSquare);
  const requirePortrait = Boolean(input.requirePortrait);

  return {
    id: "custom",
    label: "Custom visa portal rule",
    notes:
      "Checks the numeric file-size, format, dimension, and orientation values entered from your own application instructions.",
    acceptedMimeTypes,
    acceptedExtensions,
    aspectRule: requireSquare
      ? { mode: "square", tolerance: 0 }
      : requirePortrait
      ? { mode: "portrait" }
      : { mode: "none" },
    dimensionRule: {
      maxHeight: positiveNumber(input.maxHeight),
      maxWidth: positiveNumber(input.maxWidth),
      minHeight: positiveNumber(input.minHeight),
      minWidth: positiveNumber(input.minWidth),
    },
    fileSizeRule: {
      maxBytes: positiveNumber(input.maxKb)
        ? Math.round(positiveNumber(input.maxKb)! * decimalKb)
        : undefined,
      minBytes: positiveNumber(input.minKb)
        ? Math.round(positiveNumber(input.minKb)! * decimalKb)
        : undefined,
    },
  };
}

export function analyzeVisaPhotoFileSize(
  preset: VisaPhotoPreset,
  input: VisaPhotoInput
): VisaPhotoAnalysis | null {
  if (!hasValidDimensions(input.width, input.height)) return null;

  const checks: VisaPhotoCheck[] = [
    checkFileSize(preset, input.fileSize),
    checkFormat(preset, input.fileType, input.fileName),
    checkDimensions(preset, input.width, input.height),
    checkAspect(preset, input.width, input.height),
  ].filter((check): check is VisaPhotoCheck => Boolean(check));

  const overallStatus = checks.some((check) => check.status === "fail")
    ? "fail"
    : checks.some((check) => check.status === "warn")
    ? "warn"
    : "pass";

  return {
    aspectRatio: reduceAspectRatio(input.width, input.height),
    byteSize: input.fileSize,
    checks,
    decimalKb: input.fileSize / decimalKb,
    decimalMb: input.fileSize / decimalMb,
    extension: getVisaPhotoFileExtension(input.fileName),
    fileName: input.fileName || "Unnamed image",
    fileSizeLabel: formatVisaPhotoBytes(input.fileSize),
    formatLabel: getFormatLabel(input.fileType, input.fileName),
    height: input.height,
    overallStatus,
    preset,
    summary: buildSummary(overallStatus, checks),
    width: input.width,
  };
}

export function buildVisaPhotoCopyText(analysis: VisaPhotoAnalysis | null) {
  if (!analysis) return "";

  return [
    `Preset: ${analysis.preset.label}`,
    `Status: ${getVisaPhotoStatusLabel(analysis.overallStatus)}`,
    `Summary: ${analysis.summary}`,
    `File: ${analysis.fileName}`,
    `File size: ${analysis.fileSizeLabel}`,
    `Bytes: ${formatInteger(analysis.byteSize)}`,
    `Decimal KB: ${analysis.decimalKb.toFixed(1)} KB`,
    `Binary KiB: ${(analysis.byteSize / 1024).toFixed(1)} KiB`,
    `Dimensions: ${formatInteger(analysis.width)} x ${formatInteger(
      analysis.height
    )} px`,
    `Aspect ratio: ${analysis.aspectRatio}`,
    `Format: ${analysis.formatLabel}`,
    "",
    "Checks:",
    ...analysis.checks.map(
      (check) =>
        `${check.label}: ${getVisaPhotoStatusLabel(check.status)} - ${
          check.measured
        } (requires ${check.required})`
    ),
  ].join("\n");
}

export function getVisaPhotoStatusLabel(status: VisaPhotoStatus) {
  if (status === "pass") return "Pass";
  if (status === "warn") return "Review";
  return "Needs changes";
}

export function getVisaPhotoRepairRecommendations(
  analysis: VisaPhotoAnalysis
): ToolRepairRecommendation[] {
  if (analysis.overallStatus === "pass") return [];

  const issueLabels = new Set(
    analysis.checks
      .filter((check) => check.status !== "pass")
      .map((check) => check.label)
  );
  const recommendations: ToolRepairRecommendation[] = [];

  if (
    issueLabels.has("Pixel dimensions") ||
    issueLabels.has("Aspect ratio") ||
    issueLabels.has("Orientation")
  ) {
    recommendations.push(commonToolRepairRecommendations.resizeImageByPixels);
  }

  if (issueLabels.has("Aspect ratio") || issueLabels.has("Orientation")) {
    recommendations.push(commonToolRepairRecommendations.cropImageByPixels);
  }

  if (issueLabels.has("File format")) {
    const extension = analysis.extension;

    if (extension === ".png") {
      recommendations.push(commonToolRepairRecommendations.pngToJpgConverter);
    } else if (extension === ".webp") {
      recommendations.push(commonToolRepairRecommendations.webpToJpgConverter);
    } else if (extension === ".avif") {
      recommendations.push(commonToolRepairRecommendations.avifToJpgConverter);
    } else {
      recommendations.push(
        commonToolRepairRecommendations.jpegQualitySliderCompressor
      );
    }
  }

  if (issueLabels.has("File size")) {
    recommendations.push(
      commonToolRepairRecommendations.jpegQualitySliderCompressor
    );
  }

  if (issueLabels.has("Aspect ratio") || issueLabels.has("Orientation")) {
    recommendations.push(commonToolRepairRecommendations.addPaddingToImage);
  }

  return uniqueToolRepairRecommendations(recommendations);
}

export function formatVisaPhotoBytes(bytes: number) {
  if (bytes >= decimalMb) {
    return `${(bytes / decimalMb).toFixed(2)} MB (${(
      bytes /
      (1024 * 1024)
    ).toFixed(2)} MiB, ${formatInteger(bytes)} bytes)`;
  }
  return `${(bytes / decimalKb).toFixed(1)} KB (${(bytes / 1024).toFixed(
    1
  )} KiB, ${formatInteger(bytes)} bytes)`;
}

function checkFileSize(
  preset: VisaPhotoPreset,
  fileSize: number
): VisaPhotoCheck | null {
  const rule = preset.fileSizeRule;
  if (!rule?.minBytes && !rule?.maxBytes) return null;

  const minOk = rule.minBytes === undefined || fileSize >= rule.minBytes;
  const maxOk = rule.maxBytes === undefined || fileSize <= rule.maxBytes;
  const required =
    rule.minBytes !== undefined && rule.maxBytes !== undefined
      ? `${formatVisaPhotoBytes(rule.minBytes)} to ${formatVisaPhotoBytes(
          rule.maxBytes
        )}`
      : rule.minBytes !== undefined
      ? `at least ${formatVisaPhotoBytes(rule.minBytes)}`
      : `at most ${formatVisaPhotoBytes(rule.maxBytes ?? 0)}`;

  return {
    label: "File size",
    measured: formatVisaPhotoBytes(fileSize),
    required,
    status: minOk && maxOk ? "pass" : "fail",
  };
}

function checkFormat(
  preset: VisaPhotoPreset,
  fileType: string,
  fileName: string
): VisaPhotoCheck | null {
  if (!preset.acceptedMimeTypes.length && !preset.acceptedExtensions.length) {
    return null;
  }

  const normalizedType = fileType.toLowerCase();
  const extension = getVisaPhotoFileExtension(fileName);
  const guessedType = extensionToMimeType(extension) ?? normalizedType;
  const actualType = normalizedType || guessedType;
  const typeOk =
    preset.acceptedMimeTypes.length === 0 ||
    preset.acceptedMimeTypes.includes(actualType);
  const extensionOk =
    preset.acceptedExtensions.length === 0 ||
    preset.acceptedExtensions.includes(extension);

  return {
    label: "File format",
    measured: getFormatLabel(fileType, fileName),
    required: [
      preset.acceptedExtensions.join(", "),
      preset.acceptedMimeTypes.join(", "),
    ]
      .filter(Boolean)
      .join(" or "),
    status: typeOk && extensionOk ? "pass" : "fail",
  };
}

function checkDimensions(
  preset: VisaPhotoPreset,
  width: number,
  height: number
): VisaPhotoCheck | null {
  const rule = preset.dimensionRule;
  if (!rule) return null;

  const minWidthOk = rule.minWidth === undefined || width >= rule.minWidth;
  const maxWidthOk = rule.maxWidth === undefined || width <= rule.maxWidth;
  const minHeightOk = rule.minHeight === undefined || height >= rule.minHeight;
  const maxHeightOk = rule.maxHeight === undefined || height <= rule.maxHeight;
  const hasHardRule =
    rule.minWidth !== undefined ||
    rule.maxWidth !== undefined ||
    rule.minHeight !== undefined ||
    rule.maxHeight !== undefined;

  if (!hasHardRule && rule.preferredWidth && rule.preferredHeight) {
    return {
      label: "Pixel dimensions",
      measured: `${formatInteger(width)} x ${formatInteger(height)} px`,
      required: `preferred ${formatInteger(
        rule.preferredWidth
      )} x ${formatInteger(rule.preferredHeight)} px`,
      status:
        width === rule.preferredWidth && height === rule.preferredHeight
          ? "pass"
          : "warn",
    };
  }

  const requirements = [
    rule.minWidth !== undefined
      ? `width at least ${formatInteger(rule.minWidth)} px`
      : "",
    rule.maxWidth !== undefined
      ? `width at most ${formatInteger(rule.maxWidth)} px`
      : "",
    rule.minHeight !== undefined
      ? `height at least ${formatInteger(rule.minHeight)} px`
      : "",
    rule.maxHeight !== undefined
      ? `height at most ${formatInteger(rule.maxHeight)} px`
      : "",
  ].filter(Boolean);

  return {
    label: "Pixel dimensions",
    measured: `${formatInteger(width)} x ${formatInteger(height)} px`,
    required: requirements.join("; ") || "no fixed pixel rule",
    status:
      minWidthOk && maxWidthOk && minHeightOk && maxHeightOk ? "pass" : "fail",
  };
}

function checkAspect(
  preset: VisaPhotoPreset,
  width: number,
  height: number
): VisaPhotoCheck | null {
  if (preset.aspectRule.mode === "none") return null;

  if (preset.aspectRule.mode === "portrait") {
    return {
      label: "Orientation",
      measured:
        width < height ? "Portrait" : width === height ? "Square" : "Landscape",
      required: "portrait image, height greater than width",
      status: height > width ? "pass" : "fail",
    };
  }

  const delta = Math.abs(width - height);
  const maxSide = Math.max(width, height);
  const withinTolerance =
    maxSide > 0 && delta / maxSide <= preset.aspectRule.tolerance;

  return {
    label: "Aspect ratio",
    measured: `${reduceAspectRatio(width, height)} (${formatInteger(
      width
    )} x ${formatInteger(height)} px)`,
    required: "square image, width equals height",
    status: withinTolerance ? "pass" : "fail",
  };
}

function getFormatLabel(fileType: string, fileName: string) {
  const extension = getVisaPhotoFileExtension(fileName) || "no extension";
  return fileType
    ? `${fileType} (${extension})`
    : `Unknown MIME (${extension})`;
}

function buildSummary(status: VisaPhotoStatus, checks: VisaPhotoCheck[]) {
  if (status === "pass") {
    return "The file matches every measurable rule in the selected preset.";
  }

  const failed = checks.filter((check) => check.status === "fail");
  if (failed.length > 0) {
    return `Review ${failed
      .map((check) => check.label.toLowerCase())
      .join(", ")} before uploading this photo.`;
  }

  return "The file is usable for the hard checks, but one preferred value should be reviewed.";
}

function parseAcceptedExtensions(value: string | undefined) {
  if (!value?.trim()) return [];
  return Array.from(
    new Set(
      value
        .split(/[,\s]+/)
        .map((part) => part.trim().toLowerCase())
        .filter(Boolean)
        .map((part) => (part.startsWith(".") ? part : `.${part}`))
        .filter((part) => supportedExtensions.has(part))
    )
  );
}

function extensionToMimeType(extension: string) {
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  if (extension === ".avif") return "image/avif";
  return null;
}

function positiveNumber(value: number | undefined) {
  return Number.isFinite(value) && value !== undefined && value > 0
    ? value
    : undefined;
}

function hasValidDimensions(width: number, height: number) {
  return (
    Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
  );
}

function reduceAspectRatio(width: number, height: number) {
  const divisor = gcd(Math.round(width), Math.round(height));
  return `${Math.round(width) / divisor}:${Math.round(height) / divisor}`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function formatInteger(value: number) {
  return Math.round(value).toLocaleString("en-US");
}
