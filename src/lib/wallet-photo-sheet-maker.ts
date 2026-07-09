export type WalletPhotoUnit = "in" | "mm";

export type WalletPhotoFitMode = "cover" | "contain" | "stretch";

export type WalletPhotoFillMode = "cycle" | "repeat-first" | "one-each";

export type WalletPhotoSizePreset = {
  height: number;
  id: string;
  label: string;
  notes: string;
  unit: WalletPhotoUnit;
  width: number;
};

export type WalletPhotoPaperPreset = {
  height: number;
  id: string;
  label: string;
  unit: WalletPhotoUnit;
  width: number;
};

export type WalletPhotoSourceInfo = {
  fileName: string;
  height: number;
  width: number;
};

export type WalletPhotoSheetOptions = {
  backgroundColor: string;
  border: boolean;
  cutGuides: boolean;
  dpi: number;
  fillMode: WalletPhotoFillMode;
  fitMode: WalletPhotoFitMode;
  gap: number;
  labels: boolean;
  margin: number;
  paper: WalletPhotoPaperPreset;
  photo: WalletPhotoSizePreset;
};

export type WalletPhotoSheetCell = {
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
  index: number;
  physical: {
    heightIn: number;
    widthIn: number;
    xIn: number;
    yIn: number;
  };
  row: number;
  sourceIndex: number;
  sourceName: string;
  warning?: string;
};

export type WalletPhotoSheetLayout = {
  cells: WalletPhotoSheetCell[];
  columns: number;
  dpi: number;
  gapPx: number;
  layoutHash: string;
  marginPx: number;
  options: WalletPhotoSheetOptions;
  outputHeightPx: number;
  outputWidthPx: number;
  paperHeightIn: number;
  paperWidthIn: number;
  photoHeightIn: number;
  photoWidthIn: number;
  rows: number;
  sourceCount: number;
  unusedBottomIn: number;
  unusedRightIn: number;
  warnings: string[];
};

export type WalletPhotoSheetSummary = {
  blobGenerated: boolean;
  fileName: string;
  layout: WalletPhotoSheetLayout;
  outputMimeType: string;
  outputSize: number;
  sources: WalletPhotoSourceInfo[];
};

export const walletPhotoSheetMakerSlug = "wallet-photo-sheet-maker";

export const walletPhotoSupportedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export const walletPhotoSizePresets: WalletPhotoSizePreset[] = [
  {
    id: "2x3",
    label: "Wallet 2 x 3 in",
    notes: "Common retail wallet size that fits four photos on a 4 x 6 print.",
    unit: "in",
    width: 2,
    height: 3,
  },
  {
    id: "25x35",
    label: "Classic wallet 2.5 x 3.5 in",
    notes: "Larger wallet size often used for school portraits and keepsakes.",
    unit: "in",
    width: 2.5,
    height: 3.5,
  },
  {
    id: "225x325",
    label: "Small wallet 2.25 x 3.25 in",
    notes: "Compact wallet print with room for light margins on larger paper.",
    unit: "in",
    width: 2.25,
    height: 3.25,
  },
  {
    id: "175x25",
    label: "Mini wallet 1.75 x 2.5 in",
    notes: "Mini prints for journals, crafts, tags, and small inserts.",
    unit: "in",
    width: 1.75,
    height: 2.5,
  },
  {
    id: "50x75mm",
    label: "Metric wallet 50 x 75 mm",
    notes: "Metric wallet preset close to a 2 x 3 inch print.",
    unit: "mm",
    width: 50,
    height: 75,
  },
];

export const walletPhotoPaperPresets: WalletPhotoPaperPreset[] = [
  {
    id: "4x6-portrait",
    label: "4 x 6 in photo print",
    unit: "in",
    width: 4,
    height: 6,
  },
  {
    id: "5x7-portrait",
    label: "5 x 7 in photo print",
    unit: "in",
    width: 5,
    height: 7,
  },
  {
    id: "8x10-portrait",
    label: "8 x 10 in print",
    unit: "in",
    width: 8,
    height: 10,
  },
  {
    id: "letter",
    label: "US Letter",
    unit: "in",
    width: 8.5,
    height: 11,
  },
  {
    id: "a4",
    label: "A4",
    unit: "mm",
    width: 210,
    height: 297,
  },
];

export function getWalletPhotoSizePreset(id: string) {
  return walletPhotoSizePresets.find((preset) => preset.id === id);
}

export function getWalletPhotoPaperPreset(id: string) {
  return walletPhotoPaperPresets.find((preset) => preset.id === id);
}

