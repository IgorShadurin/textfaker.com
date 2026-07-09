"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  pngToWebpConverterSourceTypes,
  pngToWebpConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function PngToWebpConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "PNG images up to 50 MB. Transparent pixels stay on the WebP path without a JPEG matte.",
        acceptedSourceTypes: pngToWebpConverterSourceTypes,
        ariaLabel: "Select a PNG image to convert to WebP",
        emptyStateText:
          "Choose a PNG image to create a verified WebP output file.",
        fixedTargetMimeType: pngToWebpConverterTargetMimeType,
        privacyText:
          "PNG images are decoded, converted to WebP, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/webp output with a .webp filename from the selected PNG image.",
        resultDescription:
          "image/webp MIME, .webp extension, preserved dimensions, file size, filename, quality setting, transparency path, and Blob checks.",
        resultTitle: "WebP conversion result",
        selectButtonLabel: "Select PNG",
        selectHeading: "Choose a PNG image",
        supportedFormatsTitle: "PNG input and WebP output checks",
        toolName: "PNG to WebP Converter",
        toolSlug: "png-to-webp-converter",
        unsupportedFileMessage: "Choose a PNG image file.",
      }}
    />
  );
}
