import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
  uniqueToolRepairRecommendations,
} from "./tool-repair-recommendations";

export const openGraphImageToolSlug = "open-graph-image-checker";

export type OpenGraphImageSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  notes: string;
  compatibility: "recommended" | "mixed" | "not-recommended";
};

export type OpenGraphImageTarget = {
  id: string;
  label: string;
  width: number;
  height: number;
  minimumWidth: number;
  minimumHeight: number;
  note: string;
  sourceLabel: string;
  idealFileSizeBytes?: number;
  maxFileSizeBytes?: number;
  tolerancePercent?: number;
};

export type OpenGraphImageInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  width: number;
  height: number;
};

export type OpenGraphImageFitStatus =
  | "exact"
  | "ready"
  | "minimum"
  | "low-resolution"
  | "crop-risk"
  | "wrong-aspect";

export type OpenGraphImageFileSizeStatus =
  | "ideal"
  | "good"
  | "large"
  | "too-large";

export type OpenGraphImageFormatStatus =
  | "recommended"
  | "mixed"
  | "not-recommended";

export type OpenGraphImageFit = {
  aspectDeltaPercent: number;
  heightDelta: number;
  minimumHeightDelta: number;
  minimumWidthDelta: number;
  scaleFactor: number;
  score: number;
  status: OpenGraphImageFitStatus;
  target: OpenGraphImageTarget;
  widthDelta: number;
};

export type OpenGraphImageAnalysis = {
  aspectRatio: number;
  bestFit: OpenGraphImageFit;
  fileSizeStatus: OpenGraphImageFileSizeStatus;
  fits: OpenGraphImageFit[];
  formatStatus: OpenGraphImageFormatStatus;
  formatType: OpenGraphImageSupportedFileType;
  input: OpenGraphImageInput;
  orientation: "landscape" | "portrait" | "square";
};

const defaultAspectTolerancePercent = 1.5;
const closeAspectTolerancePercent = 8;
const oneKilobyte = 1024;
const oneMegabyte = 1024 * 1024;
const idealOgFileSizeBytes = 300 * oneKilobyte;
const practicalOgFileSizeBytes = 5 * oneMegabyte;
const highRiskOgFileSizeBytes = 8 * oneMegabyte;

export const openGraphImageSupportedFileTypes: OpenGraphImageSupportedFileType[] =
  [
    {
      extension: ".jpg",
      label: "JPG image",
      mimeTypes: ["image/jpeg"],
      notes: "Safest Open Graph choice for photographic preview images.",
      compatibility: "recommended",
    },
    {
      extension: ".jpeg",
      label: "JPEG image",
      mimeTypes: ["image/jpeg"],
      notes: "Safest Open Graph choice for broad scraper compatibility.",
      compatibility: "recommended",
    },
    {
      extension: ".png",
      label: "PNG image",
      mimeTypes: ["image/png"],
      notes:
        "Reliable for logos, product graphics, screenshots, and text-heavy cards.",
      compatibility: "recommended",
    },
    {
      extension: ".webp",
      label: "WebP image",
      mimeTypes: ["image/webp"],
      notes:
        "Useful on modern platforms, but JPG or PNG is still safer for universal Open Graph sharing.",
      compatibility: "mixed",
    },
    {
      extension: ".gif",
      label: "GIF image",
      mimeTypes: ["image/gif"],
      notes:
        "Some preview systems use only the first frame; use a static JPG or PNG for predictable cards.",
      compatibility: "mixed",
    },
    {
      extension: ".avif",
      label: "AVIF image",
      mimeTypes: ["image/avif"],
      notes:
        "Not a safe Open Graph image format for broad social and chat previews.",
      compatibility: "not-recommended",
    },
    {
      extension: ".bmp",
      label: "BMP image",
      mimeTypes: ["image/bmp"],
      notes:
        "Not a practical Open Graph image format; export a JPG or PNG instead.",
      compatibility: "not-recommended",
    },
  ];

