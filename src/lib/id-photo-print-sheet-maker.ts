export type IdPhotoUnit = "in" | "mm";

export type IdPhotoFitMode = "cover" | "contain" | "stretch";

export type IdPhotoExportFormat = "image/png" | "application/pdf";

export type IdPhotoSizePreset = {
  height: number;
  id: string;
  label: string;
  notes: string;
  unit: IdPhotoUnit;
  width: number;
};

export type IdPhotoPaperPreset = {
  height: number;
  id: string;
  label: string;
  unit: IdPhotoUnit;
  width: number;
};

export type IdPhotoSheetOptions = {
  backgroundColor: string;
  cutGuides: boolean;
  dpi: number;
  fitMode: IdPhotoFitMode;
  gap: number;
  labels: boolean;
  margin: number;
  paper: IdPhotoPaperPreset;
  photo: IdPhotoSizePreset;
  scaleRuler: boolean;
};

export type IdPhotoSheetCell = {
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
};

export type IdPhotoSheetLayout = {
  cells: IdPhotoSheetCell[];
  columns: number;
  copyCount: number;
  dpi: number;
  gapPx: number;
  marginPx: number;
  options: IdPhotoSheetOptions;
  outputHeightPx: number;
  outputWidthPx: number;
  paperHeightIn: number;
  paperWidthIn: number;
  photoHeightIn: number;
  photoWidthIn: number;
  rows: number;
  unusedBottomIn: number;
  unusedRightIn: number;
};

export type IdPhotoSheetSummary = {
  blobGenerated: boolean;
  fileName: string;
  layout: IdPhotoSheetLayout;
  outputMimeType: string;
  outputSize: number;
  sourceFileName: string;
  sourceHeight: number;
  sourceWidth: number;
};

export const idPhotoPrintSheetMakerSlug = "id-photo-print-sheet-maker";

export const idPhotoSupportedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export const idPhotoSizePresets: IdPhotoSizePreset[] = [
  {
    id: "us-2x2",
    label: "US passport 2 x 2 in",
    notes:
      "Creates exact 2 x 2 inch print slots. Acceptance depends on the prepared source photo.",
    unit: "in",
    width: 2,
    height: 2,
  },
  {
    id: "uk-35x45",
    label: "UK 35 x 45 mm",
    notes: "Creates 35 x 45 mm print slots for an already prepared portrait.",
    unit: "mm",
    width: 35,
    height: 45,
  },
  {
    id: "schengen-35x45",
    label: "Schengen visa 35 x 45 mm",
    notes: "Creates common 35 x 45 mm visa photo slots.",
    unit: "mm",
    width: 35,
    height: 45,
  },
  {
    id: "canada-50x70",
    label: "Canada 50 x 70 mm",
    notes: "Creates 50 x 70 mm print slots for Canadian-style prepared photos.",
    unit: "mm",
    width: 50,
    height: 70,
  },
  {
    id: "india-35x45",
    label: "India 35 x 45 mm",
    notes: "Creates 35 x 45 mm print slots used by many ID and visa workflows.",
    unit: "mm",
    width: 35,
    height: 45,
  },
];

