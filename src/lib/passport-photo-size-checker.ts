export type PassportPhotoUnit = "in" | "mm";

export type PassportPhotoPreset = {
  allowedMimeTypes?: string[];
  aspectTolerance: number;
  fileSize?: {
    maxBytes?: number;
    minBytes?: number;
  };
  headHeight?: {
    max: number;
    min: number;
    unit: PassportPhotoUnit | "percent";
  };
  id: string;
  label: string;
  notes: string;
  pixelHeight?: {
    max?: number;
    min?: number;
    target?: number;
  };
  pixelWidth?: {
    max?: number;
    min?: number;
    target?: number;
  };
  printHeight?: number;
  printWidth?: number;
  printUnit?: PassportPhotoUnit;
};

export type PassportPhotoDensity = {
  source: "jfif" | "png" | "none";
  xDpi: number | null;
  yDpi: number | null;
};

export type PassportPhotoInput = {
  density?: PassportPhotoDensity;
  fileName: string;
  fileSize: number;
  fileType: string;
  height: number;
  headMarker?: PassportPhotoHeadMarker;
  width: number;
};

export type PassportPhotoHeadMarker = {
  chinY: number;
  crownY: number;
};

export type PassportPhotoCheckStatus = "pass" | "warn" | "fail";

export type PassportPhotoCheck = {
  label: string;
  measured: string;
  required: string;
  status: PassportPhotoCheckStatus;
};

export type PassportPhotoAnalysis = {
  aspectRatio: string;
  checks: PassportPhotoCheck[];
  density: PassportPhotoDensity;
  fileName: string;
  fileSizeLabel: string;
  formatLabel: string;
  height: number;
  headHeightLabel: string;
  overallStatus: PassportPhotoCheckStatus;
  preset: PassportPhotoPreset;
  printSizeLabel: string;
  summary: string;
  width: number;
};

export type PassportPhotoRepairRecommendation = {
  description: string;
  href: string;
  label: string;
  slug: string;
};

export const passportPhotoToolSlug = "passport-photo-size-checker";

export const passportPhotoSupportedFileTypes = [
  {
    extension: ".jpg",
    label: "JPG/JPEG",
    mimeTypes: ["image/jpeg"],
    notes: "Best supported for official digital upload checks.",
  },
  {
    extension: ".png",
    label: "PNG",
    mimeTypes: ["image/png"],
    notes: "Useful for local diagnostics; some portals require JPEG.",
  },
  {
    extension: ".webp",
    label: "WebP",
    mimeTypes: ["image/webp"],
    notes: "Decoded locally, but many passport portals do not accept WebP.",
  },
];

export const passportPhotoPresets: PassportPhotoPreset[] = [
  {
    id: "us-digital",
    label: "US digital passport or visa photo",
    notes:
      "Checks the measurable U.S. digital image rules: square JPEG, 600-1200 px, and 54 KB to 10 MB file size.",
    allowedMimeTypes: ["image/jpeg"],
    aspectTolerance: 0.002,
    fileSize: { minBytes: 54 * 1024, maxBytes: 10 * 1024 * 1024 },
    headHeight: { min: 50, max: 69, unit: "percent" },
    pixelHeight: { min: 600, max: 1200 },
    pixelWidth: { min: 600, max: 1200 },
    printHeight: 2,
    printWidth: 2,
    printUnit: "in",
  },
  {
    id: "us-print",
    label: "US printed passport photo",
    notes:
      "Checks a 2 x 2 inch printed photo and chin-to-crown height when density or manual markers are available.",
    allowedMimeTypes: ["image/jpeg", "image/png"],
    aspectTolerance: 0.002,
    headHeight: { min: 1, max: 1.375, unit: "in" },
    printHeight: 2,
    printWidth: 2,
    printUnit: "in",
  },
  {
    id: "uk-print",
    label: "UK printed passport photo",
    notes:
      "Checks the official printed size of 35 x 45 mm and 29-34 mm crown-to-chin height when measured.",
    allowedMimeTypes: ["image/jpeg", "image/png"],
    aspectTolerance: 0.01,
    headHeight: { min: 29, max: 34, unit: "mm" },
    printHeight: 45,
    printWidth: 35,
    printUnit: "mm",
  },
  {
    id: "uk-digital",
    label: "UK digital passport photo",
    notes:
      "Checks common measurable UK digital-photo limits: at least 600 x 750 px and 50 KB to 10 MB.",
    allowedMimeTypes: ["image/jpeg", "image/png"],
    aspectTolerance: 0.03,
    fileSize: { minBytes: 50 * 1024, maxBytes: 10 * 1024 * 1024 },
    headHeight: { min: 64.4, max: 75.6, unit: "percent" },
    pixelHeight: { min: 750 },
    pixelWidth: { min: 600 },
    printHeight: 45,
    printWidth: 35,
    printUnit: "mm",
  },
  {
    id: "canada-print",
    label: "Canada printed passport photo",
    notes:
      "Checks the official 50 x 70 mm Canadian passport photo size and 31-36 mm face height when measured.",
    allowedMimeTypes: ["image/jpeg", "image/png"],
    aspectTolerance: 0.01,
    headHeight: { min: 31, max: 36, unit: "mm" },
    printHeight: 70,
    printWidth: 50,
    printUnit: "mm",
  },
  {
    id: "india-digital",
    label: "India-style 630 x 810 px upload",
    notes:
      "Checks a 630 x 810 px portrait upload preset often used in online application portals.",
    allowedMimeTypes: ["image/jpeg", "image/png"],
    aspectTolerance: 0.002,
    pixelHeight: { target: 810 },
    pixelWidth: { target: 630 },
    printHeight: 45,
    printWidth: 35,
    printUnit: "mm",
  },
];

