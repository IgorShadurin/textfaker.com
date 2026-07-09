export type InstagramGridFitMode = "cover" | "contain";

export type InstagramGridOrderMode = "grid" | "carousel";

export type InstagramGridExportMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type InstagramGridLayoutOptions = {
  columns: number;
  fitMode: InstagramGridFitMode;
  orderMode: InstagramGridOrderMode;
  rows: number;
  sourceHeight: number;
  sourceWidth: number;
  tileAspectHeight: number;
  tileAspectWidth: number;
};

export type InstagramGridTile = {
  column: number;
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
  postOrder: number;
  row: number;
};

export type InstagramGridLayout = {
  columns: number;
  fitMode: InstagramGridFitMode;
  orderMode: InstagramGridOrderMode;
  outputHeight: number;
  outputWidth: number;
  rows: number;
  sourceHeight: number;
  sourceWidth: number;
  tileAspectHeight: number;
  tileAspectWidth: number;
  tileCount: number;
  tileHeight: number;
  tileWidth: number;
  tiles: InstagramGridTile[];
};

export type InstagramGridCopySummary = {
  fileName: string;
  fitMode: InstagramGridFitMode;
  orderMode: InstagramGridOrderMode;
  outputMimeType: string;
  rows: number;
  columns: number;
  sourceHeight: number;
  sourceWidth: number;
  tileCount: number;
  tileHeight: number;
  tileWidth: number;
  zipSize?: number;
};

export const instagramGridPresets = [
  {
    id: "profile-3x1",
    label: "Profile row 3 x 1",
    rows: 1,
    columns: 3,
    tileAspectWidth: 1,
    tileAspectHeight: 1,
    orderMode: "grid",
  },
  {
    id: "profile-3x2",
    label: "Profile grid 3 x 2",
    rows: 2,
    columns: 3,
    tileAspectWidth: 1,
    tileAspectHeight: 1,
    orderMode: "grid",
  },
  {
    id: "profile-3x3",
    label: "Profile grid 3 x 3",
    rows: 3,
    columns: 3,
    tileAspectWidth: 1,
    tileAspectHeight: 1,
    orderMode: "grid",
  },
  {
    id: "portrait-3x3",
    label: "Portrait tiles 3 x 3",
    rows: 3,
    columns: 3,
    tileAspectWidth: 4,
    tileAspectHeight: 5,
    orderMode: "grid",
  },
  {
    id: "carousel-1x3",
    label: "Carousel 1 x 3",
    rows: 1,
    columns: 3,
    tileAspectWidth: 1,
    tileAspectHeight: 1,
    orderMode: "carousel",
  },
  {
    id: "carousel-1x5",
    label: "Carousel 1 x 5",
    rows: 1,
    columns: 5,
    tileAspectWidth: 4,
    tileAspectHeight: 5,
    orderMode: "carousel",
  },
] as const;

