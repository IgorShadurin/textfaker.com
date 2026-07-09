export type EtsyListingImageIssueLevel = "fail" | "pass" | "warn";

export type EtsyListingImageIssue = {
  detail: string;
  id: string;
  label: string;
  level: EtsyListingImageIssueLevel;
};

export type EtsyListingImageInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  hasTransparency?: boolean;
  height: number;
  imageIndex?: number;
  isAnimated?: boolean;
  width: number;
};

export type EtsyListingThumbnailCrop = {
  cropHeight: number;
  cropWidth: number;
  keepPercent: number;
  mode: "crop-height" | "crop-width" | "no-crop";
  ratioLabel: string;
};

export type EtsyListingImageAnalysis = {
  aspectRatio: string;
  copyText: string;
  fileName: string;
  fileSizeLabel: string;
  fileTypeLabel: string;
  height: number;
  imageIndex: number;
  issues: EtsyListingImageIssue[];
  orientation: "landscape" | "portrait" | "square";
  overallStatus: EtsyListingImageIssueLevel;
  thumbnail43: EtsyListingThumbnailCrop;
  thumbnailSquare: EtsyListingThumbnailCrop;
  tidyFileName: string;
  width: number;
};

export type EtsyListingBatchAnalysis = {
  analyses: EtsyListingImageAnalysis[];
  copyText: string;
  failCount: number;
  passCount: number;
  summary: string;
  warnCount: number;
};

export const etsyListingImageToolSlug = "etsy-listing-image-checker";
export const etsyListingRecommendedPixels = 2000;
export const etsyListingFirstImageMinimumPixels = 635;
export const etsyListingUploadWarningBytes = 1_000_000;
export const etsyListingMaxImages = 10;

const etsySupportedExtensions = new Set([
  ".gif",
  ".heic",
  ".jpg",
  ".jpeg",
  ".png",
  ".svg",
]);

const browserDecodableExtensions = new Set([
  ".avif",
  ".bmp",
  ".gif",
  ".jpg",
  ".jpeg",
  ".png",
  ".svg",
  ".webp",
]);

const browserDecodableMimeTypes = new Set([
  "image/avif",
  "image/bmp",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/webp",
]);

export const etsyListingImageAcceptValue = [
  ...Array.from(browserDecodableMimeTypes),
  ...Array.from(browserDecodableExtensions),
  ".heic",
].join(",");

export function getEtsyListingImageExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase();
  if (!normalized.includes(".")) return "";
  const extension = normalized.split(".").pop();
  return extension ? `.${extension}` : "";
}

export function detectEtsyListingImageFileSupport(
  file: Pick<File, "name" | "size" | "type">
) {
  const extension = getEtsyListingImageExtension(file.name);
  const mimeType = file.type.toLowerCase();
  const browserCanDecode =
    browserDecodableExtensions.has(extension) ||
    browserDecodableMimeTypes.has(mimeType);
  const etsyCanAccept = etsySupportedExtensions.has(extension);

  return {
    browserCanDecode,
    etsyCanAccept,
    extension,
    isEmpty: file.size <= 0,
    isHeic: extension === ".heic",
    isSupportedForChecking: file.size > 0 && browserCanDecode,
    mimeType,
  };
}