export function createWalletPhotoSheetLayout(
  sources: WalletPhotoSourceInfo[],
  options: WalletPhotoSheetOptions
): WalletPhotoSheetLayout {
  const dpi = clampWholeNumber(options.dpi, 72, 1200);
  const paperWidthIn = toInches(options.paper.width, options.paper.unit);
  const paperHeightIn = toInches(options.paper.height, options.paper.unit);
  const photoWidthIn = toInches(options.photo.width, options.photo.unit);
  const photoHeightIn = toInches(options.photo.height, options.photo.unit);
  const marginIn = toInches(Math.max(0, options.margin), options.paper.unit);
  const gapIn = toInches(Math.max(0, options.gap), options.paper.unit);

  const outputWidthPx = physicalToPixels(paperWidthIn, dpi);
  const outputHeightPx = physicalToPixels(paperHeightIn, dpi);
  const marginPx = physicalToPixels(marginIn, dpi);
  const gapPx = physicalToPixels(gapIn, dpi);
  const photoWidthPx = physicalToPixels(photoWidthIn, dpi);
  const photoHeightPx = physicalToPixels(photoHeightIn, dpi);
  const availableWidth = Math.max(0, paperWidthIn - marginIn * 2);
  const availableHeight = Math.max(0, paperHeightIn - marginIn * 2);
  const columns = Math.max(
    0,
    Math.floor((availableWidth + gapIn + 1e-9) / (photoWidthIn + gapIn))
  );
  const rows = Math.max(
    0,
    Math.floor((availableHeight + gapIn + 1e-9) / (photoHeightIn + gapIn))
  );
  const slotCount = columns * rows;
  const sourceCount = sources.length;
  const warnings = new Set<string>();

  const cells = Array.from({ length: slotCount }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const sourceIndex = getSourceIndex(index, sourceCount, options.fillMode);
    const source = sources[sourceIndex] ?? {
      fileName: "preview image",
      height: photoHeightPx,
      width: photoWidthPx,
    };
    const crop = calculateWalletPhotoCrop(
      source.width,
      source.height,
      photoWidthPx,
      photoHeightPx,
      options.fitMode
    );
    const warning =
      source.width < photoWidthPx || source.height < photoHeightPx
        ? `${source.fileName} is below ${photoWidthPx} x ${photoHeightPx}px for this slot at ${dpi} DPI.`
        : undefined;

    if (warning) warnings.add(warning);

    const xIn = marginIn + column * (photoWidthIn + gapIn);
    const yIn = marginIn + row * (photoHeightIn + gapIn);

    return {
      column,
      crop,
      destination: {
        x: physicalToPixels(xIn, dpi),
        y: physicalToPixels(yIn, dpi),
        width: photoWidthPx,
        height: photoHeightPx,
      },
      index,
      physical: {
        xIn: roundLayoutNumber(xIn),
        yIn: roundLayoutNumber(yIn),
        widthIn: roundLayoutNumber(photoWidthIn),
        heightIn: roundLayoutNumber(photoHeightIn),
      },
      row,
      sourceIndex,
      sourceName: source.fileName,
      warning,
    };
  });

  const usedWidthIn =
    columns > 0 ? columns * photoWidthIn + (columns - 1) * gapIn : 0;
  const usedHeightIn = rows > 0 ? rows * photoHeightIn + (rows - 1) * gapIn : 0;

  const layoutWithoutHash = {
    cells,
    columns,
    dpi,
    gapPx,
    marginPx,
    options: {
      ...options,
      dpi,
      gap: roundLayoutNumber(options.gap),
      margin: roundLayoutNumber(options.margin),
    },
    outputHeightPx,
    outputWidthPx,
    paperHeightIn: roundLayoutNumber(paperHeightIn),
    paperWidthIn: roundLayoutNumber(paperWidthIn),
    photoHeightIn: roundLayoutNumber(photoHeightIn),
    photoWidthIn: roundLayoutNumber(photoWidthIn),
    rows,
    sourceCount,
    unusedBottomIn: roundLayoutNumber(
      Math.max(0, paperHeightIn - marginIn - usedHeightIn)
    ),
    unusedRightIn: roundLayoutNumber(
      Math.max(0, paperWidthIn - marginIn - usedWidthIn)
    ),
    warnings: Array.from(warnings),
  };

  return {
    ...layoutWithoutHash,
    layoutHash: createStableHash(layoutWithoutHash),
  };
}

