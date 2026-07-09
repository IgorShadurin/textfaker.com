"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  jpgToWebpConverterSourceTypes,
  jpgToWebpConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function JpgToWebpConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "JPG, JPEG, JFIF, PJPEG, and PJP images up to 50 MB. WebP quality is adjustable before export.",
        acceptedSourceTypes: jpgToWebpConverterSourceTypes,
        ariaLabel: "Select a JPG or JPEG image to convert to WebP",
        emptyStateText:
          "Choose a JPG or JPEG image to create a verified WebP output file.",
        fixedTargetMimeType: jpgToWebpConverterTargetMimeType,
        privacyText:
          "JPG and JPEG images are decoded, converted to WebP, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/webp output with a .webp filename from the selected JPG or JPEG image.",
        resultDescription:
          "image/webp MIME, .webp extension, preserved dimensions, file size, filename, quality setting, and Blob checks.",
        resultTitle: "WebP conversion result",
        selectButtonLabel: "Select JPG",
        selectHeading: "Choose a JPG or JPEG image",
        supportedFormatsTitle: "JPG input and WebP output checks",
        toolName: "JPG to WebP Converter",
        toolSlug: "jpg-to-webp-converter",
        unsupportedFileMessage:
          "Choose a JPG, JPEG, JFIF, PJPEG, or PJP image file.",
      }}
    />
  );
}
