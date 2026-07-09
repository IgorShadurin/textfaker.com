export type PhotoContactSheetFitMode = "cover" | "contain" | "stretch";

export type PhotoContactSheetCaptionMode =
  | "filename"
  | "index"
  | "filename-dimensions"
  | "none";

export type PhotoContactSheetSortMode =
  | "upload"
  | "filename-asc"
  | "filename-desc";

export type PhotoContactSheetPagePreset = {
  height: number;
  id: string;
  label: string;
  width: number;
};

export type PhotoContactSheetImageInput = {
  fileName: string;
  height: number;
  originalIndex?: number;
  size?: number;
  width: number;
};

export type PhotoContactSheetOptions = {
  backgroundColor: string;
  border: boolean;
  captionMode: PhotoContactSheetCaptionMode;
  columns: number;
  fitMode: PhotoContactSheetFitMode;
  fontSize: number;
  gutter: number;
  margin: number;
  pageHeight: number;
  pageWidth: number;
  rows: number;
  sortMode: PhotoContactSheetSortMode;
};

export type PhotoContactSheetCell = {
  caption: string;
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
  page: number;
  row: number;
  source: {
    height: number;
    width: number;
  };
};

export type PhotoContactSheetLayout = {
  captionHeight: number;
  cells: PhotoContactSheetCell[];
  columns: number;
  gutter: number;
  imageCount: number;
  imagesPerPage: number;
  margin: number;
  options: PhotoContactSheetOptions;
  pageCount: number;
  pageHeight: number;
  pageWidth: number;
  rows: number;
};

export type PhotoContactSheetSummary = {
  blobGenerated: boolean;
  columns: number;
  fileName: string;
  imageCount: number;
  outputMimeType: string;
  outputSize: number;
  pageCount: number;
  pageHeight: number;
  pageWidth: number;
  rows: number;
};

export const photoContactSheetSupportedImageTypes =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp";

export const photoContactSheetPagePresets: PhotoContactSheetPagePreset[] = [
  { id: "letter", label: "US Letter 2550 x 3300", width: 2550, height: 3300 },
  {
    id: "letter-landscape",
    label: "US Letter landscape",
    width: 3300,
    height: 2550,
  },
  { id: "a4", label: "A4 2480 x 3508", width: 2480, height: 3508 },
  { id: "a4-landscape", label: "A4 landscape", width: 3508, height: 2480 },
  {
    id: "square",
    label: "Square proof 1800 x 1800",
    width: 1800,
    height: 1800,
  },
];

export function createPhotoContactSheetLayout(
  images: PhotoContactSheetImageInput[],
  options: PhotoContactSheetOptions
): PhotoContactSheetLayout {
  const rows = clampWholeNumber(options.rows, 1, 12);
  const columns = clampWholeNumber(options.columns, 1, 12);
  const pageWidth = clampWholeNumber(options.pageWidth, 512, 5000);
  const pageHeight = clampWholeNumber(options.pageHeight, 512, 5000);
  const margin = clampWholeNumber(options.margin, 0, 600);
  const gutter = clampWholeNumber(options.gutter, 0, 240);
  const fontSize = clampWholeNumber(options.fontSize, 8, 48);
  const captionHeight = options.captionMode === "none" ? 0 : fontSize * 2 + 12;
  const innerWidth = Math.max(
    1,
    pageWidth - margin * 2 - gutter * (columns - 1)
  );
  const innerHeight = Math.max(
    1,
    pageHeight - margin * 2 - gutter * (rows - 1)
  );
  const cellWidth = innerWidth / columns;
  const cellHeight = innerHeight / rows;
  const imageBoxHeight = Math.max(1, cellHeight - captionHeight);
  const imagesPerPage = rows * columns;
  const sortedImages = sortContactSheetImages(images, options.sortMode);

  const cells = sortedImages.map((image, index) => {
    const page = Math.floor(index / imagesPerPage);
    const indexOnPage = index % imagesPerPage;
    const row = Math.floor(indexOnPage / columns);
    const column = indexOnPage % columns;
    const destination = {
      x: roundLayoutNumber(margin + column * (cellWidth + gutter)),
      y: roundLayoutNumber(
        page * pageHeight + margin + row * (cellHeight + gutter)
      ),
      width: roundLayoutNumber(cellWidth),
      height: roundLayoutNumber(imageBoxHeight),
    };

    return {
      caption: buildPhotoContactSheetCaption(image, index, options.captionMode),
      column,
      crop: calculatePhotoContactSheetCrop(
        image.width,
        image.height,
        destination.width,
        destination.height,
        options.fitMode
      ),
      destination,
      fileName: image.fileName,
      index,
      page,
      row,
      source: {
        height: image.height,
        width: image.width,
      },
    };
  });

  return {
    captionHeight,
    cells,
    columns,
    gutter,
    imageCount: sortedImages.length,
    imagesPerPage,
    margin,
    options: {
      ...options,
      columns,
      fontSize,
      gutter,
      margin,
      pageHeight,
      pageWidth,
      rows,
    },
    pageCount: Math.max(1, Math.ceil(sortedImages.length / imagesPerPage)),
    pageHeight,
    pageWidth,
    rows,
  };
}

