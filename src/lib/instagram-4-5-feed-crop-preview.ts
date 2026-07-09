export type Instagram45CropMode = "crop" | "pad";

export type Instagram45OutputMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export type Instagram45CropInput = {
  fileName?: string;
  sourceHeight: number;
  sourceWidth: number;
  focalX?: number;
  focalY?: number;
  mode?: Instagram45CropMode;
  outputWidth?: number;
  outputMimeType?: Instagram45OutputMimeType;
};

export type Instagram45CropResult = {
  crop: {
    height: number;
    width: number;
    x: number;
    y: number;
  };
  cropLossPercent: number;
  fileName: string;
  mode: Instagram45CropMode;
  outputHeight: number;
  outputMimeType: Instagram45OutputMimeType;
  outputWidth: number;
  removed: {
    bottom: number;
    left: number;
    right: number;
    top: number;
  };
  sourceAspectRatio: number;
  sourceHeight: number;
  sourceWidth: number;
  status: "already-4-5" | "crop-needed" | "pad-needed";
  targetAspectRatio: number;
  validationMessages: string[];
};

export const instagram45OutputFormats = [
  {
    extension: ".jpg",
    label: "JPG",
    mimeType: "image/jpeg",
    supportsQuality: true,
  },
  {
    extension: ".png",
    label: "PNG",
    mimeType: "image/png",
    supportsQuality: false,
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeType: "image/webp",
    supportsQuality: true,
  },
] as const;

export const instagram45TargetAspectRatio = 4 / 5;
export const instagram45DefaultOutputWidth = 1080;
export const instagram45DefaultOutputHeight = 1350;

export function createInstagram45CropResult(
  input: Instagram45CropInput
): Instagram45CropResult {
  const sourceWidth = clampWholeNumber(input.sourceWidth, 1, 20000);
  const sourceHeight = clampWholeNumber(input.sourceHeight, 1, 20000);
  const mode = input.mode ?? "crop";
  const outputMimeType = input.outputMimeType ?? "image/jpeg";
  const outputWidth = clampWholeNumber(
    input.outputWidth ?? instagram45DefaultOutputWidth,
    320,
    4096
  );
  const outputHeight = Math.round(outputWidth / instagram45TargetAspectRatio);
  const sourceAspectRatio = sourceWidth / sourceHeight;
  const isExact45 = sourceWidth * 5 === sourceHeight * 4;
  const crop =
    mode === "crop"
      ? calculateCoverCrop(sourceWidth, sourceHeight, input.focalX, input.focalY)
      : { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const removed = {
    bottom: sourceHeight - crop.y - crop.height,
    left: crop.x,
    right: sourceWidth - crop.x - crop.width,
    top: crop.y,
  };
  const croppedPixels = sourceWidth * sourceHeight - crop.width * crop.height;
  const cropLossPercent =
    mode === "crop"
      ? roundTo(croppedPixels / (sourceWidth * sourceHeight) * 100, 2)
      : 0;
  const status = isExact45
    ? "already-4-5"
    : mode === "pad"
      ? "pad-needed"
      : "crop-needed";

  return {
    crop,
    cropLossPercent,
    fileName: buildInstagram45FileName(input.fileName ?? "instagram-4x5", outputMimeType),
    mode,
    outputHeight,
    outputMimeType,
    outputWidth,
    removed,
    sourceAspectRatio: roundTo(sourceAspectRatio, 4),
    sourceHeight,
    sourceWidth,
    status,
    targetAspectRatio: instagram45TargetAspectRatio,
    validationMessages: buildValidationMessages({
      crop,
      cropLossPercent,
      isExact45,
      mode,
      outputHeight,
      outputWidth,
      removed,
      sourceHeight,
      sourceWidth,
    }),
  };
}

export function buildInstagram45CopyText(result: Instagram45CropResult) {
  return [
    "Instagram 4:5 Feed Crop Preview result: ready",
    `Mode: ${result.mode === "crop" ? "Crop to 4:5" : "Pad to 4:5"}`,
    `Source width: ${result.sourceWidth}px`,
    `Source height: ${result.sourceHeight}px`,
    `Source aspect ratio: ${result.sourceAspectRatio}`,
    `Target aspect ratio: 0.8 (4:5)`,
    `Crop x: ${result.crop.x}px`,
    `Crop y: ${result.crop.y}px`,
    `Crop width: ${result.crop.width}px`,
    `Crop height: ${result.crop.height}px`,
    `Removed top: ${result.removed.top}px`,
    `Removed right: ${result.removed.right}px`,
    `Removed bottom: ${result.removed.bottom}px`,
    `Removed left: ${result.removed.left}px`,
    `Crop loss: ${result.cropLossPercent}%`,
    `Output width: ${result.outputWidth}px`,
    `Output height: ${result.outputHeight}px`,
    `Output MIME type: ${result.outputMimeType}`,
    `Download filename: ${result.fileName}`,
    `Validation: ${result.validationMessages.join(" ")}`,
  ].join("\n");
}

export function buildInstagram45FileName(
  originalName: string,
  mimeType: Instagram45OutputMimeType
) {
  const extension = getInstagram45OutputFormat(mimeType).extension;
  const baseName = sanitizeBaseName(originalName);
  return `${baseName}-instagram-4x5${extension}`;
}

export function getInstagram45OutputFormat(mimeType: Instagram45OutputMimeType) {
  return (
    instagram45OutputFormats.find((format) => format.mimeType === mimeType) ??
    instagram45OutputFormats[0]
  );
}

function calculateCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  focalX = 0.5,
  focalY = 0.5
) {
  const sourceAspectRatio = sourceWidth / sourceHeight;
  const normalizedFocalX = clampNumber(focalX, 0, 1);
  const normalizedFocalY = clampNumber(focalY, 0, 1);

  if (sourceAspectRatio > instagram45TargetAspectRatio) {
    const width = Math.floor(sourceHeight * instagram45TargetAspectRatio);
    return {
      height: sourceHeight,
      width,
      x: Math.round((sourceWidth - width) * normalizedFocalX),
      y: 0,
    };
  }

  if (sourceAspectRatio < instagram45TargetAspectRatio) {
    const height = Math.floor(sourceWidth / instagram45TargetAspectRatio);
    return {
      height,
      width: sourceWidth,
      x: 0,
      y: Math.round((sourceHeight - height) * normalizedFocalY),
    };
  }

  return {
    height: sourceHeight,
    width: sourceWidth,
    x: 0,
    y: 0,
  };
}

