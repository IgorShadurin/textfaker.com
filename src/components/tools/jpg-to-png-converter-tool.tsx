"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  jpgToPngConverterSourceTypes,
  jpgToPngConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function JpgToPngConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "JPG, JPEG, JFIF, PJPEG, and PJP images up to 50 MB.",
        acceptedSourceTypes: jpgToPngConverterSourceTypes,
        ariaLabel: "Select a JPG or JPEG image to convert to PNG",
        emptyStateText:
          "Choose a JPG or JPEG image to create a verified PNG output file.",
        fixedTargetMimeType: jpgToPngConverterTargetMimeType,
        privacyText:
          "JPG and JPEG images are decoded, converted to PNG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/png output with a .png filename from the selected JPG or JPEG image.",
        resultDescription:
          "image/png MIME, .png extension, preserved dimensions, file size, filename, and Blob checks.",
        resultTitle: "PNG conversion result",
        selectButtonLabel: "Select JPG",
        selectHeading: "Choose a JPG or JPEG image",
        supportedFormatsTitle: "JPG input and PNG output checks",
        toolName: "JPG to PNG Converter",
        toolSlug: "jpg-to-png-converter",
        unsupportedFileMessage:
          "Choose a JPG, JPEG, JFIF, PJPEG, or PJP image file.",
      }}
    />
  );
}