export const instagramGridOutputFormats = [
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

export function createInstagramGridLayout(
  options: InstagramGridLayoutOptions,
  baseFileName = "instagram-grid"
): InstagramGridLayout {
  const sourceWidth = clampWholeNumber(options.sourceWidth, 1, 12000);
  const sourceHeight = clampWholeNumber(options.sourceHeight, 1, 12000);
  const rows = clampWholeNumber(options.rows, 1, 10);
  const columns = clampWholeNumber(options.columns, 1, 10);
  const tileAspectWidth = clampWholeNumber(options.tileAspectWidth, 1, 9);
  const tileAspectHeight = clampWholeNumber(options.tileAspectHeight, 1, 16);
  const targetRatio = (columns * tileAspectWidth) / (rows * tileAspectHeight);
  const sourceRatio = sourceWidth / sourceHeight;
  const fitMode = options.fitMode;
  const crop =
    fitMode === "cover"
      ? calculateCoverCrop(sourceWidth, sourceHeight, targetRatio)
      : { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const outputWidth = Math.max(1, Math.floor(crop.width));
  const tileWidth = Math.max(1, Math.floor(outputWidth / columns));
  const tileHeight = Math.max(
    1,
    Math.floor(tileWidth * (tileAspectHeight / tileAspectWidth))
  );
  const outputHeight = tileHeight * rows;
  const normalizedCropHeight =
    fitMode === "cover"
      ? Math.min(crop.height, Math.round((outputHeight / outputWidth) * crop.width))
      : crop.height;
  const cropYOffset = crop.y + Math.max(0, Math.floor((crop.height - normalizedCropHeight) / 2));
  const tileCount = rows * columns;

  const tiles = Array.from({ length: tileCount }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const cropX = crop.x + Math.round((column * crop.width) / columns);
    const cropY = cropYOffset + Math.round((row * normalizedCropHeight) / rows);
    const nextCropX =
      column === columns - 1
        ? crop.x + crop.width
        : crop.x + Math.round(((column + 1) * crop.width) / columns);
    const nextCropY =
      row === rows - 1
        ? cropYOffset + normalizedCropHeight
        : cropYOffset + Math.round(((row + 1) * normalizedCropHeight) / rows);
    const postOrder =
      options.orderMode === "carousel"
        ? index + 1
        : tileCount - (row * columns + column);

    return {
      column,
      crop: {
        x: cropX,
        y: cropY,
        width: Math.max(1, nextCropX - cropX),
        height: Math.max(1, nextCropY - cropY),
      },
      fileName: buildInstagramGridTileFileName(
        baseFileName,
        row,
        column,
        postOrder,
        "image/png"
      ),
      index,
      outputHeight: tileHeight,
      outputWidth: tileWidth,
      postOrder,
      row,
    };
  });

  if (fitMode === "contain" && sourceRatio !== targetRatio) {
    return {
      columns,
      fitMode,
      orderMode: options.orderMode,
      outputHeight: sourceHeight,
      outputWidth: sourceWidth,
      rows,
      sourceHeight,
      sourceWidth,
      tileAspectHeight,
      tileAspectWidth,
      tileCount,
      tileHeight: Math.max(1, Math.floor(sourceHeight / rows)),
      tileWidth: Math.max(1, Math.floor(sourceWidth / columns)),
      tiles: tiles.map((tile) => ({
        ...tile,
        outputHeight: Math.max(1, Math.floor(sourceHeight / rows)),
        outputWidth: Math.max(1, Math.floor(sourceWidth / columns)),
      })),
    };
  }

  return {
    columns,
    fitMode,
    orderMode: options.orderMode,
    outputHeight,
    outputWidth,
    rows,
    sourceHeight,
    sourceWidth,
    tileAspectHeight,
    tileAspectWidth,
    tileCount,
    tileHeight,
    tileWidth,
    tiles,
  };
}

export function buildInstagramGridTileFileName(
  originalName: string,
  row: number,
  column: number,
  postOrder: number,
  mimeType: InstagramGridExportMimeType
) {
  const extension = getInstagramGridOutputFormat(mimeType).extension;
  const baseName = sanitizeBaseName(originalName);
  return `${baseName}-r${row + 1}-c${column + 1}-post-${String(postOrder).padStart(
    2,
    "0"
  )}${extension}`;
}

export function buildInstagramGridZipFileName(originalName: string) {
  return `${sanitizeBaseName(originalName)}-instagram-grid.zip`;
}

export function getInstagramGridOutputFormat(
  mimeType: InstagramGridExportMimeType
) {
  return (
    instagramGridOutputFormats.find((format) => format.mimeType === mimeType) ??
    instagramGridOutputFormats[0]
  );
}

export function buildInstagramGridCopyText(
  summary: InstagramGridCopySummary,
  tiles: InstagramGridTile[]
) {
  return [
    "Instagram Grid Splitter result: ready",
    `Source file: ${summary.fileName}`,
    `Source width: ${summary.sourceWidth}px`,
    `Source height: ${summary.sourceHeight}px`,
    `Rows: ${summary.rows}`,
    `Columns: ${summary.columns}`,
    `Tile count: ${summary.tileCount}`,
    `Tile width: ${summary.tileWidth}px`,
    `Tile height: ${summary.tileHeight}px`,
    `Fit mode: ${summary.fitMode}`,
    `Posting order: ${
      summary.orderMode === "carousel"
        ? "left to right"
        : "bottom-right to top-left"
    }`,
    `Output MIME type: ${summary.outputMimeType}`,
    summary.zipSize === undefined
      ? null
      : `ZIP size: ${formatInstagramGridBytes(summary.zipSize)}`,
    ...tiles
      .slice()
      .sort((a, b) => a.postOrder - b.postOrder)
      .map(
        (tile) =>
          `Post ${tile.postOrder}: ${tile.fileName}, row ${tile.row + 1}, column ${
            tile.column + 1
          }, crop ${tile.crop.x},${tile.crop.y},${tile.crop.width}x${
            tile.crop.height
          }, output ${tile.outputWidth}x${tile.outputHeight}`
      ),
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatInstagramGridBytes(bytes: number) {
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
      .toLowerCase() || "instagram-grid"
  );
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
