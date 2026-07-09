"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  webpToJpgConverterSourceTypes,
  webpToJpgConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function WebpToJpgConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "WebP images up to 50 MB. Transparent pixels are flattened over the selected JPEG matte color because JPG has no alpha channel.",
        acceptedSourceTypes: webpToJpgConverterSourceTypes,
        ariaLabel: "Select a WebP image to convert to JPG",
        emptyStateText:
          "Choose a WebP image to create a verified JPG output file.",
        fixedTargetMimeType: webpToJpgConverterTargetMimeType,
        privacyText:
          "WebP images are decoded, flattened to the selected matte when needed, converted to JPG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/jpeg output with a .jpg filename from the selected WebP image.",
        resultDescription:
          "image/jpeg MIME, .jpg extension, preserved dimensions, file size, filename, quality setting, matte color, and Blob checks.",
        resultTitle: "JPG conversion result",
        selectButtonLabel: "Select WebP",
        selectHeading: "Choose a WebP image",
        supportedFormatsTitle: "WebP input and JPG output checks",
        toolName: "WebP to JPG Converter",
        toolSlug: "webp-to-jpg-converter",
        unsupportedFileMessage: "Choose a WebP image file.",
      }}
    />
  );
}
