import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPaletteCss,
  buildPaletteJson,
  extractPaletteFromPixels,
  formatHsl,
  formatRgb,
  getColorPaletteAcceptValue,
  isSupportedColorPaletteImage,
  rgbToHex,
  rgbToHsl,
} from "./color-palette-generator";

test("Color Palette Generator accepts browser-decodable image inputs", () => {
  const acceptValue = getColorPaletteAcceptValue();

  assert.match(acceptValue, /\.jpg/);
  assert.match(acceptValue, /image\/png/);
  assert.equal(
    isSupportedColorPaletteImage({ name: "moodboard.webp", type: "" } as File),
    true
  );
  assert.equal(
    isSupportedColorPaletteImage({
      name: "notes.txt",
      type: "text/plain",
    } as File),
    false
  );
});

test("formats RGB colors as uppercase HEX, RGB, and HSL", () => {
  const color = { r: 64, g: 128, b: 255 };
  const hsl = rgbToHsl(color);

  assert.equal(rgbToHex(color), "#4080FF");
  assert.equal(formatRgb(color), "rgb(64, 128, 255)");
  assert.deepEqual(hsl, { h: 220, s: 100, l: 63 });
  assert.equal(formatHsl(hsl), "hsl(220, 100%, 63%)");
});

test("extracts distinct dominant colors and ignores transparent pixels", () => {
  const pixels = new Uint8ClampedArray([
    255, 0, 0, 255, 250, 8, 8, 255, 0, 128, 0, 255, 0, 130, 4, 255, 0, 0, 255,
    0, 0, 0, 255, 0,
  ]);

  const colors = extractPaletteFromPixels(pixels, {
    colorCount: 3,
    ignoreLowSaturation: false,
    ignoreNearBlack: false,
    ignoreNearWhite: false,
  });

  assert.equal(colors.length, 2);
  assert.ok(colors.some((color) => color.hex.startsWith("#FD04")));
  assert.ok(colors.some((color) => color.hex.startsWith("#0081")));
});

test("can filter low-saturation and near-white image colors", () => {
  const pixels = new Uint8ClampedArray([
    250, 250, 250, 255, 128, 128, 128, 255, 12, 80, 170, 255, 14, 82, 172, 255,
  ]);

  const colors = extractPaletteFromPixels(pixels, {
    colorCount: 4,
    ignoreLowSaturation: true,
    ignoreNearBlack: false,
    ignoreNearWhite: true,
  });

  assert.equal(colors.length, 1);
  assert.equal(colors[0]?.hex, "#0D51AB");
});

test("exports palette CSS variables and JSON", () => {
  const colors = extractPaletteFromPixels(
    new Uint8ClampedArray([20, 40, 60, 255, 200, 160, 20, 255]),
    {
      colorCount: 2,
      ignoreLowSaturation: false,
      ignoreNearBlack: false,
      ignoreNearWhite: false,
    }
  );

  assert.match(buildPaletteCss(colors), /--palette-1: #[0-9A-F]{6};/);
  const parsed = JSON.parse(buildPaletteJson(colors)) as Array<{
    name: string;
    hex: string;
  }>;
  assert.equal(parsed[0]?.name, "palette-1");
  assert.match(parsed[0]?.hex ?? "", /^#[0-9A-F]{6}$/);
});