const supportedMimeTypes = new Set(
  passportPhotoSupportedFileTypes.flatMap((type) => type.mimeTypes)
);
const supportedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export function getPassportPhotoAcceptValue() {
  return [
    ...Array.from(supportedMimeTypes),
    ...Array.from(supportedExtensions),
  ].join(",");
}

export function getPassportPhotoFileExtension(fileName: string) {
  const trimmed = fileName.trim().toLowerCase();
  if (!trimmed.includes(".")) return "";
  const extension = trimmed.split(".").pop();
  return extension ? `.${extension}` : "";
}

export function detectPassportPhotoFileSupport(
  file: Pick<File, "name" | "size" | "type">
) {
  const mimeType = file.type.toLowerCase();
  const extension = getPassportPhotoFileExtension(file.name);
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

export function getPassportPhotoPresetById(id: string) {
  return passportPhotoPresets.find((preset) => preset.id === id);
}

export function analyzePassportPhotoSize(
  preset: PassportPhotoPreset,
  input: PassportPhotoInput
): PassportPhotoAnalysis | null {
  if (!hasValidDimensions(input.width, input.height)) return null;

  const density = input.density ?? { source: "none", xDpi: null, yDpi: null };
  const checks: PassportPhotoCheck[] = [
    checkAspectRatio(preset, input.width, input.height),
    checkPixelRule("Width", input.width, preset.pixelWidth, "px"),
    checkPixelRule("Height", input.height, preset.pixelHeight, "px"),
    checkFormat(preset, input.fileType, input.fileName),
    checkFileSize(preset, input.fileSize),
    checkPrintSize(preset, input.width, input.height, density),
    checkHeadHeight(preset, input, density),
  ].filter((check): check is PassportPhotoCheck => Boolean(check));

  const overallStatus = checks.some((check) => check.status === "fail")
    ? "fail"
    : checks.some((check) => check.status === "warn")
    ? "warn"
    : "pass";

  return {
    aspectRatio: reduceAspectRatio(input.width, input.height),
    checks,
    density,
    fileName: input.fileName || "Unnamed image",
    fileSizeLabel: formatBytes(input.fileSize),
    formatLabel: getFormatLabel(input.fileType, input.fileName),
    height: input.height,
    headHeightLabel: formatHeadHeight(input, preset, density),
    overallStatus,
    preset,
    printSizeLabel: formatPrintSize(input.width, input.height, density),
    summary: buildSummary(overallStatus, checks),
    width: input.width,
  };
}

export function buildPassportPhotoCopyText(
  analysis: PassportPhotoAnalysis | null
) {
  if (!analysis) return "";

  return [
    `Preset: ${analysis.preset.label}`,
    `Status: ${getPassportPhotoStatusLabel(analysis.overallStatus)}`,
    `Summary: ${analysis.summary}`,
    `File: ${analysis.fileName}`,
    `Dimensions: ${formatInteger(analysis.width)} x ${formatInteger(
      analysis.height
    )} px`,
    `Aspect ratio: ${analysis.aspectRatio}`,
    `Format: ${analysis.formatLabel}`,
    `File size: ${analysis.fileSizeLabel}`,
    `DPI/PPI metadata: ${formatDensity(analysis.density)}`,
    `Calculated print size: ${analysis.printSizeLabel}`,
    `Head height: ${analysis.headHeightLabel}`,
    "",
    "Checks:",
    ...analysis.checks.map(
      (check) =>
        `${check.label}: ${getPassportPhotoStatusLabel(check.status)} - ${
          check.measured
        } (requires ${check.required})`
    ),
  ].join("\n");
}

export function getPassportPhotoStatusLabel(status: PassportPhotoCheckStatus) {
  if (status === "pass") return "Pass";
  if (status === "warn") return "Review";
  return "Needs changes";
}

export function getPassportPhotoRepairRecommendations(
  analysis: PassportPhotoAnalysis
): PassportPhotoRepairRecommendation[] {
  if (analysis.overallStatus === "pass") return [];

  const issueLabels = new Set(
    analysis.checks
      .filter((check) => check.status !== "pass")
      .map((check) => check.label)
  );
  const recommendations: PassportPhotoRepairRecommendation[] = [];
  const add = (recommendation: PassportPhotoRepairRecommendation) => {
    if (!recommendations.some((item) => item.slug === recommendation.slug)) {
      recommendations.push(recommendation);
    }
  };

  if (
    issueLabels.has("Aspect ratio") ||
    issueLabels.has("Width") ||
    issueLabels.has("Height")
  ) {
    add({
      description: "Export a local copy at the exact pixel width and height.",
      href: "/tools/resize-image-by-pixels",
      label: "Resize Image by Pixels",
      slug: "resize-image-by-pixels",
    });
  }

  if (issueLabels.has("File format")) {
    const extension = getPassportPhotoFileExtension(analysis.fileName);
    if (
      extension === ".png" ||
      analysis.formatLabel.toLowerCase().includes("png")
    ) {
      add({
        description: "Convert a PNG photo to a verified JPG download.",
        href: "/tools/png-to-jpg-converter",
        label: "PNG to JPG Converter",
        slug: "png-to-jpg-converter",
      });
    } else if (
      extension === ".webp" ||
      analysis.formatLabel.toLowerCase().includes("webp")
    ) {
      add({
        description: "Convert a WebP photo to a verified JPG download.",
        href: "/tools/webp-to-jpg-converter",
        label: "WebP to JPG Converter",
        slug: "webp-to-jpg-converter",
      });
    } else {
      add({
        description:
          "Create a browser-local JPEG copy with visible output checks.",
        href: "/tools/jpeg-quality-slider-compressor",
        label: "JPEG Quality Slider Compressor",
        slug: "jpeg-quality-slider-compressor",
      });
    }
  }

  if (issueLabels.has("File size")) {
    add({
      description: "Recompress JPG, PNG, or WebP into a smaller JPEG copy.",
      href: "/tools/jpeg-quality-slider-compressor",
      label: "JPEG Quality Slider Compressor",
      slug: "jpeg-quality-slider-compressor",
    });
  }

  if (issueLabels.has("Print size")) {
    add({
      description:
        "Check the form's DPI, pixel, and KB targets before rechecking.",
      href: "/tools/application-photo-dpi-size-fixer",
      label: "Application Photo DPI Size Fixer",
      slug: "application-photo-dpi-size-fixer",
    });
  }

  if (issueLabels.has("Head height")) {
    add({
      description: "Measure crown-to-chin height with passport-safe rulers.",
      href: "/tools/passport-photo-head-size-ruler",
      label: "Passport Photo Head Size Ruler",
      slug: "passport-photo-head-size-ruler",
    });
  }

  if (recommendations.length === 0) {
    add({
      description: "Review upload-specific size, DPI, format, and KB targets.",
      href: "/tools/application-photo-dpi-size-fixer",
      label: "Application Photo DPI Size Fixer",
      slug: "application-photo-dpi-size-fixer",
    });
  }

  return recommendations.slice(0, 4);
}

export function parsePassportPhotoDensity(
  bytes: ArrayBuffer
): PassportPhotoDensity {
  const view = new DataView(bytes);
  const jfif = parseJfifDensity(view);
  if (jfif) return jfif;

  const png = parsePngDensity(view);
  if (png) return png;

  return { source: "none", xDpi: null, yDpi: null };
}

function checkAspectRatio(
  preset: PassportPhotoPreset,
  width: number,
  height: number
): PassportPhotoCheck {
  const target =
    preset.printWidth && preset.printHeight
      ? preset.printWidth / preset.printHeight
      : getPixelTargetRatio(preset) ?? width / height;
  const measured = width / height;
  const delta = Math.abs(measured - target) / target;

  return {
    label: "Aspect ratio",
    measured: `${reduceAspectRatio(width, height)} (${measured.toFixed(3)}:1)`,
    required: `${target.toFixed(3)}:1 within ${(
      preset.aspectTolerance * 100
    ).toFixed(1)}%`,
    status: delta <= preset.aspectTolerance ? "pass" : "fail",
  };
}

function checkPixelRule(
  label: string,
  value: number,
  rule: PassportPhotoPreset["pixelWidth"],
  unit: string
): PassportPhotoCheck | null {
  if (!rule) return null;
  if (rule.target) {
    return {
      label,
      measured: `${formatInteger(value)} ${unit}`,
      required: `${formatInteger(rule.target)} ${unit}`,
      status: value === rule.target ? "pass" : "fail",
    };
  }

  const minOk = rule.min === undefined || value >= rule.min;
  const maxOk = rule.max === undefined || value <= rule.max;
  const range =
    rule.min !== undefined && rule.max !== undefined
      ? `${formatInteger(rule.min)}-${formatInteger(rule.max)} ${unit}`
      : rule.min !== undefined
      ? `at least ${formatInteger(rule.min)} ${unit}`
      : `at most ${formatInteger(rule.max ?? 0)} ${unit}`;

  return {
    label,
    measured: `${formatInteger(value)} ${unit}`,
    required: range,
    status: minOk && maxOk ? "pass" : "fail",
  };
}

function checkFormat(
  preset: PassportPhotoPreset,
  fileType: string,
  fileName: string
): PassportPhotoCheck | null {
  if (!preset.allowedMimeTypes?.length) return null;

  const normalizedType = fileType.toLowerCase();
  const extension = getPassportPhotoFileExtension(fileName);
  const guessedType =
    extension === ".jpg" || extension === ".jpeg"
      ? "image/jpeg"
      : extension === ".png"
      ? "image/png"
      : extension === ".webp"
      ? "image/webp"
      : normalizedType;
  const actual = normalizedType || guessedType;

  return {
    label: "File format",
    measured: getFormatLabel(fileType, fileName),
    required: preset.allowedMimeTypes.join(", "),
    status: preset.allowedMimeTypes.includes(actual) ? "pass" : "fail",
  };
}

function checkFileSize(
  preset: PassportPhotoPreset,
  fileSize: number
): PassportPhotoCheck | null {
  const rule = preset.fileSize;
  if (!rule) return null;

  const minOk = rule.minBytes === undefined || fileSize >= rule.minBytes;
  const maxOk = rule.maxBytes === undefined || fileSize <= rule.maxBytes;
  const required =
    rule.minBytes !== undefined && rule.maxBytes !== undefined
      ? `${formatBytes(rule.minBytes)}-${formatBytes(rule.maxBytes)}`
      : rule.minBytes !== undefined
      ? `at least ${formatBytes(rule.minBytes)}`
      : `at most ${formatBytes(rule.maxBytes ?? 0)}`;

  return {
    label: "File size",
    measured: formatBytes(fileSize),
    required,
    status: minOk && maxOk ? "pass" : "fail",
  };
}

function checkPrintSize(
  preset: PassportPhotoPreset,
  width: number,
  height: number,
  density: PassportPhotoDensity
): PassportPhotoCheck | null {
  if (!preset.printWidth || !preset.printHeight || !preset.printUnit) {
    return null;
  }

  const printSize = calculatePrintSize(width, height, density);
  if (!printSize) {
    return {
      label: "Print size",
      measured: "No DPI/PPI metadata",
      required: `${formatMeasurement(
        preset.printWidth,
        preset.printUnit
      )} x ${formatMeasurement(preset.printHeight, preset.printUnit)}`,
      status: "warn",
    };
  }

  const measuredWidth = convertInches(printSize.widthIn, preset.printUnit);
  const measuredHeight = convertInches(printSize.heightIn, preset.printUnit);
  const widthDelta =
    Math.abs(measuredWidth - preset.printWidth) / preset.printWidth;
  const heightDelta =
    Math.abs(measuredHeight - preset.printHeight) / preset.printHeight;

  return {
    label: "Print size",
    measured: `${formatMeasurement(
      measuredWidth,
      preset.printUnit
    )} x ${formatMeasurement(measuredHeight, preset.printUnit)}`,
    required: `${formatMeasurement(
      preset.printWidth,
      preset.printUnit
    )} x ${formatMeasurement(preset.printHeight, preset.printUnit)}`,
    status: widthDelta <= 0.02 && heightDelta <= 0.02 ? "pass" : "warn",
  };
}

function checkHeadHeight(
  preset: PassportPhotoPreset,
  input: PassportPhotoInput,
  density: PassportPhotoDensity
): PassportPhotoCheck | null {
  if (!preset.headHeight) return null;
  if (!input.headMarker) {
    return {
      label: "Head height",
      measured: "Not measured",
      required: formatHeadRequirement(preset.headHeight),
      status: "warn",
    };
  }

  const headPixels = Math.abs(input.headMarker.chinY - input.headMarker.crownY);
  const measured =
    preset.headHeight.unit === "percent"
      ? (headPixels / input.height) * 100
      : calculateHeadPhysicalHeight(headPixels, input.height, preset, density);

  if (measured === null) {
    return {
      label: "Head height",
      measured: `${formatInteger(Math.round(headPixels))} px`,
      required: formatHeadRequirement(preset.headHeight),
      status: "warn",
    };
  }

  return {
    label: "Head height",
    measured: formatMeasurement(measured, preset.headHeight.unit),
    required: formatHeadRequirement(preset.headHeight),
    status:
      measured >= preset.headHeight.min && measured <= preset.headHeight.max
        ? "pass"
        : "fail",
  };
}

function formatHeadHeight(
  input: PassportPhotoInput,
  preset: PassportPhotoPreset,
  density: PassportPhotoDensity
) {
  if (!preset.headHeight) return "No head-height rule for this preset";
  if (!input.headMarker) return "Not measured";

  const headPixels = Math.abs(input.headMarker.chinY - input.headMarker.crownY);
  if (preset.headHeight.unit === "percent") {
    return `${((headPixels / input.height) * 100).toFixed(1)}% of image height`;
  }

  const physical = calculateHeadPhysicalHeight(
    headPixels,
    input.height,
    preset,
    density
  );
  if (physical === null) return `${formatInteger(Math.round(headPixels))} px`;
  return formatMeasurement(physical, preset.headHeight.unit);
}

function calculateHeadPhysicalHeight(
  headPixels: number,
  imageHeight: number,
  preset: PassportPhotoPreset,
  density: PassportPhotoDensity
) {
  if (!preset.headHeight || preset.headHeight.unit === "percent") return null;
  if (preset.printHeight && preset.printUnit) {
    return (
      (headPixels / imageHeight) *
      convertMeasurement(
        preset.printHeight,
        preset.printUnit,
        preset.headHeight.unit
      )
    );
  }

  const printSize = calculatePrintSize(1, imageHeight, density);
  if (!printSize) return null;
  return convertInches(
    (headPixels / imageHeight) * printSize.heightIn,
    preset.headHeight.unit
  );
}

function formatHeadRequirement(
  rule: NonNullable<PassportPhotoPreset["headHeight"]>
) {
  return `${formatMeasurement(rule.min, rule.unit)}-${formatMeasurement(
    rule.max,
    rule.unit
  )}`;
}

function calculatePrintSize(
  width: number,
  height: number,
  density: PassportPhotoDensity
) {
  if (
    !density.xDpi ||
    !density.yDpi ||
    density.xDpi <= 0 ||
    density.yDpi <= 0
  ) {
    return null;
  }
  return {
    heightIn: height / density.yDpi,
    widthIn: width / density.xDpi,
  };
}

function formatPrintSize(
  width: number,
  height: number,
  density: PassportPhotoDensity
) {
  const printSize = calculatePrintSize(width, height, density);
  if (!printSize) return "No DPI/PPI metadata";
  return `${printSize.widthIn.toFixed(2)} x ${printSize.heightIn.toFixed(
    2
  )} in (${(printSize.widthIn * 25.4).toFixed(1)} x ${(
    printSize.heightIn * 25.4
  ).toFixed(1)} mm)`;
}

function parseJfifDensity(view: DataView): PassportPhotoDensity | null {
  if (view.byteLength < 20 || view.getUint16(0) !== 0xffd8) return null;

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) return null;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xda || marker === 0xd9) return null;
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + 2 + length > view.byteLength) return null;
    if (
      marker === 0xe0 &&
      length >= 16 &&
      String.fromCharCode(
        view.getUint8(offset + 4),
        view.getUint8(offset + 5),
        view.getUint8(offset + 6),
        view.getUint8(offset + 7),
        view.getUint8(offset + 8)
      ) === "JFIF\0"
    ) {
      const units = view.getUint8(offset + 11);
      const xDensity = view.getUint16(offset + 12);
      const yDensity = view.getUint16(offset + 14);
      if (units === 1) {
        return { source: "jfif", xDpi: xDensity, yDpi: yDensity };
      }
      if (units === 2) {
        return {
          source: "jfif",
          xDpi: Math.round(xDensity * 2.54),
          yDpi: Math.round(yDensity * 2.54),
        };
      }
      return { source: "jfif", xDpi: null, yDpi: null };
    }
    offset += 2 + length;
  }

  return null;
}