export const openGraphImageTargets: OpenGraphImageTarget[] = [
  target(
    "universal-og",
    "Universal Open Graph image",
    1200,
    630,
    600,
    315,
    "Best all-purpose og:image canvas for Facebook, LinkedIn, Slack, Discord, and many link unfurlers.",
    "Open Graph publishing convention",
    idealOgFileSizeBytes,
    practicalOgFileSizeBytes
  ),
  target(
    "facebook-large-preview",
    "Facebook large link preview",
    1200,
    630,
    600,
    315,
    "Large Facebook link previews use the same 1.91:1 family; smaller images can lose the large preview treatment.",
    "Meta sharing practice",
    idealOgFileSizeBytes,
    highRiskOgFileSizeBytes
  ),
  target(
    "linkedin-url-post",
    "LinkedIn URL post image",
    1200,
    627,
    200,
    105,
    "LinkedIn recommends a 1.91:1 image for Page posts with a URL.",
    "LinkedIn Help",
    idealOgFileSizeBytes,
    3 * oneMegabyte
  ),
  target(
    "x-summary-large",
    "X summary large image",
    1200,
    600,
    300,
    157,
    "X large summary cards use a wide image card; Twitter Card tags can fall back to Open Graph values when specific tags are absent.",
    "X Developer Platform",
    idealOgFileSizeBytes,
    practicalOgFileSizeBytes,
    5
  ),
  target(
    "chat-unfurl",
    "Slack and Discord unfurl",
    1200,
    630,
    600,
    315,
    "Practical wide preview target for chat link unfurls that read Open Graph image tags.",
    "Open Graph unfurl convention",
    idealOgFileSizeBytes,
    practicalOgFileSizeBytes
  ),
  target(
    "mobile-message-preview",
    "Mobile message preview",
    1200,
    630,
    300,
    200,
    "Mobile messengers may downscale aggressively, so the image should be wide, readable, and small enough to fetch quickly.",
    "Mobile sharing convention",
    idealOgFileSizeBytes,
    practicalOgFileSizeBytes
  ),
];

