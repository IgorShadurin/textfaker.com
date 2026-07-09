export type TextSlide = {
  id: string;
  index: number;
  text: string;
  title: string;
};

export type SlideImageFormatId = "square" | "story" | "wide";

export type SlideImageFormat = {
  id: SlideImageFormatId;
  label: string;
  description: string;
  width: number;
  height: number;
};

export type SlideImageStyleId =
  | "editorial"
  | "bold"
  | "calm"
  | "poster"
  | "minimal";

export type SlideImageStyle = {
  id: SlideImageStyleId;
  label: string;
  description: string;
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  overlay: string;
  fontFamily: string;
  textShadow: string;
  textTransform: "none" | "uppercase";
};

export type SlideRenderModel = {
  backgroundUrl?: string;
  format: SlideImageFormat;
  style: SlideImageStyle;
  slide: TextSlide;
};

export const textToSlideImageFormats: SlideImageFormat[] = [
  {
    id: "square",
    label: "Square",
    description: "1080 x 1080 for carousels and feed posts",
    width: 1080,
    height: 1080,
  },
  {
    id: "story",
    label: "Story",
    description: "1080 x 1920 for vertical story slides",
    width: 1080,
    height: 1920,
  },
  {
    id: "wide",
    label: "Wide",
    description: "1600 x 900 for decks and video thumbnails",
    width: 1600,
    height: 900,
  },
];

export const textToSlideImageStyles: SlideImageStyle[] = [
  {
    id: "editorial",
    label: "Editorial",
    description: "Clean magazine layout with warm contrast",
    background: "linear-gradient(135deg, #f7efe4 0%, #e7f0ec 100%)",
    foreground: "#1b1b18",
    muted: "#67645d",
    accent: "#e86f4d",
    overlay: "rgba(255, 249, 239, 0.78)",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    textShadow: "0 2px 18px rgba(27, 27, 24, 0.16)",
    textTransform: "none",
  },
  {
    id: "bold",
    label: "Bold",
    description: "High-impact campaign card with strong type",
    background: "linear-gradient(135deg, #101820 0%, #2e3d34 100%)",
    foreground: "#f8f3ea",
    muted: "#d7cfc1",
    accent: "#f5c84b",
    overlay: "rgba(16, 24, 32, 0.58)",
    fontFamily:
      "Arial Black, Impact, Inter, ui-sans-serif, system-ui, sans-serif",
    textShadow: "0 3px 24px rgba(0, 0, 0, 0.38)",
    textTransform: "uppercase",
  },
  {
    id: "calm",
    label: "Calm",
    description: "Soft product note with spacious typography",
    background: "linear-gradient(135deg, #eaf3f8 0%, #f7f0df 100%)",
    foreground: "#24313a",
    muted: "#64727c",
    accent: "#3f8f83",
    overlay: "rgba(247, 251, 250, 0.72)",
    fontFamily: 'Georgia, "Times New Roman", ui-serif, serif',
    textShadow: "0 2px 16px rgba(36, 49, 58, 0.14)",
    textTransform: "none",
  },
  {
    id: "poster",
    label: "Poster",
    description: "Gallery poster with bordered composition",
    background: "linear-gradient(135deg, #f5f5f0 0%, #dfe7dd 100%)",
    foreground: "#111111",
    muted: "#5b5b55",
    accent: "#111111",
    overlay: "rgba(255, 255, 250, 0.7)",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    textShadow: "0 1px 10px rgba(17, 17, 17, 0.12)",
    textTransform: "uppercase",
  },
  {
    id: "minimal",
    label: "Minimal",
    description: "Simple type-first slide with quiet contrast",
    background: "linear-gradient(135deg, #fbfbf7 0%, #ecebe3 100%)",
    foreground: "#23231f",
    muted: "#77736a",
    accent: "#7c6df0",
    overlay: "rgba(255, 255, 255, 0.82)",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    textShadow: "none",
    textTransform: "none",
  },
];

export const textToSlideImagesDefaultText = [
  "Your strongest idea goes here.",
  "Make it short enough to read in one glance.",
  "",
  "Second slide starts after a blank line.",
  "Use line breaks inside a slide for rhythm.",
].join("\n");

export function splitTextToSlides(input: string): TextSlide[] {
  const normalized = input.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];

  return normalized
    .split(/\n[ \t]*\n+/)
    .map((text) =>
      text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .join("\n")
    )
    .filter(Boolean)
    .map((text, index) => ({
      id: `slide-${index + 1}`,
      index,
      text,
      title: firstUsefulLine(text) || `Slide ${index + 1}`,
    }));
}

export function getTextToSlideFormat(id: SlideImageFormatId) {
  return (
    textToSlideImageFormats.find((format) => format.id === id) ??
    textToSlideImageFormats[0]!
  );
}

export function getTextToSlideStyle(id: SlideImageStyleId) {
  return (
    textToSlideImageStyles.find((style) => style.id === id) ??
    textToSlideImageStyles[0]!
  );
}

export function buildSlideRenderModels(options: {
  backgroundUrls: string[];
  formatId: SlideImageFormatId;
  slides: TextSlide[];
  styleId: SlideImageStyleId;
}): SlideRenderModel[] {
  const format = getTextToSlideFormat(options.formatId);
  const style = getTextToSlideStyle(options.styleId);

  return options.slides.map((slide, index) => ({
    backgroundUrl:
      options.backgroundUrls.length > 0
        ? options.backgroundUrls[index % options.backgroundUrls.length]
        : undefined,
    format,
    slide,
    style,
  }));
}

export function getSlideImageFileName(slide: TextSlide) {
  const textSlug = slugify(firstUsefulLine(slide.text));
  const suffix = textSlug ? `-${textSlug}` : "";
  return `slide-${String(slide.index + 1).padStart(2, "0")}${suffix}.png`;
}

export function fitCoverRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number
) {
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return { height: targetHeight, width: targetWidth, x: 0, y: 0 };
  }

  const scale = Math.max(
    targetWidth / sourceWidth,
    targetHeight / sourceHeight
  );
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;

  return {
    height,
    width,
    x: (targetWidth - width) / 2,
    y: (targetHeight - height) / 2,
  };
}

export function estimateFontSize(text: string, format: SlideImageFormat) {
  const plainLength = text.replace(/\s+/g, " ").trim().length;
  const base = Math.min(format.width, format.height);
  const slideFactor = format.id === "story" ? 0.095 : 0.082;
  const lengthFactor =
    plainLength > 180
      ? 0.62
      : plainLength > 110
      ? 0.74
      : plainLength > 60
      ? 0.86
      : 1;
  return Math.round(base * slideFactor * lengthFactor);
}

export function estimateLineHeight(fontSize: number) {
  return Math.round(fontSize * 1.12);
}

function firstUsefulLine(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);
}

function slugify(value: string | undefined) {
  return (value ?? "")
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
