export type ImageColorRgba = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type ImageColorHsl = {
  h: number;
  s: number;
  l: number;
  a: number;
};

export const imageColorPickerSupportedFileTypes: {
  extension: string;
  inputMimeTypes: string[];
  label: string;
}[] = [
  {
    extension: ".jpg",
    label: "JPEG image",
    inputMimeTypes: ["image/jpeg", "image/pjpeg"],
  },
  {
    extension: ".png",
    label: "PNG image",
    inputMimeTypes: ["image/png"],
  },
  {
    extension: ".webp",
    label: "WebP image",
    inputMimeTypes: ["image/webp"],
  },
  {
    extension: ".gif",
    label: "GIF image",
    inputMimeTypes: ["image/gif"],
  },
  {
    extension: ".bmp",
    label: "BMP image",
    inputMimeTypes: ["image/bmp", "image/x-ms-bmp"],
  },
  {
    extension: ".avif",
    label: "AVIF image",
    inputMimeTypes: ["image/avif"],
  },
];

type FileLike = {
  name: string;
  type?: string;
};

export function getImageColorPickerAcceptValue() {
  return imageColorPickerSupportedFileTypes
    .flatMap((fileType) => [fileType.extension, ...fileType.inputMimeTypes])
    .join(",");
}

export function detectImageColorPickerFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return imageColorPickerSupportedFileTypes.find(
    (fileType) =>
      lowerName.endsWith(fileType.extension) ||
      fileType.inputMimeTypes.some((mimeType) => mimeType === lowerType)
  );
}

export function clampImageCoordinate(value: number, maxExclusive: number) {
  if (!Number.isFinite(value) || maxExclusive <= 0) {
    return 0;
  }

  return Math.min(Math.max(Math.floor(value), 0), maxExclusive - 1);
}

export function rgbToHex({ r, g, b }: ImageColorRgba) {
  return `#${[r, g, b]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbaToHex8({ r, g, b, a }: ImageColorRgba) {
  return `#${[r, g, b, a]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function rgbaToCssRgb(color: ImageColorRgba) {
  const r = clampChannel(color.r);
  const g = clampChannel(color.g);
  const b = clampChannel(color.b);
  const a = clampChannel(color.a);

  if (a === 255) {
    return `rgb(${r}, ${g}, ${b})`;
  }

  return `rgba(${r}, ${g}, ${b}, ${formatAlpha(a)})`;
}

export function rgbaToHsl({ r, g, b, a }: ImageColorRgba): ImageColorHsl {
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

export function rgbaToCssHsl(color: ImageColorRgba) {
  const hsl = rgbaToHsl(color);

  if (hsl.a === 255) {
    return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
  }

  return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${formatAlpha(hsl.a)})`;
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