export function analyzeEtsyListingImage(
  input: EtsyListingImageInput
): EtsyListingImageAnalysis | null {
  if (!isPositiveInteger(input.width) || !isPositiveInteger(input.height)) {
    return null;
  }

  const imageIndex = Math.max(1, Math.trunc(input.imageIndex ?? 1));
  const extension = getEtsyListingImageExtension(input.fileName);
  const issues: EtsyListingImageIssue[] = [];
  const orientation = getOrientation(input.width, input.height);

  issues.push(createFileTypeIssue(extension));
  issues.push(createFileSizeIssue(input.fileSize));
  issues.push(createDimensionIssue(input.width, input.height, imageIndex));
  issues.push(createFirstImageOrientationIssue(orientation, imageIndex));
  issues.push(createTransparencyIssue(extension, input.hasTransparency));
  issues.push(createAnimatedGifIssue(extension, input.isAnimated));

  const thumbnail43 = calculateThumbnailCrop(input.width, input.height, 4 / 3);
  const thumbnailSquare = calculateThumbnailCrop(input.width, input.height, 1);

  issues.push(createCropIssue(thumbnail43, "4:3 search thumbnail"));
  issues.push(createCropIssue(thumbnailSquare, "square mobile thumbnail"));

  const failCount = issues.filter((issue) => issue.level === "fail").length;
  const warnCount = issues.filter((issue) => issue.level === "warn").length;
  const overallStatus: EtsyListingImageIssueLevel =
    failCount > 0 ? "fail" : warnCount > 0 ? "warn" : "pass";
  const analysis: EtsyListingImageAnalysis = {
    aspectRatio: formatAspectRatio(input.width, input.height),
    copyText: "",
    fileName: input.fileName,
    fileSizeLabel: formatBytes(input.fileSize),
    fileTypeLabel: extension ? extension.slice(1).toUpperCase() : "Unknown",
    height: input.height,
    imageIndex,
    issues,
    orientation,
    overallStatus,
    thumbnail43,
    thumbnailSquare,
    tidyFileName: createEtsyListingImageFileName(input.fileName, imageIndex),
    width: input.width,
  };

  analysis.copyText = buildEtsyListingImageCopyText(analysis);
  return analysis;
}

export function analyzeEtsyListingImageBatch(
  inputs: EtsyListingImageInput[]
): EtsyListingBatchAnalysis {
  const analyses = inputs
    .map((input, index) =>
      analyzeEtsyListingImage({
        ...input,
        imageIndex: input.imageIndex ?? index + 1,
      })
    )
    .filter((analysis): analysis is EtsyListingImageAnalysis =>
      Boolean(analysis)
    );
  const passCount = analyses.filter(
    (analysis) => analysis.overallStatus === "pass"
  ).length;
  const warnCount = analyses.filter(
    (analysis) => analysis.overallStatus === "warn"
  ).length;
  const failCount = analyses.filter(
    (analysis) => analysis.overallStatus === "fail"
  ).length;
  const summary =
    analyses.length === 0
      ? "No readable listing images were checked."
      : failCount > 0
      ? `${failCount} listing image${
          failCount === 1 ? "" : "s"
        } need fixes before upload.`
      : warnCount > 0
      ? `${warnCount} listing image${
          warnCount === 1 ? "" : "s"
        } have warnings to review.`
      : "All checked listing images look ready against the measurable Etsy checks.";

  return {
    analyses,
    copyText: buildEtsyListingBatchCopyText(analyses, summary),
    failCount,
    passCount,
    summary,
    warnCount,
  };
}

export function calculateThumbnailCrop(
  width: number,
  height: number,
  targetRatio: number
): EtsyListingThumbnailCrop {
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) {
    return {
      cropHeight: 0,
      cropWidth: 0,
      keepPercent: 0,
      mode: "no-crop",
      ratioLabel: formatTargetRatio(targetRatio),
    };
  }

  const sourceRatio = width / height;
  if (Math.abs(sourceRatio - targetRatio) <= 0.01) {
    return {
      cropHeight: height,
      cropWidth: width,
      keepPercent: 100,
      mode: "no-crop",
      ratioLabel: formatTargetRatio(targetRatio),
    };
  }

  if (sourceRatio > targetRatio) {
    const cropWidth = Math.round(height * targetRatio);
    return {
      cropHeight: height,
      cropWidth,
      keepPercent: round((cropWidth / width) * 100, 1),
      mode: "crop-width",
      ratioLabel: formatTargetRatio(targetRatio),
    };
  }

  const cropHeight = Math.round(width / targetRatio);
  return {
    cropHeight,
    cropWidth: width,
    keepPercent: round((cropHeight / height) * 100, 1),
    mode: "crop-height",
    ratioLabel: formatTargetRatio(targetRatio),
  };
}

export function hasAnimatedGifFrames(bytes: Uint8Array) {
  if (bytes.length < 16) return false;
  const header = String.fromCharCode(...bytes.slice(0, 6));
  if (header !== "GIF87a" && header !== "GIF89a") return false;

  let imageDescriptorCount = 0;
  for (let index = 13; index < bytes.length; index += 1) {
    if (bytes[index] === 0x2c) {
      imageDescriptorCount += 1;
      if (imageDescriptorCount > 1) return true;
    }
  }
  return false;
}

