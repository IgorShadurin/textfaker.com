export type RgbColor = {
  r: number;
  g: number;
  b: number;
};

export type HslColor = {
  h: number;
  s: number;
  l: number;
};

export type PaletteColor = RgbColor & {
  hex: string;
  hsl: HslColor;
  hslText: string;
  rgbText: string;
  population: number;
};

export type PaletteOptions = {
  colorCount: number;
  ignoreNearWhite: boolean;
  ignoreNearBlack: boolean;
  ignoreLowSaturation: boolean;
};

type QuantizedColor = RgbColor & {
  count: number;
};

const alphaThreshold = 32;
const nearWhiteThreshold = 244;
const nearBlackThreshold = 18;
const lowSaturationThreshold = 0.08;
const maxKMeansIterations = 10;

export const colorPaletteSupportedFileTypes = [
  {
    extension: ".jpg",
    mimeTypes: ["image/jpeg"],
  },
  {
    extension: ".jpeg",
    mimeTypes: ["image/jpeg"],
  },
  {
    extension: ".png",
    mimeTypes: ["image/png"],
  },
  {
    extension: ".webp",
    mimeTypes: ["image/webp"],
  },
  {
    extension: ".gif",
    mimeTypes: ["image/gif"],
  },
  {
    extension: ".bmp",
    mimeTypes: ["image/bmp"],
  },
  {
    extension: ".avif",
    mimeTypes: ["image/avif"],
  },
];

const supportedByExtension = new Set(
  colorPaletteSupportedFileTypes.map((type) => type.extension)
);

const supportedByMimeType = new Set(
  colorPaletteSupportedFileTypes.flatMap((type) =>
    type.mimeTypes.map((mimeType) => mimeType.toLowerCase())
  )
);

export function getColorPaletteAcceptValue() {
  return [
    ...new Set([
      ...colorPaletteSupportedFileTypes.map((type) => type.extension),
      ...colorPaletteSupportedFileTypes.flatMap((type) => type.mimeTypes),
    ]),
  ].join(",");
}

export function isSupportedColorPaletteImage(
  file: Pick<File, "name" | "type">
) {
  const extension = getFileExtension(file.name);
  return (
    supportedByExtension.has(extension) ||
    supportedByMimeType.has(file.type.toLowerCase())
  );
}