export const idPhotoPaperPresets: IdPhotoPaperPreset[] = [
  {
    id: "4x6-landscape",
    label: "4 x 6 in photo print",
    unit: "in",
    width: 6,
    height: 4,
  },
  {
    id: "5x7-landscape",
    label: "5 x 7 in photo print",
    unit: "in",
    width: 7,
    height: 5,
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

export const idPhotoExportFormats = [
  { extension: ".png", label: "PNG", mimeType: "image/png" },
  { extension: ".pdf", label: "PDF", mimeType: "application/pdf" },
] as const;

export function getIdPhotoSizePreset(id: string) {
  return idPhotoSizePresets.find((preset) => preset.id === id);
}

export function getIdPhotoPaperPreset(id: string) {
  return idPhotoPaperPresets.find((preset) => preset.id === id);
}

export function createIdPhotoSheetLayout(
  source: { height: number; width: number },
  options: IdPhotoSheetOptions
): IdPhotoSheetLayout {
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
  const copyCount = columns * rows;
  const crop = calculateIdPhotoCrop(
    source.width,
    source.height,
    photoWidthPx,
    photoHeightPx,
    options.fitMode
  );
  const cells = Array.from({ length: copyCount }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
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
    };
  });

  const usedWidthIn =
    columns > 0 ? columns * photoWidthIn + (columns - 1) * gapIn : 0;
  const usedHeightIn = rows > 0 ? rows * photoHeightIn + (rows - 1) * gapIn : 0;

  return {
    cells,
    columns,
    copyCount,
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
    unusedBottomIn: roundLayoutNumber(
      Math.max(0, paperHeightIn - marginIn - usedHeightIn)
    ),
    unusedRightIn: roundLayoutNumber(
      Math.max(0, paperWidthIn - marginIn - usedWidthIn)
    ),
  };
}

export function calculateIdPhotoCrop(
  sourceWidth: number,
  sourceHeight: number,
  destinationWidth: number,
  destinationHeight: number,
  fitMode: IdPhotoFitMode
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

export function buildIdPhotoSheetFileName(
  originalName: string,
  paperId: string,
  dpi: number,
  mimeType: IdPhotoExportFormat
) {
  const extension =
    idPhotoExportFormats.find((format) => format.mimeType === mimeType)
      ?.extension ?? ".png";
  const baseName =
    originalName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "id-photo";
  return `${baseName}-${paperId}-${clampWholeNumber(
    dpi,
    72,
    1200
  )}dpi-sheet${extension}`;
}

export function buildIdPhotoSheetCopyText(summary: IdPhotoSheetSummary) {
  const layout = summary.layout;
  return [
    "ID Photo Print Sheet Maker result: ready",
    `File name: ${summary.fileName}`,
    `Source file: ${summary.sourceFileName}`,
    `Source dimensions: ${summary.sourceWidth} x ${summary.sourceHeight}px`,
    `Output MIME type: ${summary.outputMimeType}`,
    `Output size: ${formatIdPhotoBytes(summary.outputSize)}`,
    `Output dimensions: ${layout.outputWidthPx} x ${layout.outputHeightPx}px`,
    `Paper size: ${formatPhysicalSize(
      layout.paperWidthIn,
      layout.paperHeightIn
    )}`,
    `Photo size: ${formatPhysicalSize(
      layout.photoWidthIn,
      layout.photoHeightIn
    )}`,
    `DPI: ${layout.dpi}`,
    `Rows: ${layout.rows}`,
    `Columns: ${layout.columns}`,
    `Copies: ${layout.copyCount}`,
    `Margin: ${layout.marginPx}px`,
    `Gap: ${layout.gapPx}px`,
    `Cut guides: ${layout.options.cutGuides ? "yes" : "no"}`,
    `Labels: ${layout.options.labels ? "yes" : "no"}`,
    `Scale ruler: ${layout.options.scaleRuler ? "yes" : "no"}`,
    `Blob generated: ${summary.blobGenerated ? "yes" : "no"}`,
    ...layout.cells.map(
      (cell) =>
        `Cell ${cell.index + 1}: row ${cell.row + 1}, column ${
          cell.column + 1
        }, destination ${cell.destination.x},${cell.destination.y},${
          cell.destination.width
        }x${cell.destination.height}px, crop ${cell.crop.x},${cell.crop.y},${
          cell.crop.width
        }x${cell.crop.height}px`
    ),
  ].join("\n");
}

export function formatPhysicalSize(widthIn: number, heightIn: number) {
  return `${trimNumber(widthIn)} x ${trimNumber(heightIn)} in (${trimNumber(
    widthIn * 25.4
  )} x ${trimNumber(heightIn * 25.4)} mm)`;
}

export function formatIdPhotoBytes(bytes: number) {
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

export function toInches(value: number, unit: IdPhotoUnit) {
  return unit === "in" ? value : value / 25.4;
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