export function createEtsyListingImageFileName(
  fileName: string,
  imageIndex: number
) {
  const extension = getEtsyListingImageExtension(fileName) || ".jpg";
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const normalizedBase = base || "etsy-listing-photo";
  const paddedIndex = String(Math.max(1, imageIndex)).padStart(2, "0");
  return `listing-${paddedIndex}-${normalizedBase}${extension}`;
}

export function buildEtsyListingImageCopyText(
  analysis: EtsyListingImageAnalysis
) {
  const lines = [
    "Etsy Listing Image Checker",
    `File: ${analysis.fileName}`,
    `Image number: ${analysis.imageIndex}`,
    `Status: ${getEtsyListingStatusLabel(analysis.overallStatus)}`,
    `Dimensions: ${analysis.width} x ${analysis.height}px`,
    `Aspect ratio: ${analysis.aspectRatio}`,
    `Orientation: ${analysis.orientation}`,
    `File size: ${analysis.fileSizeLabel}`,
    `File type: ${analysis.fileTypeLabel}`,
    `Suggested filename: ${analysis.tidyFileName}`,
    `4:3 thumbnail keeps: ${analysis.thumbnail43.keepPercent}%`,
    `Square thumbnail keeps: ${analysis.thumbnailSquare.keepPercent}%`,
    "Checks:",
    ...analysis.issues.map(
      (issue) =>
        `- ${getEtsyListingStatusLabel(issue.level)}: ${issue.label} - ${
          issue.detail
        }`
    ),
  ];

  return lines.join("\n");
}

export function buildEtsyListingBatchCopyText(
  analyses: EtsyListingImageAnalysis[],
  summary: string
) {
  return [
    "Etsy Listing Image Checker",
    summary,
    `Images checked: ${analyses.length}`,
    "",
    ...analyses.flatMap((analysis) => [analysis.copyText, ""]),
  ]
    .join("\n")
    .trim();
}

export function getEtsyListingStatusLabel(status: EtsyListingImageIssueLevel) {
  if (status === "pass") return "Ready";
  if (status === "warn") return "Review";
  return "Fix needed";
}

export function getEtsyListingStatusTone(status: EtsyListingImageIssueLevel) {
  if (status === "pass")
    return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (status === "warn") return "text-amber-700 bg-amber-50 border-amber-200";
  return "text-red-700 bg-red-50 border-red-200";
}

function createFileTypeIssue(extension: string): EtsyListingImageIssue {
  if (etsySupportedExtensions.has(extension)) {
    return {
      detail: `${extension.toUpperCase()} is in Etsy's supported shop image extension list.`,
      id: "file-type-supported",
      label: "File type",
      level: "pass",
    };
  }

  return {
    detail:
      "Etsy's supported shop image extensions are JPG, GIF, PNG, SVG, and HEIC. Export this image to one of those formats before upload.",
    id: "file-type-unsupported",
    label: "File type",
    level: "fail",
  };
}

function createFileSizeIssue(fileSize: number): EtsyListingImageIssue {
  if (fileSize <= etsyListingUploadWarningBytes) {
    return {
      detail:
        "File is at or below 1 MB, which is friendlier for slower uploads.",
      id: "file-size-ready",
      label: "Upload size",
      level: "pass",
    };
  }

  return {
    detail:
      "Etsy says images larger than 1 MB may not finish uploading on slower connections; compress if upload is slow.",
    id: "file-size-warning",
    label: "Upload size",
    level: "warn",
  };
}

function createDimensionIssue(
  width: number,
  height: number,
  imageIndex: number
): EtsyListingImageIssue {
  if (
    imageIndex === 1 &&
    (width < etsyListingFirstImageMinimumPixels ||
      height < etsyListingFirstImageMinimumPixels)
  ) {
    return {
      detail:
        "The first listing photo should be at least 635 x 635 px to avoid lower search placement.",
      id: "first-image-too-small",
      label: "First image minimum",
      level: "fail",
    };
  }

  if (
    width >= etsyListingRecommendedPixels &&
    height >= etsyListingRecommendedPixels
  ) {
    return {
      detail: "Width and height are both at least 2000 px.",
      id: "recommended-size-ready",
      label: "Recommended size",
      level: "pass",
    };
  }

  return {
    detail:
      "Etsy recommends listing photos with width and height of at least 2000 px or more for zoom/detail quality.",
    id: "recommended-size-warning",
    label: "Recommended size",
    level: "warn",
  };
}