export function rgbToHex({ r, g, b }: RgbColor) {
  return `#${[r, g, b]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const red = clampChannel(r) / 255;
  const green = clampChannel(g) / 255;
  const blue = clampChannel(b) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) {
    return { h: 0, s: 0, l: Math.round(lightness * 100) };
  }

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;

  if (max === red) {
    hue = 60 * (((green - blue) / delta) % 6);
  } else if (max === green) {
    hue = 60 * ((blue - red) / delta + 2);
  } else {
    hue = 60 * ((red - green) / delta + 4);
  }

  return {
    h: Math.round((hue + 360) % 360),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
  };
}

export function formatRgb(color: RgbColor) {
  return `rgb(${clampChannel(color.r)}, ${clampChannel(
    color.g
  )}, ${clampChannel(color.b)})`;
}

export function formatHsl({ h, s, l }: HslColor) {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function extractPaletteFromPixels(
  pixels: Uint8ClampedArray,
  options: PaletteOptions
): PaletteColor[] {
  const quantizedColors = collectQuantizedColors(pixels, options);
  if (quantizedColors.length === 0) return [];

  const colorCount = Math.max(2, Math.min(12, Math.floor(options.colorCount)));
  const clusters = runKMeans(
    quantizedColors,
    Math.min(colorCount, quantizedColors.length)
  );

  return clusters
    .map((cluster) => toPaletteColor(cluster))
    .sort((a, b) => b.population - a.population)
    .filter(
      (color, index, colors) =>
        colors.findIndex(
          (candidate) => colorDistance(candidate, color) < 26
        ) === index
    )
    .slice(0, colorCount);
}

export function buildPaletteCss(colors: PaletteColor[]) {
  return [
    ":root {",
    ...colors.map((color, index) => `  --palette-${index + 1}: ${color.hex};`),
    "}",
  ].join("\n");
}

export function buildPaletteJson(colors: PaletteColor[]) {
  return JSON.stringify(
    colors.map((color, index) => ({
      name: `palette-${index + 1}`,
      hex: color.hex,
      rgb: { r: color.r, g: color.g, b: color.b },
      hsl: color.hsl,
    })),
    null,
    2
  );
}

function collectQuantizedColors(
  pixels: Uint8ClampedArray,
  options: PaletteOptions
) {
  const buckets = new Map<string, QuantizedColor>();

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] ?? 255;
    if (alpha < alphaThreshold) continue;

    const color = {
      r: pixels[index] ?? 0,
      g: pixels[index + 1] ?? 0,
      b: pixels[index + 2] ?? 0,
    };

    if (shouldIgnoreColor(color, options)) continue;

    const key = `${color.r >> 4},${color.g >> 4},${color.b >> 4}`;
    const current = buckets.get(key);

    if (current) {
      current.r += color.r;
      current.g += color.g;
      current.b += color.b;
      current.count += 1;
    } else {
      buckets.set(key, { ...color, count: 1 });
    }
  }

  return Array.from(buckets.values())
    .map((color) => ({
      r: Math.round(color.r / color.count),
      g: Math.round(color.g / color.count),
      b: Math.round(color.b / color.count),
      count: color.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 512);
}

function shouldIgnoreColor(color: RgbColor, options: PaletteOptions) {
  const max = Math.max(color.r, color.g, color.b);
  const min = Math.min(color.r, color.g, color.b);
  const hsl = rgbToHsl(color);

  return (
    (options.ignoreNearWhite && min >= nearWhiteThreshold) ||
    (options.ignoreNearBlack && max <= nearBlackThreshold) ||
    (options.ignoreLowSaturation && hsl.s / 100 <= lowSaturationThreshold)
  );
}

function runKMeans(colors: QuantizedColor[], clusterCount: number) {
  let centers = chooseInitialCenters(colors, clusterCount);

  for (let iteration = 0; iteration < maxKMeansIterations; iteration += 1) {
    const assigned = centers.map(() => ({
      r: 0,
      g: 0,
      b: 0,
      count: 0,
    }));

    for (const color of colors) {
      const nearestIndex = findNearestCenter(color, centers);
      const cluster = assigned[nearestIndex];
      if (!cluster) continue;

      cluster.r += color.r * color.count;
      cluster.g += color.g * color.count;
      cluster.b += color.b * color.count;
      cluster.count += color.count;
    }

    centers = assigned.map((cluster, index) =>
      cluster.count > 0
        ? {
            r: Math.round(cluster.r / cluster.count),
            g: Math.round(cluster.g / cluster.count),
            b: Math.round(cluster.b / cluster.count),
            count: cluster.count,
          }
        : centers[index]!
    );
  }

  return centers.filter((center) => center.count > 0);
}

function chooseInitialCenters(colors: QuantizedColor[], clusterCount: number) {
  const centers: QuantizedColor[] = [];

  for (const color of colors) {
    if (
      centers.length === 0 ||
      centers.every((center) => colorDistance(center, color) > 42)
    ) {
      centers.push({ ...color });
    }

    if (centers.length === clusterCount) break;
  }

  for (const color of colors) {
    if (centers.length === clusterCount) break;
    if (!centers.includes(color)) centers.push({ ...color });
  }

  return centers;
}

function findNearestCenter(color: RgbColor, centers: RgbColor[]) {
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  centers.forEach((center, index) => {
    const distance = colorDistance(color, center);
    if (distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  });

  return nearestIndex;
}

function toPaletteColor(color: QuantizedColor): PaletteColor {
  const rgb = {
    r: clampChannel(color.r),
    g: clampChannel(color.g),
    b: clampChannel(color.b),
  };
  const hsl = rgbToHsl(rgb);

  return {
    ...rgb,
    hex: rgbToHex(rgb),
    hsl,
    hslText: formatHsl(hsl),
    rgbText: formatRgb(rgb),
    population: color.count,
  };
}

function colorDistance(a: RgbColor, b: RgbColor) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

function clampChannel(channel: number) {
  return Math.max(0, Math.min(255, Math.round(channel)));
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}
