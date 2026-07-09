"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  pngToJpgConverterSourceTypes,
  pngToJpgConverterTargetMimeType,
} from "@/lib/image-format-converter";

export function PngToJpgConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "PNG images up to 50 MB. Transparent pixels are flattened over the selected JPEG matte color.",
        acceptedSourceTypes: pngToJpgConverterSourceTypes,
        ariaLabel: "Select a PNG image to convert to JPG",
        emptyStateText:
          "Choose a PNG image to create a verified JPG output file.",
        fixedTargetMimeType: pngToJpgConverterTargetMimeType,
        privacyText:
          "PNG images are decoded, flattened to the selected matte when needed, converted to JPG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/jpeg output with a .jpg filename from the selected PNG image.",
        resultDescription:
          "image/jpeg MIME, .jpg extension, preserved dimensions, file size, filename, matte color, and Blob checks.",
        resultTitle: "JPG conversion result",
        selectButtonLabel: "Select PNG",
        selectHeading: "Choose a PNG image",
        supportedFormatsTitle: "PNG input and JPG output checks",
        toolName: "PNG to JPG Converter",
        toolSlug: "png-to-jpg-converter",
        unsupportedFileMessage: "Choose a PNG image file.",
      }}
    />
  );
}