function buildValidationMessages({
  crop,
  cropLossPercent,
  isExact45,
  mode,
  outputHeight,
  outputWidth,
  removed,
  sourceHeight,
  sourceWidth,
}: {
  crop: Instagram45CropResult["crop"];
  cropLossPercent: number;
  isExact45: boolean;
  mode: Instagram45CropMode;
  outputHeight: number;
  outputWidth: number;
  removed: Instagram45CropResult["removed"];
  sourceHeight: number;
  sourceWidth: number;
}) {
  const messages: string[] = [];

  if (isExact45) {
    messages.push("The source image already matches 4:5.");
  } else if (mode === "crop") {
    messages.push(
      `The 4:5 crop removes ${cropLossPercent}% of the source pixels.`
    );
    if (removed.left || removed.right) {
      messages.push(
        `Side crop removes ${removed.left}px left and ${removed.right}px right.`
      );
    }
    if (removed.top || removed.bottom) {
      messages.push(
        `Vertical crop removes ${removed.top}px top and ${removed.bottom}px bottom.`
      );
    }
  } else {
    messages.push("Padding mode preserves the full source image inside 4:5.");
  }

  if (crop.width < instagram45DefaultOutputWidth || crop.height < instagram45DefaultOutputHeight) {
    messages.push(
      "The selected crop is below 1080 x 1350 source pixels, so export may be upscaled."
    );
  } else {
    messages.push("The selected crop has at least 1080 x 1350 source pixels.");
  }

  if (sourceWidth < 320 || sourceHeight < 320) {
    messages.push("Very small source images may look soft after export.");
  }

  messages.push(`Output is ${outputWidth} x ${outputHeight}px.`);

  return messages;
}

function sanitizeBaseName(originalName: string) {
  return (
    originalName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "instagram-4x5"
  );
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function roundTo(value: number, decimals: number) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
