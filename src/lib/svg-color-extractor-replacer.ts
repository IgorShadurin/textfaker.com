export type SvgColorSource = "attribute" | "style attribute" | "inline style";

export type SvgColorUsage = {
  original: string;
  property: string;
  source: SvgColorSource;
  context: string;
};

export type SvgColorEntry = {
  count: number;
  displayColor: string | null;
  key: string;
  normalizedColor: string | null;
  original: string;
  originals: string[];
  type: "color" | "reference" | "paint";
  usages: SvgColorUsage[];
};

export type SvgColorExtractionResult = {
  colors: SvgColorEntry[];
  fileName: string;
  originalSvg: string;
};

export type SvgColorReplacementRule = {
  from: string;
  to: string;
};

export type SvgColorReplacementResult = SvgColorExtractionResult & {
  modifiedSvg: string;
  replacementCount: number;
  rules: SvgColorReplacementRule[];
};

type FileLike = {
  name: string;
  size: number;
  type?: string;
};

const svgMimeTypes = ["image/svg+xml", "text/xml", "application/xml"];

const colorProperties = [
  "fill",
  "stroke",
  "stop-color",
  "flood-color",
  "lighting-color",
  "color",
] as const;

const namedColors = new Map<string, string>([
  ["black", "#000000"],
  ["white", "#ffffff"],
  ["red", "#ff0000"],
  ["green", "#008000"],
  ["blue", "#0000ff"],
  ["yellow", "#ffff00"],
  ["cyan", "#00ffff"],
  ["aqua", "#00ffff"],
  ["magenta", "#ff00ff"],
  ["fuchsia", "#ff00ff"],
  ["gray", "#808080"],
  ["grey", "#808080"],
  ["silver", "#c0c0c0"],
  ["maroon", "#800000"],
  ["purple", "#800080"],
  ["orange", "#ffa500"],
  ["pink", "#ffc0cb"],
  ["brown", "#a52a2a"],
  ["lime", "#00ff00"],
  ["navy", "#000080"],
  ["teal", "#008080"],
  ["olive", "#808000"],
  ["transparent", "rgba(0, 0, 0, 0)"],
]);

const colorTokenPattern =
  /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:transparent|currentColor|none|black|white|red|green|blue|yellow|cyan|aqua|magenta|fuchsia|gray|grey|silver|maroon|purple|orange|pink|brown|lime|navy|teal|olive)\b|url\([^)]*\)|var\([^)]*\)/g;

export function getSvgColorExtractorReplacerAcceptValue() {
  return [".svg", "image/svg+xml", "text/xml", "application/xml"].join(",");
}

export function detectSvgColorExtractorReplacerFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return lowerName.endsWith(".svg") || svgMimeTypes.includes(lowerType);
}

export function extractSvgColors(
  input: string,
  options: { fileName?: string } = {}
): SvgColorExtractionResult {
  const originalSvg = input.trim();

  if (!originalSvg) {
    throw new Error(
      "Paste SVG code or choose a .svg file before extracting colors."
    );
  }

  validateSvgXml(originalSvg);

  return {
    colors: collectColorEntries(originalSvg),
    fileName: options.fileName?.trim() || "pasted-svg.svg",
    originalSvg,
  };
}

export function replaceSvgColors(
  extraction: SvgColorExtractionResult,
  rules: SvgColorReplacementRule[]
): SvgColorReplacementResult {
  const activeRules = rules.filter(
    (rule) => rule.from.trim() && rule.to.trim()
  );
  let modifiedSvg = extraction.originalSvg;
  let replacementCount = 0;

  for (const rule of activeRules) {
    const entry = findReplacementEntry(extraction.colors, rule.from);
    const originals = entry?.originals ?? [rule.from];

    for (const original of originals) {
      const escaped = escapeRegExp(original);
      const pattern = new RegExp(escaped, "g");
      const matches = modifiedSvg.match(pattern);

      if (matches) {
        replacementCount += matches.length;
        modifiedSvg = modifiedSvg.replace(pattern, rule.to);
      }
    }
  }

  return {
    ...extraction,
    modifiedSvg,
    replacementCount,
    rules: activeRules,
  };
}

