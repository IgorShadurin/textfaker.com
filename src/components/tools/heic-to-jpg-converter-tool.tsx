"use client";

import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import {
  heicToJpgConverterSourceTypes,
  heicToJpgConverterTargetMimeType,
} from "@/lib/image-format-converter";

type HeicDecodedImage = {
  height: number;
  previewUrl?: string;
  source: CanvasImageSource;
  width: number;
};

export function HeicToJpgConverterTool() {
  return (
    <ImageFormatConverterTool
      config={{
        acceptedSourceText:
          "HEIC and HEIF images up to 50 MB, including .heic, .heif, image/heic, image/heif, and sequence MIME inputs. JPEG has no alpha channel, so transparent pixels are flattened over the selected matte color.",
        acceptedSourceTypes: heicToJpgConverterSourceTypes,
        ariaLabel: "Select a HEIC or HEIF image to convert to JPG",
        emptyStateText:
          "Choose a HEIC or HEIF image to create a verified JPG output file.",
        fixedTargetMimeType: heicToJpgConverterTargetMimeType,
        privacyText:
          "HEIC and HEIF images are decoded with heic2any, flattened to the selected matte when needed, converted to JPG, validated, previewed, and downloaded locally in your browser.",
        readyText: () =>
          "Create an image/jpeg output with a .jpg filename from the selected HEIC or HEIF image.",
        resultDescription:
          "image/jpeg MIME, .jpg extension, preserved dimensions, file size, filename, quality setting, matte color, and Blob checks.",
        resultTitle: "JPG conversion result",
        selectButtonLabel: "Select HEIC",
        selectHeading: "Choose a HEIC or HEIF image",
        selectedPreviewUrlFactory: createHeicPreview,
        sourceDecoder: decodeHeicImage,
        supportedFormatsTitle: "HEIC input and JPG output checks",
        toolName: "HEIC to JPG Converter",
        toolSlug: "heic-to-jpg-converter",
        unsupportedFileMessage:
          "Choose a HEIC or HEIF image file with a .heic or .heif extension or image/heic or image/heif MIME type.",
      }}
    />
  );
}

async function decodeHeicImage(
  file: File,
  quality: number
): Promise<HeicDecodedImage> {
  const previewBlob = await convertHeicToJpegBlob(file, quality);
  const previewUrl = URL.createObjectURL(previewBlob);

  try {
    if ("createImageBitmap" in window) {
      const bitmap = await createImageBitmap(previewBlob);
      return {
        height: bitmap.height,
        previewUrl,
        source: bitmap,
        width: bitmap.width,
      };
    }

    const image = await loadImageElement(previewUrl);
    return {
      height: image.naturalHeight,
      previewUrl,
      source: image,
      width: image.naturalWidth,
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}

async function createHeicPreview(file: File) {
  const previewBlob = await convertHeicToJpegBlob(file, 0.86);

  return {
    notice: "HEIC preview converted locally in your browser.",
    url: URL.createObjectURL(previewBlob),
  };
}

async function convertHeicToJpegBlob(file: File, quality: number) {
  const { default: heic2any } = await import("heic2any");
  const converted = await heic2any({
    blob: file,
    quality,
    toType: "image/jpeg",
  });
  const blob = Array.isArray(converted) ? converted[0] : converted;

  if (!blob || blob.size === 0) {
    throw new Error("heic2any returned an empty decoded image.");
  }

  return blob;
}

function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("This HEIC image could not be decoded in the browser."));
    image.src = src;
  });
}
