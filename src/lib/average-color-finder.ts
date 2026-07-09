export type AverageColor = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type AverageColorMode =
  | "ignore-transparent"
  | "include-alpha"
  | "composite";

export type AverageColorOptions = {
  mode: AverageColorMode;
  compositeColor?: AverageColor;
};

export type AverageColorResult = {
  color: AverageColor;
  cssHsl: string;
  cssRgb: string;
  hex: string;
  hex8: string;
  averageAlpha: number;
  processedPixels: number;
  skippedTransparentPixels: number;
  totalPixels: number;
};

export const averageColorFinderSupportedFileTypes: {
  extension: string;
  inputMimeTypes: string[];
  label: string;
}[] = [
  {
    extension: ".jpg",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
    label: "JPEG image",
  },
  { extension: ".png", inputMimeTypes: ["image/png"], label: "PNG image" },
  { extension: ".webp", inputMimeTypes: ["image/webp"], label: "WebP image" },
  { extension: ".gif", inputMimeTypes: ["image/gif"], label: "GIF image" },
  {
    extension: ".bmp",
    inputMimeTypes: ["image/bmp", "image/x-ms-bmp"],
    label: "BMP image",
  },
  { extension: ".avif", inputMimeTypes: ["image/avif"], label: "AVIF image" },
];

type FileLike = {
  name: string;
  type?: string;
};

export function getAverageColorFinderAcceptValue() {
  return averageColorFinderSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectAverageColorFinderFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return averageColorFinderSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function calculateAverageColor(
  pixels: Uint8ClampedArray,
  options: AverageColorOptions
): AverageColorResult | null {
  let red = 0;
  let green = 0;
  let blue = 0;
  let alpha = 0;
  let processedPixels = 0;
  let skippedTransparentPixels = 0;
  const composite = options.compositeColor ?? {
    r: 255,
    g: 255,
    b: 255,
    a: 255,
  };

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const sourceAlpha = pixels[index + 3] ?? 255;

    if (options.mode === "ignore-transparent" && sourceAlpha === 0) {
      skippedTransparentPixels += 1;
      continue;
    }

    const sourceRed = pixels[index] ?? 0;
    const sourceGreen = pixels[index + 1] ?? 0;
    const sourceBlue = pixels[index + 2] ?? 0;

    if (options.mode === "composite") {
      const normalizedAlpha = sourceAlpha / 255;
      red += sourceRed * normalizedAlpha + composite.r * (1 - normalizedAlpha);
      green +=
        sourceGreen * normalizedAlpha + composite.g * (1 - normalizedAlpha);
      blue +=
        sourceBlue * normalizedAlpha + composite.b * (1 - normalizedAlpha);
      alpha += 255;
    } else {
      red += sourceRed;
      green += sourceGreen;
      blue += sourceBlue;
      alpha += sourceAlpha;
    }

    processedPixels += 1;
  }

  if (processedPixels === 0) {
    return null;
  }

  const color = {
    r: clampChannel(red / processedPixels),
    g: clampChannel(green / processedPixels),
    b: clampChannel(blue / processedPixels),
    a: clampChannel(alpha / processedPixels),
  };

  return {
    color,
    cssHsl: rgbaToCssHsl(color),
    cssRgb: rgbaToCssRgb(color),
    hex: rgbToHex(color),
    hex8: rgbaToHex8(color),
    averageAlpha: color.a,
    processedPixels,
    skippedTransparentPixels,
    totalPixels: Math.floor(pixels.length / 4),
  };
}

export function parseHexColor(value: string): AverageColor | null {
  const normalized = value.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
    a: 255,
  };
}

export function rgbToHex({ r, g, b }: AverageColor) {
  return `#${[r, g, b]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbaToHex8({ r, g, b, a }: AverageColor) {
  return `#${[r, g, b, a]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbaToCssRgb(color: AverageColor) {
  const r = clampChannel(color.r);
  const g = clampChannel(color.g);
  const b = clampChannel(color.b);
  const a = clampChannel(color.a);

  if (a === 255) {
    return `rgb(${r}, ${g}, ${b})`;
  }

  return `rgba(${r}, ${g}, ${b}, ${formatAlpha(a)})`;
}

export function rgbaToCssHsl(color: AverageColor) {
  const hsl = rgbaToHsl(color);

  if (hsl.a === 255) {
    return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }

  return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${formatAlpha(hsl.a)})`;
}

export function rgbaToHsl({ r, g, b, a }: AverageColor) {
  const red = clampChannel(r) / 255;
  const green = clampChannel(g) / 255;
  const blue = clampChannel(b) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation =
      lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

    if (max === red) {
      hue = (green - blue) / delta + (green < blue ? 6 : 0);
    } else if (max === green) {
      hue = (blue - red) / delta + 2;
    } else {
      hue = (red - green) / delta + 4;
    }

    hue *= 60;
  }

  return {
    h: Math.round(hue),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
    a: clampChannel(a),
  };
}

function clampChannel(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(Math.max(Math.round(value), 0), 255);
}

function formatAlpha(alpha: number) {
  return Number((clampChannel(alpha) / 255).toFixed(3)).toString();
}
