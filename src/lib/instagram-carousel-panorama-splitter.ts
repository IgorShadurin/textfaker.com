export type InstagramCarouselFitMode = "cover" | "contain";

export type InstagramCarouselExportMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type InstagramCarouselPreset = {
  id: string;
  label: string;
  slideHeight: number;
  slideWidth: number;
};

export type InstagramCarouselLayoutOptions = {
  fitMode: InstagramCarouselFitMode;
  slideCount: number;
  slideHeight: number;
  slideWidth: number;
  sourceHeight: number;
  sourceWidth: number;
};

export type InstagramCarouselSlide = {
  crop: {
    height: number;
    width: number;
    x: number;
    y: number;
  };
  fileName: string;
  index: number;
  outputHeight: number;
  outputWidth: number;
  slideNumber: number;
};

export type InstagramCarouselLayout = {
  cropHeight: number;
  cropWidth: number;
  fitMode: InstagramCarouselFitMode;
  outputHeight: number;
  outputWidth: number;
  scale: number;
  slideCount: number;
  slideHeight: number;
  slideWidth: number;
  slides: InstagramCarouselSlide[];
  sourceHeight: number;
  sourceWidth: number;
  targetRatio: number;
};

export type InstagramCarouselCopySummary = {
  fileName: string;
  fitMode: InstagramCarouselFitMode;
  outputMimeType: string;
  slideCount: number;
  slideHeight: number;
  slideWidth: number;
  sourceHeight: number;
  sourceWidth: number;
  zipSize?: number;
};

export const instagramCarouselPresets: InstagramCarouselPreset[] = [
  {
    id: "portrait-4x5",
    label: "Portrait 4:5 - 1080 x 1350",
    slideWidth: 1080,
    slideHeight: 1350,
  },
  {
    id: "square",
    label: "Square 1:1 - 1080 x 1080",
    slideWidth: 1080,
    slideHeight: 1080,
  },
  {
    id: "portrait-3x4",
    label: "Portrait 3:4 - 1080 x 1440",
    slideWidth: 1080,
    slideHeight: 1440,
  },
  {
    id: "landscape",
    label: "Landscape 1.91:1 - 1080 x 566",
    slideWidth: 1080,
    slideHeight: 566,
  },
  {
    id: "custom",
    label: "Custom slide size",
    slideWidth: 1080,
    slideHeight: 1350,
  },
];

export const instagramCarouselOutputFormats = [
  {
    extension: ".png",
    label: "PNG",
    mimeType: "image/png",
    supportsQuality: false,
  },
  {
    extension: ".jpg",
    label: "JPG",
    mimeType: "image/jpeg",
    supportsQuality: true,
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    supportsQuality: true,
  },
] as const;

export function createInstagramCarouselLayout(
  options: InstagramCarouselLayoutOptions,
  baseFileName = "instagram-carousel"
): InstagramCarouselLayout {
  const sourceWidth = clampWholeNumber(options.sourceWidth, 1, 20000);
  const sourceHeight = clampWholeNumber(options.sourceHeight, 1, 20000);
  const slideCount = clampWholeNumber(options.slideCount, 2, 20);
  const slideWidth = clampWholeNumber(options.slideWidth, 120, 4096);
  const slideHeight = clampWholeNumber(options.slideHeight, 120, 4096);
  const fitMode = options.fitMode;
  const targetRatio = (slideWidth * slideCount) / slideHeight;
  const crop =
    fitMode === "cover"
      ? calculateCoverCrop(sourceWidth, sourceHeight, targetRatio)
      : { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const cropWidth = crop.width;
  const cropHeight = crop.height;
  const outputWidth = slideWidth * slideCount;
  const outputHeight = slideHeight;
  const scale = outputWidth / cropWidth;

  const slides = Array.from({ length: slideCount }, (_, index) => {
    const cropX = crop.x + Math.round((index * cropWidth) / slideCount);
    const nextCropX =
      index === slideCount - 1
        ? crop.x + cropWidth
        : crop.x + Math.round(((index + 1) * cropWidth) / slideCount);

    return {
      crop: {
        x: cropX,
        y: crop.y,
        width: Math.max(1, nextCropX - cropX),
        height: cropHeight,
      },
      fileName: buildInstagramCarouselSlideFileName(
        baseFileName,
        index + 1,
        "image/png"
      ),
      index,
      outputHeight: slideHeight,
      outputWidth: slideWidth,
      slideNumber: index + 1,
    };
  });

  return {
    cropHeight,
    cropWidth,
    fitMode,
    outputHeight,
    outputWidth,
    scale,
    slideCount,
    slideHeight,
    slideWidth,
    slides,
    sourceHeight,
    sourceWidth,
    targetRatio,
  };
}

export function buildInstagramCarouselSlideFileName(
  originalName: string,
  slideNumber: number,
  mimeType: InstagramCarouselExportMimeType
) {
  const extension = getInstagramCarouselOutputFormat(mimeType).extension;
  const baseName = sanitizeBaseName(originalName);
  return `${baseName}-carousel-slide-${String(slideNumber).padStart(
    2,
    "0"
  )}${extension}`;
}

export function buildInstagramCarouselZipFileName(originalName: string) {
  return `${sanitizeBaseName(originalName)}-instagram-carousel.zip`;
}

export function getInstagramCarouselOutputFormat(
  mimeType: InstagramCarouselExportMimeType
) {
  return (
    instagramCarouselOutputFormats.find(
      (format) => format.mimeType === mimeType
    ) ?? instagramCarouselOutputFormats[0]
  );
}

export function buildInstagramCarouselCopyText(
  summary: InstagramCarouselCopySummary,
  slides: InstagramCarouselSlide[]
) {
  return [
    "Instagram Carousel Panorama Splitter result: ready",
    `Source file: ${summary.fileName}`,
    `Source width: ${summary.sourceWidth}px`,
    `Source height: ${summary.sourceHeight}px`,
    `Slide count: ${summary.slideCount}`,
    `Slide width: ${summary.slideWidth}px`,
    `Slide height: ${summary.slideHeight}px`,
    `Fit mode: ${summary.fitMode}`,
    `Output MIME type: ${summary.outputMimeType}`,
    summary.zipSize === undefined
      ? null
      : `ZIP size: ${formatInstagramCarouselBytes(summary.zipSize)}`,
    ...slides
      .slice()
      .sort((a, b) => a.slideNumber - b.slideNumber)
      .map(
        (slide) =>
          `Slide ${slide.slideNumber}: ${slide.fileName}, crop ${slide.crop.x},${slide.crop.y},${slide.crop.width}x${slide.crop.height}, output ${slide.outputWidth}x${slide.outputHeight}`
      ),
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatInstagramCarouselBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${
    units[exponent]
  }`;
}

function calculateCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  targetRatio: number
) {
  const sourceRatio = sourceWidth / sourceHeight;

  if (sourceRatio > targetRatio) {
    const width = Math.round(sourceHeight * targetRatio);
    return {
      x: Math.floor((sourceWidth - width) / 2),
      y: 0,
      width,
      height: sourceHeight,
    };
  }

  const height = Math.round(sourceWidth / targetRatio);
  return {
    x: 0,
    y: Math.floor((sourceHeight - height) / 2),
    width: sourceWidth,
    height,
  };
}

function sanitizeBaseName(originalName: string) {
  return (
    originalName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "instagram-carousel"
  );
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