export function calculatePhotoContactSheetCrop(
  sourceWidth: number,
  sourceHeight: number,
  destinationWidth: number,
  destinationHeight: number,
  fitMode: PhotoContactSheetFitMode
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

export function buildPhotoContactSheetCaption(
  image: PhotoContactSheetImageInput,
  index: number,
  captionMode: PhotoContactSheetCaptionMode
) {
  if (captionMode === "none") return "";
  if (captionMode === "index") return String(index + 1).padStart(2, "0");
  if (captionMode === "filename-dimensions") {
    return `${image.fileName} - ${image.width} x ${image.height}px`;
  }
  return image.fileName;
}

export function buildPhotoContactSheetFileName(firstImageName: string) {
  const baseName =
    firstImageName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "photo-contact-sheet";
  return `${baseName}-contact-sheet.png`;
}

export function buildPhotoContactSheetCopyText(
  summary: PhotoContactSheetSummary,
  layout: PhotoContactSheetLayout
) {
  return [
    "Photo Contact Sheet Maker result: ready",
    `File name: ${summary.fileName}`,
    `Output MIME type: ${summary.outputMimeType}`,
    `Output size: ${formatPhotoContactSheetBytes(summary.outputSize)}`,
    `Page width: ${summary.pageWidth}px`,
    `Page height: ${summary.pageHeight}px`,
    `Page count: ${summary.pageCount}`,
    `Image count: ${summary.imageCount}`,
    `Rows: ${summary.rows}`,
    `Columns: ${summary.columns}`,
    `Images per page: ${layout.imagesPerPage}`,
    `Margin: ${layout.margin}px`,
    `Gutter: ${layout.gutter}px`,
    `Caption mode: ${layout.options.captionMode}`,
    `Fit mode: ${layout.options.fitMode}`,
    `Blob generated: ${summary.blobGenerated ? "yes" : "no"}`,
    ...layout.cells.map(
      (cell) =>
        `Cell ${cell.index + 1}: page ${cell.page + 1}, row ${
          cell.row + 1
        }, column ${cell.column + 1}, ${cell.fileName}, caption "${
          cell.caption
        }", destination ${cell.destination.x},${cell.destination.y},${
          cell.destination.width
        }x${cell.destination.height}, crop ${cell.crop.x},${cell.crop.y},${
          cell.crop.width
        }x${cell.crop.height}`
    ),
  ].join("\n");
}

export function formatPhotoContactSheetBytes(bytes: number) {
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

function sortContactSheetImages(
  images: PhotoContactSheetImageInput[],
  sortMode: PhotoContactSheetSortMode
) {
  const indexed = images.map((image, index) => ({
    ...image,
    originalIndex: image.originalIndex ?? index,
  }));

  if (sortMode === "filename-asc") {
    return indexed.sort((a, b) => a.fileName.localeCompare(b.fileName));
  }
  if (sortMode === "filename-desc") {
    return indexed.sort((a, b) => b.fileName.localeCompare(a.fileName));
  }
  return indexed.sort(
    (a, b) => (a.originalIndex ?? 0) - (b.originalIndex ?? 0)
  );
}

function clampWholeNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function roundLayoutNumber(value: number) {
  return Math.round(value * 100) / 100;
}