export function calculateWalletPhotoCrop(
  sourceWidth: number,
  sourceHeight: number,
  destinationWidth: number,
  destinationHeight: number,
  fitMode: WalletPhotoFitMode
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

export function buildWalletPhotoSheetFileName(
  firstSourceName: string,
  paperId: string,
  photoId: string,
  dpi: number
) {
  const baseName =
    firstSourceName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "wallet-photo";
  return `${baseName}-${paperId}-${photoId}-${clampWholeNumber(
    dpi,
    72,
    1200
  )}dpi-wallet-sheet.png`;
}

export function buildWalletPhotoManifest(summary: WalletPhotoSheetSummary) {
  return {
    tool: "Wallet Photo Sheet Maker",
    fileName: summary.fileName,
    outputMimeType: summary.outputMimeType,
    outputSize: summary.outputSize,
    blobGenerated: summary.blobGenerated,
    sources: summary.sources,
    layout: {
      hash: summary.layout.layoutHash,
      outputWidthPx: summary.layout.outputWidthPx,
      outputHeightPx: summary.layout.outputHeightPx,
      paperWidthIn: summary.layout.paperWidthIn,
      paperHeightIn: summary.layout.paperHeightIn,
      photoWidthIn: summary.layout.photoWidthIn,
      photoHeightIn: summary.layout.photoHeightIn,
      dpi: summary.layout.dpi,
      rows: summary.layout.rows,
      columns: summary.layout.columns,
      slotCount: summary.layout.cells.length,
      marginPx: summary.layout.marginPx,
      gapPx: summary.layout.gapPx,
      fitMode: summary.layout.options.fitMode,
      fillMode: summary.layout.options.fillMode,
      cutGuides: summary.layout.options.cutGuides,
      border: summary.layout.options.border,
      labels: summary.layout.options.labels,
      warnings: summary.layout.warnings,
      cells: summary.layout.cells.map((cell) => ({
        index: cell.index,
        row: cell.row,
        column: cell.column,
        sourceIndex: cell.sourceIndex,
        sourceName: cell.sourceName,
        destination: cell.destination,
        crop: cell.crop,
        physical: cell.physical,
      })),
    },
  };
}

export function buildWalletPhotoSheetCopyText(
  summary: WalletPhotoSheetSummary
) {
  const layout = summary.layout;
  return [
    "Wallet Photo Sheet Maker result: ready",
    `File name: ${summary.fileName}`,
    `Source images: ${summary.sources.length}`,
    `Output MIME type: ${summary.outputMimeType}`,
    `Output size: ${formatWalletPhotoBytes(summary.outputSize)}`,
    `Output dimensions: ${layout.outputWidthPx} x ${layout.outputHeightPx}px`,
    `Paper size: ${formatPhysicalSize(
      layout.paperWidthIn,
      layout.paperHeightIn
    )}`,
    `Wallet photo size: ${formatPhysicalSize(
      layout.photoWidthIn,
      layout.photoHeightIn
    )}`,
    `DPI: ${layout.dpi}`,
    `Rows: ${layout.rows}`,
    `Columns: ${layout.columns}`,
    `Slots: ${layout.cells.length}`,
    `Margin: ${layout.marginPx}px`,
    `Gutter: ${layout.gapPx}px`,
    `Fit mode: ${layout.options.fitMode}`,
    `Fill mode: ${layout.options.fillMode}`,
    `Cut guides: ${layout.options.cutGuides ? "yes" : "no"}`,
    `Border: ${layout.options.border ? "yes" : "no"}`,
    `Labels: ${layout.options.labels ? "yes" : "no"}`,
    `Layout hash: ${layout.layoutHash}`,
    `Blob generated: ${summary.blobGenerated ? "yes" : "no"}`,
    ...layout.warnings.map((warning) => `Warning: ${warning}`),
    ...layout.cells.map(
      (cell) =>
        `Slot ${cell.index + 1}: source ${cell.sourceIndex + 1} (${
          cell.sourceName
        }), row ${cell.row + 1}, column ${cell.column + 1}, destination ${
          cell.destination.x
        },${cell.destination.y},${cell.destination.width}x${
          cell.destination.height
        }px, crop ${cell.crop.x},${cell.crop.y},${cell.crop.width}x${
          cell.crop.height
        }px`
    ),
  ].join("\n");
}

export function formatPhysicalSize(widthIn: number, heightIn: number) {
  return `${trimNumber(widthIn)} x ${trimNumber(heightIn)} in (${trimNumber(
    widthIn * 25.4
  )} x ${trimNumber(heightIn * 25.4)} mm)`;
}

export function formatWalletPhotoBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${
    value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)
  } ${units[exponent]}`;
}

export function toInches(value: number, unit: WalletPhotoUnit) {
  return unit === "in" ? value : value / 25.4;
}

function getSourceIndex(
  index: number,
  sourceCount: number,
  fillMode: WalletPhotoFillMode
) {
  if (sourceCount <= 0) return 0;
  if (fillMode === "repeat-first") return 0;
  if (fillMode === "one-each") return Math.min(index, sourceCount - 1);
  return index % sourceCount;
}

function physicalToPixels(inches: number, dpi: number) {
  return Math.max(0, Math.round(inches * dpi));
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function roundLayoutNumber(value: number) {
  return Math.round(value * 10000) / 10000;
}

function trimNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function createStableHash(value: unknown) {
  const text = JSON.stringify(value);
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, "0");
}
