"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  avifToPngConverterSourceTypes,
  avifToPngConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function AvifToPngConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "AVIF images up to 50 MB. Transparent pixels stay transparent in the PNG output when the browser can decode the AVIF source.",
        acceptedSourceTypes: avifToPngConverterSourceTypes,
        ariaLabel: "Select an AVIF image to convert to PNG",
        emptyStateText:
          "Choose an AVIF image to create a verified PNG output file.",
        fixedTargetMimeType: avifToPngConverterTargetMimeType,
        privacyText:
          "AVIF images are decoded, converted to PNG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/png output with a .png filename from the selected AVIF image.",
        resultDescription:
          "image/png MIME, .png extension, preserved dimensions, file size, filename, alpha-preserving PNG output, and Blob checks.",
        resultTitle: "PNG conversion result",
        selectButtonLabel: "Select AVIF",
        selectHeading: "Choose an AVIF image",
        supportedFormatsTitle: "AVIF input and PNG output checks",
        toolName: "AVIF to PNG Converter",
        toolSlug: "avif-to-png-converter",
        unsupportedFileMessage: "Choose an AVIF image file.",
      }}
    />
  );
}