function createFirstImageOrientationIssue(
  orientation: EtsyListingImageAnalysis["orientation"],
  imageIndex: number
): EtsyListingImageIssue {
  if (imageIndex !== 1) {
    return {
      detail:
        "First-photo orientation rule does not apply to this gallery image.",
      id: "supporting-image-orientation",
      label: "First photo orientation",
      level: "pass",
    };
  }

  if (orientation === "landscape" || orientation === "square") {
    return {
      detail: "First listing photo is landscape or square.",
      id: "first-image-orientation-ready",
      label: "First photo orientation",
      level: "pass",
    };
  }

  return {
    detail:
      "Etsy recommends a landscape or square first listing photo because thumbnails crop more predictably.",
    id: "first-image-portrait-warning",
    label: "First photo orientation",
    level: "warn",
  };
}

function createTransparencyIssue(
  extension: string,
  hasTransparency: boolean | undefined
): EtsyListingImageIssue {
  if (extension !== ".png") {
    return {
      detail: "Transparency warning applies only to PNG files.",
      id: "transparency-not-applicable",
      label: "Transparent PNG",
      level: "pass",
    };
  }

  if (hasTransparency === true) {
    return {
      detail:
        "Transparent PNG areas can appear black on Etsy. Flatten the image onto a background before upload.",
      id: "transparent-png-warning",
      label: "Transparent PNG",
      level: "warn",
    };
  }

  if (hasTransparency === false) {
    return {
      detail: "No transparent pixels were detected in this PNG.",
      id: "transparent-png-ready",
      label: "Transparent PNG",
      level: "pass",
    };
  }

  return {
    detail: "Transparency was not checked for this PNG.",
    id: "transparent-png-not-checked",
    label: "Transparent PNG",
    level: "warn",
  };
}

function createAnimatedGifIssue(
  extension: string,
  isAnimated: boolean | undefined
): EtsyListingImageIssue {
  if (extension !== ".gif") {
    return {
      detail: "Animation warning applies only to GIF files.",
      id: "animation-not-applicable",
      label: "Animated GIF",
      level: "pass",
    };
  }

  if (isAnimated) {
    return {
      detail:
        "Animated GIF files are not supported for Etsy shop images. Export a still JPG, PNG, or non-animated GIF.",
      id: "animated-gif-fail",
      label: "Animated GIF",
      level: "fail",
    };
  }

  return {
    detail: "This GIF appears to contain a single frame.",
    id: "static-gif-ready",
    label: "Animated GIF",
    level: "pass",
  };
}

function createCropIssue(
  crop: EtsyListingThumbnailCrop,
  label: string
): EtsyListingImageIssue {
  if (crop.keepPercent >= 70) {
    return {
      detail: `${label} keeps about ${crop.keepPercent}% of the image.`,
      id: `${crop.ratioLabel}-crop-ready`,
      label,
      level: "pass",
    };
  }

  if (crop.keepPercent >= 55) {
    return {
      detail: `${label} keeps about ${crop.keepPercent}% of the image. Keep important product details centered.`,
      id: `${crop.ratioLabel}-crop-review`,
      label,
      level: "warn",
    };
  }

  return {
    detail: `${label} keeps only about ${crop.keepPercent}% of the image after center crop.`,
    id: `${crop.ratioLabel}-crop-risk`,
    label,
    level: "fail",
  };
}

function getOrientation(width: number, height: number) {
  if (width === height) return "square";
  return width > height ? "landscape" : "portrait";
}

function formatAspectRatio(width: number, height: number) {
  const divisor = greatestCommonDivisor(width, height);
  return `${width / divisor}:${height / divisor}`;
}

function formatTargetRatio(ratio: number) {
  if (Math.abs(ratio - 1) <= 0.01) return "1-1";
  if (Math.abs(ratio - 4 / 3) <= 0.01) return "4-3";
  return ratio.toFixed(2).replace(".", "-");
}

function greatestCommonDivisor(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b) {
    const next = b;
    b = a % b;
    a = next;
  }
  return a || 1;
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${round(value, value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

function isPositiveInteger(value: number) {
  return Number.isInteger(value) && value > 0;
}

function round(value: number, decimals: number) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