export function createSvgColorExtractorCopyText(
  result: SvgColorExtractionResult | SvgColorReplacementResult
) {
  const lines = [
    `File: ${result.fileName}`,
    `Colors found: ${formatSvgColorInteger(result.colors.length)}`,
  ];

  for (const color of result.colors) {
    lines.push(
      `Color ${color.original}: count ${formatSvgColorInteger(
        color.count
      )}; originals ${color.originals.join(", ")}; normalized ${
        color.normalizedColor ?? "unresolved"
      }; properties ${[
        ...new Set(color.usages.map((usage) => usage.property)),
      ].join(", ")}; sources ${[
        ...new Set(color.usages.map((usage) => usage.source)),
      ].join(", ")}`
    );
  }

  if ("modifiedSvg" in result) {
    lines.push(
      `Replacement rules: ${formatSvgColorInteger(result.rules.length)}`
    );
    lines.push(
      `Replacements made: ${formatSvgColorInteger(result.replacementCount)}`
    );
    lines.push(`Modified SVG: ${result.modifiedSvg}`);
  }

  return lines.join("\n");
}

export function createSvgColorReplacementDownloadName(fileName: string) {
  const baseName =
    fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-") ||
    "svg-colors";

  return `${baseName}-colors-replaced.svg`;
}

export function formatSvgColorInteger(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(
    value
  );
}

function collectColorEntries(svg: string) {
  const byKey = new Map<string, SvgColorEntry>();

  collectPresentationAttributes(svg, byKey);
  collectStyleAttributes(svg, byKey);
  collectInlineStyles(svg, byKey);

  return Array.from(byKey.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.original.localeCompare(b.original);
  });
}

function collectPresentationAttributes(
  svg: string,
  byKey: Map<string, SvgColorEntry>
) {
  const propertyAlternation = colorProperties.join("|");
  const attributePattern = new RegExp(
    `\\b(${propertyAlternation})\\s*=\\s*(["'])([\\s\\S]*?)\\2`,
    "gi"
  );

  for (const match of svg.matchAll(attributePattern)) {
    const property = match[1]!.toLowerCase();
    const value = match[3]!.trim();
    const token = pickColorToken(value);

    if (!token) continue;
    addColorEntry(byKey, token, {
      context: createContext(svg, match.index ?? 0),
      original: token,
      property,
      source: "attribute",
    });
  }
}

function collectStyleAttributes(
  svg: string,
  byKey: Map<string, SvgColorEntry>
) {
  const stylePattern = /\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi;

  for (const match of svg.matchAll(stylePattern)) {
    const styleValue = match[2] ?? "";
    const declarations = parseCssDeclarations(styleValue);

    for (const declaration of declarations) {
      if (!isColorProperty(declaration.property)) continue;
      const token = pickColorToken(declaration.value);

      if (!token) continue;
      addColorEntry(byKey, token, {
        context: createContext(svg, match.index ?? 0),
        original: token,
        property: declaration.property,
        source: "style attribute",
      });
    }
  }
}

function collectInlineStyles(svg: string, byKey: Map<string, SvgColorEntry>) {
  const styleBlockPattern = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;

  for (const match of svg.matchAll(styleBlockPattern)) {
    const css = stripCssComments(match[1] ?? "");
    const declarations = parseCssDeclarations(css);

    for (const declaration of declarations) {
      if (!isColorProperty(declaration.property)) continue;
      const token = pickColorToken(declaration.value);

      if (!token) continue;
      addColorEntry(byKey, token, {
        context: "inline <style> rule",
        original: token,
        property: declaration.property,
        source: "inline style",
      });
    }
  }
}

function addColorEntry(
  byKey: Map<string, SvgColorEntry>,
  original: string,
  usage: SvgColorUsage
) {
  const normalized = normalizeSvgColor(original);
  const key = normalized ?? original.trim().toLowerCase();
  const existing = byKey.get(key);

  if (existing) {
    existing.count += 1;
    if (!existing.originals.includes(original)) {
      existing.originals.push(original);
    }
    existing.usages.push(usage);
    return;
  }

  byKey.set(key, {
    count: 1,
    displayColor: getDisplayColor(original, normalized),
    key,
    normalizedColor: normalized,
    original,
    originals: [original],
    type: getColorType(original),
    usages: [usage],
  });
}

function findReplacementEntry(colors: SvgColorEntry[], from: string) {
  const target = from.trim();

  return colors.find(
    (color) =>
      color.key === target ||
      color.original === target ||
      color.originals.includes(target)
  );
}

function pickColorToken(value: string) {
  colorTokenPattern.lastIndex = 0;
  const match = colorTokenPattern.exec(value.trim());
  return match?.[0] ?? null;
}