const supportedByExtension = new Map(
  openGraphImageSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<string, OpenGraphImageSupportedFileType>();

for (const fileType of openGraphImageSupportedFileTypes) {
  for (const mimeType of fileType.mimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

export function getOpenGraphImageAcceptValue() {
  const extensions = openGraphImageSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = openGraphImageSupportedFileTypes.flatMap(
    (fileType) => fileType.mimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectOpenGraphImageFileSupport(
  file: Pick<File, "name" | "type">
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

export function analyzeOpenGraphImage(
  input: OpenGraphImageInput
): OpenGraphImageAnalysis {
  const formatType =
    detectOpenGraphImageFileSupport({
      name: input.fileName,
      type: input.fileType,
    }) ?? openGraphImageSupportedFileTypes[0];
  const aspectRatio = input.width / input.height;
  const orientation = getOrientation(input.width, input.height);
  const fits = openGraphImageTargets
    .map((target) => analyzeTarget(target, input))
    .sort((left, right) => right.score - left.score);
  const bestFit = fits[0];

  if (!bestFit) {
    throw new Error("No Open Graph image targets are configured.");
  }

  return {
    aspectRatio,
    bestFit,
    fileSizeStatus: getOpenGraphImageFileSizeStatus(
      input.fileSize,
      bestFit.target.maxFileSizeBytes
    ),
    fits,
    formatStatus: formatType.compatibility,
    formatType,
    input,
    orientation,
  };
}

export function getOpenGraphImageStatusLabel(status: OpenGraphImageFitStatus) {
  if (status === "exact") return "Exact";
  if (status === "ready") return "Ready";
  if (status === "minimum") return "Minimum size";
  if (status === "low-resolution") return "Too small";
  if (status === "crop-risk") return "Crop risk";
  return "Wrong ratio";
}

export function getOpenGraphImageStatusTone(status: OpenGraphImageFitStatus) {
  if (status === "exact" || status === "ready") return "success" as const;
  if (status === "minimum" || status === "crop-risk") return "warning" as const;
  return "danger" as const;
}

export function getOpenGraphImageFileSizeStatusLabel(
  status: OpenGraphImageFileSizeStatus
) {
  if (status === "ideal") return "Ideal";
  if (status === "good") return "Good";
  if (status === "large") return "Large";
  return "Too large";
}

export function getOpenGraphImageFileSizeTone(
  status: OpenGraphImageFileSizeStatus
) {
  if (status === "ideal" || status === "good") return "success" as const;
  if (status === "large") return "warning" as const;
  return "danger" as const;
}

export function getOpenGraphImageFormatLabel(
  status: OpenGraphImageFormatStatus
) {
  if (status === "recommended") return "Recommended";
  if (status === "mixed") return "Mixed support";
  return "Not recommended";
}

export function getOpenGraphImageFormatTone(
  status: OpenGraphImageFormatStatus
) {
  if (status === "recommended") return "success" as const;
  if (status === "mixed") return "warning" as const;
  return "danger" as const;
}

export function getOpenGraphImageRecommendation(
  analysis: OpenGraphImageAnalysis
) {
  const fit = analysis.bestFit;

  if (analysis.formatStatus === "not-recommended") {
    return `Export this image as JPG or PNG before using it as og:image. Then resize it to ${fit.target.width} x ${fit.target.height} px for ${fit.target.label}.`;
  }

  if (analysis.fileSizeStatus === "too-large") {
    return "Compress the file before publishing. Large og:image files can be skipped, cached slowly, or heavily recompressed by social and chat scrapers.";
  }

  if (fit.status === "exact") {
    return `Use this image as-is for ${fit.target.label}, then add og:image:width, og:image:height, and og:image:alt metadata.`;
  }

  if (fit.status === "ready") {
    return `The aspect ratio fits ${fit.target.label}; export a final ${fit.target.width} x ${fit.target.height} px version for predictable previews.`;
  }

  if (fit.status === "minimum") {
    return `This image can work as a minimum-size preview, but a ${fit.target.width} x ${fit.target.height} px export will look sharper on high-density screens.`;
  }

  if (fit.status === "crop-risk") {
    return `Crop to ${formatOpenGraphImageAspectRatio(
      fit.target.width,
      fit.target.height
    )} before publishing so titles, faces, and product details stay inside the visible preview.`;
  }

  return `Create a separate ${fit.target.width} x ${fit.target.height} px image for ${fit.target.label}.`;
}

export function getOpenGraphImageRepairRecommendations(
  analysis: OpenGraphImageAnalysis
): ToolRepairRecommendation[] {
  const recommendations: ToolRepairRecommendation[] = [];
  const fit = analysis.bestFit;

  if (
    fit.status === "ready" ||
    fit.status === "minimum" ||
    fit.status === "low-resolution"
  ) {
    recommendations.push(commonToolRepairRecommendations.resizeImageByPixels);
  }

  if (fit.status === "crop-risk" || fit.status === "wrong-aspect") {
    recommendations.push(
      commonToolRepairRecommendations.cropImageByPixels,
      commonToolRepairRecommendations.addPaddingToImage,
      commonToolRepairRecommendations.resizeImageByPixels
    );
  }

  if (analysis.formatStatus !== "recommended") {
    const extension = getFileExtension(analysis.input.fileName);

    if (extension === ".webp") {
      recommendations.push(commonToolRepairRecommendations.webpToJpgConverter);
    } else if (extension === ".avif") {
      recommendations.push(commonToolRepairRecommendations.avifToJpgConverter);
    } else if (extension === ".bmp") {
      recommendations.push(commonToolRepairRecommendations.bmpToPngConverter);
    } else if (extension === ".gif") {
      recommendations.push(
        commonToolRepairRecommendations.gifToPngFirstFrameConverter
      );
    }
  }

  if (
    analysis.fileSizeStatus === "large" ||
    analysis.fileSizeStatus === "too-large"
  ) {
    recommendations.push(
      commonToolRepairRecommendations.jpegQualitySliderCompressor
    );
  }

  return uniqueToolRepairRecommendations(recommendations);
}

export function formatOpenGraphImageAspectRatio(width: number, height: number) {
  return formatAspectRatio(width, height);
}

export function formatOpenGraphImageFileSize(bytes: number) {
  if (bytes < oneMegabyte) {
    return `${Math.max(1, Math.round(bytes / oneKilobyte))} KB`;
  }

  return `${formatDecimal(bytes / oneMegabyte)} MB`;
}

export function getOpenGraphImageMetaSnippet(analysis: OpenGraphImageAnalysis) {
  const mimeType = getRecommendedMimeType(analysis.formatType);

  return [
    '<meta property="og:image" content="https://example.com/og-image.jpg" />',
    `<meta property="og:image:type" content="${mimeType}" />`,
    `<meta property="og:image:width" content="${analysis.input.width}" />`,
    `<meta property="og:image:height" content="${analysis.input.height}" />`,
    '<meta property="og:image:alt" content="Short description of the preview image" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join("\n");
}

function target(
  id: string,
  label: string,
  width: number,
  height: number,
  minimumWidth: number,
  minimumHeight: number,
  note: string,
  sourceLabel: string,
  idealFileSizeBytes = idealOgFileSizeBytes,
  maxFileSizeBytes = practicalOgFileSizeBytes,
  tolerancePercent = defaultAspectTolerancePercent
): OpenGraphImageTarget {
  return {
    id,
    label,
    width,
    height,
    minimumWidth,
    minimumHeight,
    note,
    sourceLabel,
    idealFileSizeBytes,
    maxFileSizeBytes,
    tolerancePercent,
  };
}

function analyzeTarget(
  target: OpenGraphImageTarget,
  input: OpenGraphImageInput
): OpenGraphImageFit {
  const targetAspect = target.width / target.height;
  const inputAspect = input.width / input.height;
  const tolerance = target.tolerancePercent ?? defaultAspectTolerancePercent;
  const aspectDeltaPercent =
    (Math.abs(inputAspect - targetAspect) / targetAspect) * 100;
  const widthDelta = input.width - target.width;
  const heightDelta = input.height - target.height;
  const minimumWidthDelta = input.width - target.minimumWidth;
  const minimumHeightDelta = input.height - target.minimumHeight;
  const scaleFactor = Math.min(
    input.width / target.width,
    input.height / target.height
  );
  const exact = input.width === target.width && input.height === target.height;
  const aspectMatches = aspectDeltaPercent <= tolerance;
  const aspectClose = aspectDeltaPercent <= closeAspectTolerancePercent;
  const meetsTarget =
    input.width >= target.width && input.height >= target.height;
  const meetsMinimum =
    input.width >= target.minimumWidth && input.height >= target.minimumHeight;
  let status: OpenGraphImageFitStatus;

  if (exact) {
    status = "exact";
  } else if (aspectMatches && meetsTarget) {
    status = "ready";
  } else if (aspectMatches && meetsMinimum) {
    status = "minimum";
  } else if (aspectMatches) {
    status = "low-resolution";
  } else if (aspectClose) {
    status = "crop-risk";
  } else {
    status = "wrong-aspect";
  }

  return {
    aspectDeltaPercent,
    heightDelta,
    minimumHeightDelta,
    minimumWidthDelta,
    scaleFactor,
    score: getFitScore(status, aspectDeltaPercent, scaleFactor),
    status,
    target,
    widthDelta,
  };
}

function getFitScore(
  status: OpenGraphImageFitStatus,
  aspectDeltaPercent: number,
  scaleFactor: number
) {
  const scalePenalty = Math.max(0, 1 - scaleFactor) * 15;

  if (status === "exact") return 100;
  if (status === "ready") return 92 - aspectDeltaPercent;
  if (status === "minimum") return 74 - aspectDeltaPercent - scalePenalty;
  if (status === "crop-risk") return 52 - aspectDeltaPercent;
  if (status === "low-resolution")
    return 40 - aspectDeltaPercent - scalePenalty;
  return Math.max(0, 25 - aspectDeltaPercent);
}

function getOpenGraphImageFileSizeStatus(
  bytes: number,
  maxFileSizeBytes = practicalOgFileSizeBytes
): OpenGraphImageFileSizeStatus {
  if (bytes <= idealOgFileSizeBytes) return "ideal";
  if (bytes <= maxFileSizeBytes) return "good";
  if (bytes <= highRiskOgFileSizeBytes) return "large";
  return "too-large";
}

function getRecommendedMimeType(fileType: OpenGraphImageSupportedFileType) {
  if (fileType.extension === ".png") return "image/png";
  if (fileType.compatibility === "recommended") return "image/jpeg";
  return "image/jpeg";
}

function getOrientation(width: number, height: number) {
  if (width === height) return "square";
  return width > height ? "landscape" : "portrait";
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function formatAspectRatio(width: number, height: number) {
  const divisor = greatestCommonDivisor(width, height);
  const simplifiedWidth = width / divisor;
  const simplifiedHeight = height / divisor;

  if (simplifiedWidth > 30 || simplifiedHeight > 30) {
    return `${formatDecimal(width / height)}:1`;
  }

  return `${simplifiedWidth}:${simplifiedHeight}`;
}

function greatestCommonDivisor(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);

  while (b > 0) {
    const next = b;
    b = a % b;
    a = next;
  }

  return a || 1;
}

function formatDecimal(value: number) {
  return value.toFixed(2).replace(/\.?0+$/, "");
}
