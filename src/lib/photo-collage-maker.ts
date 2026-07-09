export type PhotoCollageFitMode = "cover" | "contain" | "stretch";

export type PhotoCollageExportMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type PhotoCollageImageInput = {
  fileName: string;
  height: number;
  width: number;
};

export type PhotoCollageLayoutOptions = {
  backgroundColor: string;
  columns: number;
  cornerRadius: number;
  fitMode: PhotoCollageFitMode;
  gap: number;
  height: number;
  padding: number;
  rows: number;
  width: number;
};

export type PhotoCollageCell = {
  column: number;
  crop: {
    height: number;
    width: number;
    x: number;
    y: number;
  };
  destination: {
    height: number;
    width: number;
    x: number;
    y: number;
  };
  fileName: string;
  index: number;
  row: number;
  source: {
    height: number;
    width: number;
  };
};

export type PhotoCollageLayout = {
  cellCount: number;
  cells: PhotoCollageCell[];
  columns: number;
  height: number;
  options: PhotoCollageLayoutOptions;
  requiredImageCount: number;
  rows: number;
  width: number;
};

export type PhotoCollageOutputSummary = {
  blobGenerated: boolean;
  cellCount: number;
  columns: number;
  dimensions: {
    height: number;
    width: number;
  };
  fileName: string;
  fitMode: PhotoCollageFitMode;
  gap: number;
  outputMimeType: string;
  outputSize: number;
  padding: number;
  rows: number;
  toolName?: string;
};

export const photoCollageOutputFormats = [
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

export const photoCollagePresets = [
  {
    id: "square-2x2",
    label: "Square 2 x 2",
    rows: 2,
    columns: 2,
    width: 1080,
    height: 1080,
  },
  {
    id: "side-by-side",
    label: "Side by side",
    rows: 1,
    columns: 2,
    width: 1200,
    height: 600,
  },
  {
    id: "three-across",
    label: "Three across",
    rows: 1,
    columns: 3,
    width: 1500,
    height: 500,
  },
  {
    id: "story-2x3",
    label: "Story 2 x 3",
    rows: 3,
    columns: 2,
    width: 1080,
    height: 1920,
  },
  {
    id: "open-graph-2x2",
    label: "Wide 2 x 2",
    rows: 2,
    columns: 2,
    width: 1200,
    height: 630,
  },
] as const;

export function createPhotoCollageLayout(
  images: PhotoCollageImageInput[],
  options: PhotoCollageLayoutOptions
): PhotoCollageLayout {
  const safeRows = clampWholeNumber(options.rows, 1, 8);
  const safeColumns = clampWholeNumber(options.columns, 1, 8);
  const requiredImageCount = safeRows * safeColumns;
  const safeWidth = clampWholeNumber(options.width, 128, 4096);
  const safeHeight = clampWholeNumber(options.height, 128, 4096);
  const safePadding = clampWholeNumber(options.padding, 0, 400);
  const safeGap = clampWholeNumber(options.gap, 0, 200);
  const safeCornerRadius = clampWholeNumber(options.cornerRadius, 0, 200);
  const innerWidth = Math.max(
    1,
    safeWidth - safePadding * 2 - safeGap * (safeColumns - 1)
  );
  const innerHeight = Math.max(
    1,
    safeHeight - safePadding * 2 - safeGap * (safeRows - 1)
  );
  const cellWidth = innerWidth / safeColumns;
  const cellHeight = innerHeight / safeRows;

  const cells = images.slice(0, requiredImageCount).map((image, index) => {
    const row = Math.floor(index / safeColumns);
    const column = index % safeColumns;
    const destination = {
      x: roundLayoutNumber(safePadding + column * (cellWidth + safeGap)),
      y: roundLayoutNumber(safePadding + row * (cellHeight + safeGap)),
      width: roundLayoutNumber(cellWidth),
      height: roundLayoutNumber(cellHeight),
    };

    return {
      column,
      crop: calculatePhotoCollageCrop(
        image.width,
        image.height,
        destination.width,
        destination.height,
        options.fitMode
      ),
      destination,
      fileName: image.fileName,
      index,
      row,
      source: {
        height: image.height,
        width: image.width,
      },
    };
  });

  return {
    cellCount: cells.length,
    cells,
    columns: safeColumns,
    height: safeHeight,
    options: {
      ...options,
      columns: safeColumns,
      cornerRadius: safeCornerRadius,
      gap: safeGap,
      height: safeHeight,
      padding: safePadding,
      rows: safeRows,
      width: safeWidth,
    },
    requiredImageCount,
    rows: safeRows,
    width: safeWidth,
  };
}

export function calculatePhotoCollageCrop(
  sourceWidth: number,
  sourceHeight: number,
  destinationWidth: number,
  destinationHeight: number,
  fitMode: PhotoCollageFitMode
) {
  if (fitMode === "stretch" || fitMode === "contain") {
    return {
      x: 0,
      y: 0,
      width: roundLayoutNumber(sourceWidth),
      height: roundLayoutNumber(sourceHeight),
    };
  }

  const sourceRatio = sourceWidth / sourceHeight;
  const destinationRatio = destinationWidth / destinationHeight;

  if (sourceRatio > destinationRatio) {
    const width = sourceHeight * destinationRatio;
    return {
      x: roundLayoutNumber((sourceWidth - width) / 2),
      y: 0,
      width: roundLayoutNumber(width),
      height: roundLayoutNumber(sourceHeight),
    };
  }

  const height = sourceWidth / destinationRatio;
  return {
    x: 0,
    y: roundLayoutNumber((sourceHeight - height) / 2),
    width: roundLayoutNumber(sourceWidth),
    height: roundLayoutNumber(height),
  };
}

export function getPhotoCollageOutputFormat(
  mimeType: PhotoCollageExportMimeType
) {
  return (
    photoCollageOutputFormats.find((format) => format.mimeType === mimeType) ??
    photoCollageOutputFormats[0]
  );
}

export function buildPhotoCollageFileName(
  originalName: string,
  mimeType: PhotoCollageExportMimeType
) {
  const extension = getPhotoCollageOutputFormat(mimeType).extension;
  const baseName =
    originalName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "photo-collage";
  return `${baseName}-collage${extension}`;
}

export function buildPhotoCollageCopyText(
  summary: PhotoCollageOutputSummary,
  cells: PhotoCollageCell[]
) {
  return [
    `${summary.toolName ?? "Photo Collage Maker"} result: ready`,
    `File name: ${summary.fileName}`,
    `Output MIME type: ${summary.outputMimeType}`,
    `Output size: ${formatPhotoCollageBytes(summary.outputSize)}`,
    `Canvas width: ${summary.dimensions.width}px`,
    `Canvas height: ${summary.dimensions.height}px`,
    `Rows: ${summary.rows}`,
    `Columns: ${summary.columns}`,
    `Cell count: ${summary.cellCount}`,
    `Fit mode: ${summary.fitMode}`,
    `Padding: ${summary.padding}px`,
    `Gap: ${summary.gap}px`,
    `Blob generated: ${summary.blobGenerated ? "yes" : "no"}`,
    ...cells.map(
      (cell) =>
        `Cell ${cell.index + 1}: ${cell.fileName}, destination ${cell.destination.x},${cell.destination.y},${cell.destination.width}x${cell.destination.height}, crop ${cell.crop.x},${cell.crop.y},${cell.crop.width}x${cell.crop.height}`
    ),
  ].join("\n");
}

export function formatPhotoCollageBytes(bytes: number) {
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

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function roundLayoutNumber(value: number) {
  return Math.round(value * 100) / 100;
}