function parsePngDensity(view: DataView): PassportPhotoDensity | null {
  if (view.byteLength < 33) return null;
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (pngSignature.some((byte, index) => view.getUint8(index) !== byte)) {
    return null;
  }

  let offset = 8;
  while (offset + 12 <= view.byteLength) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(
      view.getUint8(offset + 4),
      view.getUint8(offset + 5),
      view.getUint8(offset + 6),
      view.getUint8(offset + 7)
    );
    if (type === "pHYs" && length >= 9 && offset + 17 <= view.byteLength) {
      const xPixelsPerUnit = view.getUint32(offset + 8);
      const yPixelsPerUnit = view.getUint32(offset + 12);
      const unit = view.getUint8(offset + 16);
      if (unit === 1) {
        return {
          source: "png",
          xDpi: Math.round(xPixelsPerUnit * 0.0254),
          yDpi: Math.round(yPixelsPerUnit * 0.0254),
        };
      }
      return { source: "png", xDpi: null, yDpi: null };
    }
    offset += 12 + length;
  }

  return null;
}

function buildSummary(
  status: PassportPhotoCheckStatus,
  checks: PassportPhotoCheck[]
) {
  if (status === "pass") {
    return "All measurable rules for this preset passed.";
  }
  const failures = checks.filter((check) => check.status === "fail").length;
  const warnings = checks.filter((check) => check.status === "warn").length;
  return `${failures} check${
    failures === 1 ? "" : "s"
  } need changes and ${warnings} check${
    warnings === 1 ? "" : "s"
  } need review.`;
}

