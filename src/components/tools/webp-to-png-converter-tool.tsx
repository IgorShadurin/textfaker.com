"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  webpToPngConverterSourceTypes,
  webpToPngConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function WebpToPngConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "WebP images up to 50 MB. Transparent pixels stay transparent in the PNG output without a JPEG matte.",
        acceptedSourceTypes: webpToPngConverterSourceTypes,
        ariaLabel: "Select a WebP image to convert to PNG",
        emptyStateText:
          "Choose a WebP image to create a verified PNG output file.",
        fixedTargetMimeType: webpToPngConverterTargetMimeType,
        privacyText:
          "WebP images are decoded, converted to PNG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/png output with a .png filename from the selected WebP image.",
        resultDescription:
          "image/png MIME, .png extension, preserved dimensions, file size, filename, alpha-preserving PNG output, and Blob checks.",
        resultTitle: "PNG conversion result",
        selectButtonLabel: "Select WebP",
        selectHeading: "Choose a WebP image",
        supportedFormatsTitle: "WebP input and PNG output checks",
        toolName: "WebP to PNG Converter",
        toolSlug: "webp-to-png-converter",
        unsupportedFileMessage: "Choose a WebP image file.",
      }}
    />
  );
}