function parseCssDeclarations(css: string) {
  const declarations: Array<{ property: string; value: string }> = [];
  const declarationPattern = /([a-z-]+)\s*:\s*([^;{}]+)[;}]?/gi;

  for (const match of css.matchAll(declarationPattern)) {
    declarations.push({
      property: match[1]!.toLowerCase(),
      value: match[2]!.trim(),
    });
  }

  return declarations;
}

function isColorProperty(property: string) {
  return colorProperties.includes(property as (typeof colorProperties)[number]);
}

function normalizeSvgColor(value: string) {
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower === "none" ||
    lower === "currentcolor" ||
    lower.startsWith("url(")
  ) {
    return null;
  }

  if (lower.startsWith("var(")) {
    return null;
  }

  const named = namedColors.get(lower);
  if (named) return named;

  const hex = normalizeHexColor(trimmed);
  if (hex) return hex;

  const rgb = normalizeRgbColor(trimmed);
  if (rgb) return rgb;

  const hsl = normalizeHslColor(trimmed);
  if (hsl) return hsl;

  return null;
}

function normalizeHexColor(value: string) {
  const match = value.match(
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
  );
  if (!match) return null;

  const raw = match[1]!.toLowerCase();
  if (raw.length === 3 || raw.length === 4) {
    return `#${raw
      .split("")
      .map((char) => `${char}${char}`)
      .join("")}`;
  }

  return `#${raw}`;
}

function normalizeRgbColor(value: string) {
  const match = value.match(/^rgba?\(([^)]*)\)$/i);
  if (!match) return null;

  const parts = match[1]!
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 3) return null;

  const channels = parts.slice(0, 3).map(parseCssNumber);
  if (channels.some((channel) => channel === null)) return null;

  const rgb = channels.map((channel) =>
    Math.max(0, Math.min(255, Math.round(channel as number)))
  );

  if (parts[3]) {
    const alpha = parseFloat(parts[3]);
    if (Number.isFinite(alpha) && alpha < 1) {
      return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
    }
  }

  return `#${rgb
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function normalizeHslColor(value: string) {
  const match = value.match(/^hsla?\(([^)]*)\)$/i);
  if (!match) return null;

  const parts = match[1]!
    .split(",")
    .map((part) => part.trim().replace(/%$/, ""))
    .filter(Boolean);
  if (parts.length < 3) return null;

  const hue = parseFloat(parts[0]!);
  const saturation = parseFloat(parts[1]!);
  const lightness = parseFloat(parts[2]!);
  if (![hue, saturation, lightness].every(Number.isFinite)) return null;

  const [red, green, blue] = hslToRgb(hue, saturation / 100, lightness / 100);
  return `#${[red, green, blue]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function hslToRgb(hue: number, saturation: number, lightness: number) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const normalizedHue = (((hue % 360) + 360) % 360) / 60;
  const x = chroma * (1 - Math.abs((normalizedHue % 2) - 1));
  const match =
    normalizedHue < 1
      ? [chroma, x, 0]
      : normalizedHue < 2
      ? [x, chroma, 0]
      : normalizedHue < 3
      ? [0, chroma, x]
      : normalizedHue < 4
      ? [0, x, chroma]
      : normalizedHue < 5
      ? [x, 0, chroma]
      : [chroma, 0, x];
  const m = lightness - chroma / 2;

  return match.map((channel) => Math.round((channel + m) * 255));
}

function parseCssNumber(value: string) {
  if (value.endsWith("%")) {
    const percent = parseFloat(value);
    return Number.isFinite(percent) ? (percent / 100) * 255 : null;
  }

  const number = parseFloat(value);
  return Number.isFinite(number) ? number : null;
}

function getDisplayColor(original: string, normalized: string | null) {
  if (!normalized || normalized.startsWith("rgba(")) return null;
  if (normalized.startsWith("#")) return normalized.slice(0, 7);
  return original;
}

function getColorType(original: string): SvgColorEntry["type"] {
  const lower = original.toLowerCase();
  if (lower === "none" || lower === "currentcolor" || lower === "transparent") {
    return "reference";
  }
  if (lower.startsWith("url(") || lower.startsWith("var(")) {
    return "paint";
  }
  return "color";
}

function createContext(svg: string, index: number) {
  const tagStart = svg.lastIndexOf("<", index);
  const tagEnd = svg.indexOf(">", index);

  if (tagStart >= 0 && tagEnd > tagStart) {
    const tag = svg
      .slice(tagStart, tagEnd + 1)
      .replace(/\s+/g, " ")
      .trim();
    return tag.length > 120 ? `${tag.slice(0, 117)}...` : tag;
  }

  return "SVG source";
}

function stripCssComments(css: string) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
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

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