function getPixelTargetRatio(preset: PassportPhotoPreset) {
  const width = preset.pixelWidth?.target;
  const height = preset.pixelHeight?.target;
  return width && height ? width / height : null;
}

function getFormatLabel(fileType: string, fileName: string) {
  const extension = getPassportPhotoFileExtension(fileName) || "no extension";
  return `${fileType || "unknown MIME"} (${extension})`;
}

function reduceAspectRatio(width: number, height: number) {
  const divisor = greatestCommonDivisor(width, height);
  return `${width / divisor}:${height / divisor}`;
}

function formatDensity(density: PassportPhotoDensity) {
  if (!density.xDpi || !density.yDpi) return "Not found";
  return `${density.xDpi} x ${density.yDpi} DPI/PPI (${density.source})`;
}

function convertMeasurement(
  value: number,
  from: PassportPhotoUnit,
  to: PassportPhotoUnit
) {
  if (from === to) return value;
  return from === "in" ? value * 25.4 : value / 25.4;
}

function convertInches(value: number, to: PassportPhotoUnit | "percent") {
  if (to === "percent") return value;
  return to === "in" ? value : value * 25.4;
}

function formatMeasurement(value: number, unit: PassportPhotoUnit | "percent") {
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "in") return `${stripTrailingZeros(value.toFixed(3))} in`;
  return `${stripTrailingZeros(value.toFixed(1))} mm`;
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const precision = unitIndex === 0 || value >= 10 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

function hasValidDimensions(width: number, height: number) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0
  );
}

function greatestCommonDivisor(first: number, second: number) {
  let a = Math.abs(first);
  let b = Math.abs(second);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a || 1;
}

function formatInteger(value: number) {
  return value.toLocaleString("en-US");
}

function stripTrailingZeros(value: string) {
  return value.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}
