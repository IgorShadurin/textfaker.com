export type ToolRepairRecommendation = {
  description: string;
  href: string;
  label: string;
  slug: string;
};

function tool(
  slug: string,
  label: string,
  description: string
): ToolRepairRecommendation {
  return {
    description,
    href: `/tools/${slug}`,
    label,
    slug,
  };
}

export const commonToolRepairRecommendations = {
  addPaddingToImage: tool(
    "add-padding-to-image",
    "Add Padding to Image",
    "Add a border or canvas padding without stretching the original image."
  ),
  alphaChannelExtractor: tool(
    "alpha-channel-extractor",
    "Alpha Channel Extractor",
    "Export the transparency mask so you can inspect the alpha channel separately."
  ),
  avifToJpgConverter: tool(
    "avif-to-jpg-converter",
    "AVIF to JPG Converter",
    "Convert AVIF to a broadly supported JPG download."
  ),
  bmpToPngConverter: tool(
    "bmp-to-png-converter",
    "BMP to PNG Converter",
    "Convert a BMP image to a browser-friendly PNG download."
  ),
  cropImageByPixels: tool(
    "crop-image-by-pixels",
    "Crop Image by Pixels",
    "Crop to exact pixel coordinates or a target visible rectangle."
  ),
  gifToPngFirstFrameConverter: tool(
    "gif-to-png-first-frame-converter",
    "GIF to PNG First Frame Converter",
    "Export the first GIF frame as a static PNG preview."
  ),
  gifWebpApngFrameExtractor: tool(
    "gif-webp-apng-frame-extractor",
    "GIF WebP APNG Frame Extractor",
    "Extract animation frames as separate local image files."
  ),
  jpegQualitySliderCompressor: tool(
    "jpeg-quality-slider-compressor",
    "JPEG Quality Slider Compressor",
    "Recompress JPG, PNG, or WebP into a smaller JPEG copy."
  ),
  pngToJpgConverter: tool(
    "png-to-jpg-converter",
    "PNG to JPG Converter",
    "Convert a PNG image to a verified JPG download."
  ),
  removeAlphaChannel: tool(
    "remove-alpha-channel",
    "Remove Alpha Channel",
    "Flatten transparency onto an opaque background and export a new image."
  ),
  resizeImageByPixels: tool(
    "resize-image-by-pixels",
    "Resize Image by Pixels",
    "Export a local copy at an exact pixel width and height."
  ),
  transparentMarginTrimmer: tool(
    "transparent-margin-trimmer",
    "Transparent Margin Trimmer",
    "Crop away empty transparent edges around the visible subject."
  ),
  webpToJpgConverter: tool(
    "webp-to-jpg-converter",
    "WebP to JPG Converter",
    "Convert WebP to a broadly supported JPG download."
  ),
} satisfies Record<string, ToolRepairRecommendation>;

export function uniqueToolRepairRecommendations(
  recommendations: ToolRepairRecommendation[],
  limit = 4
) {
  const seen = new Set<string>();
  const unique: ToolRepairRecommendation[] = [];

  for (const recommendation of recommendations) {
    if (seen.has(recommendation.slug)) continue;
    seen.add(recommendation.slug);
    unique.push(recommendation);
    if (unique.length >= limit) break;
  }

  return unique;
}
