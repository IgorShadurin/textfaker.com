export type SvgOptimizeResult = {
  bytesSaved: number;
  fileName: string;
  optimizedBytes: number;
  optimizedSvg: string;
  originalBytes: number;
  percentSaved: number;
};

type FileLike = {
  name: string;
  size: number;
  type?: string;
};

const svgMimeTypes = ["image/svg+xml", "text/xml", "application/xml"];

export function getSvgOptimizerAcceptValue() {
  return [".svg", "image/svg+xml", "text/xml", "application/xml"].join(",");
}

export function detectSvgOptimizerFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return lowerName.endsWith(".svg") || svgMimeTypes.includes(lowerType);
}

export function optimizeSvgText(
  input: string,
  options: { fileName?: string } = {}
): SvgOptimizeResult {
  const originalSvg = input.trim();

  if (!originalSvg) {
    throw new Error("Paste SVG code or choose a .svg file before optimizing.");
  }

  validateSvgXml(originalSvg);

  const optimizedSvg = minifySvgMarkup(removeSvgComments(originalSvg));
  const originalBytes = countUtf8Bytes(originalSvg);
  const optimizedBytes = countUtf8Bytes(optimizedSvg);
  const bytesSaved = Math.max(0, originalBytes - optimizedBytes);

  return {
    bytesSaved,
    fileName: options.fileName?.trim() || "pasted-svg.svg",
    optimizedBytes,
    optimizedSvg,
    originalBytes,
    percentSaved: originalBytes > 0 ? (bytesSaved / originalBytes) * 100 : 0,
  };
}

export function createSvgOptimizerCopyText(result: SvgOptimizeResult) {
  return [
    `File: ${result.fileName}`,
    `Original size: ${formatSvgOptimizerBytes(result.originalBytes)}`,
    `Optimized size: ${formatSvgOptimizerBytes(result.optimizedBytes)}`,
    `Bytes saved: ${formatSvgOptimizerBytes(result.bytesSaved)}`,
    `Percent saved: ${formatSvgOptimizerPercent(result.percentSaved)}`,
    `Optimized SVG: ${result.optimizedSvg}`,
  ].join("\n");
}

export function formatSvgOptimizerBytes(bytes: number) {
  if (bytes < 1024) return `${formatSvgOptimizerInteger(bytes)} B`;
  if (bytes < 1024 * 1024) return `${formatCompactNumber(bytes / 1024)} KB`;
  return `${formatCompactNumber(bytes / (1024 * 1024))} MB`;
}

export function formatSvgOptimizerInteger(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function formatSvgOptimizerPercent(value: number) {
  return `${formatCompactNumber(value)}%`;
}

export function createSvgOptimizerDownloadName(fileName: string) {
  const baseName =
    fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-") ||
    "optimized-svg";

  return `${baseName}-optimized.svg`;
}

function validateSvgXml(svg: string) {
  if (typeof DOMParser !== "undefined") {
    const parser = new DOMParser();
    const document = parser.parseFromString(svg, "image/svg+xml");
    const parserError = document.querySelector("parsererror");

    if (parserError) {
      throw new Error("This input is not valid SVG/XML.");
    }

    if (document.documentElement.localName.toLowerCase() !== "svg") {
      throw new Error("The XML document must have an <svg> root element.");
    }

    return;
  }

  const withoutDeclaration = svg
    .replace(/^\uFEFF/, "")
    .replace(/^<\?xml[\s\S]*?\?>\s*/i, "")
    .replace(/^<!doctype[\s\S]*?>\s*/i, "")
    .trim();

  if (!/^<svg(?:\s|>|\/)/i.test(withoutDeclaration)) {
    throw new Error("The XML document must have an <svg> root element.");
  }

  if (
    !/<\/svg>\s*$/i.test(withoutDeclaration) &&
    !/^<svg[\s\S]*\/>\s*$/i.test(withoutDeclaration)
  ) {
    throw new Error("This input is not valid SVG/XML.");
  }
}

function removeSvgComments(svg: string) {
  return svg.replace(/<!--[\s\S]*?-->/g, "");
}

function minifySvgMarkup(svg: string) {
  return svg
    .replace(/^\uFEFF/, "")
    .replace(/<\?xml[\s\S]*?\?>\s*/gi, "")
    .replace(/<!doctype[\s\S]*?>\s*/gi, "")
    .replace(/>\s+</g, "><")
    .replace(/<([^<>]+)>/g, (match, tagBody: string) => {
      if (/^(?:script|style)\b/i.test(tagBody.trim())) return match;

      const compactTag = tagBody
        .replace(/\s*=\s*/g, "=")
        .replace(/\s{2,}/g, " ")
        .replace(/\s+\/$/g, "/")
        .trim();

      return `<${compactTag}>`;
    })
    .trim();
}

function countUtf8Bytes(value: string) {
  return new TextEncoder().encode(value).length;
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
