import { AutoOrientImageTool } from "@/components/tools/auto-orient-image-tool";
import { AlphaChannelExtractorTool } from "@/components/tools/alpha-channel-extractor-tool";
import { AnimatedImageFrameCounterTool } from "@/components/tools/animated-image-frame-counter-tool";
import { AudioEditorTool } from "@/components/tools/audio-editor-tool";
import { AverageColorFinderTool } from "@/components/tools/average-color-finder-tool";
import { AvifToPngConverterTool } from "@/components/tools/avif-to-png-converter-tool";
import { BarcodeReaderFromImageTool } from "@/components/tools/barcode-reader-from-image-tool";
import { Base64ToImageDecoderTool } from "@/components/tools/base64-to-image-decoder-tool";
import { BrowserUtilityTool } from "@/components/tools/browser-utility-tool";
import { ColorPaletteGeneratorFromImageTool } from "@/components/tools/color-palette-generator-from-image-tool";
import { CmykVsRgbDetectorTool } from "@/components/tools/cmyk-vs-rgb-detector-tool";
import { DataMatrixReaderTool } from "@/components/tools/data-matrix-reader-tool";
import { DominantColorsExtractorTool } from "@/components/tools/dominant-colors-extractor-tool";
import { DpiPpiMetadataCheckerTool } from "@/components/tools/dpi-ppi-metadata-checker-tool";
import { EtsyDigitalPrintSizeCheckerTool } from "@/components/tools/etsy-digital-print-size-checker-tool";
import { EtsyListingImageCheckerTool } from "@/components/tools/etsy-listing-image-checker-tool";
import { ExifRemoverTool } from "@/components/tools/exif-remover-tool";
import { ExifViewerTool } from "@/components/tools/exif-viewer-tool";
import { FaviconAppIconPackGeneratorTool } from "@/components/tools/favicon-app-icon-pack-generator-tool";
import { FlipImageHorizontalVerticalTool } from "@/components/tools/flip-image-horizontal-vertical-tool";
import { GifWebpApngFrameExtractorTool } from "@/components/tools/gif-webp-apng-frame-extractor-tool";
import { GpsCoordinatesFromPhotoTool } from "@/components/tools/gps-coordinates-from-photo-tool";
import { GpsCoordinatesFromVideoTool } from "@/components/tools/gps-coordinates-from-video-tool";
import { GrayscaleConverterTool } from "@/components/tools/grayscale-converter-tool";
import { HeicToJpgConverterTool } from "@/components/tools/heic-to-jpg-converter-tool";
import { IccProfileViewerTool } from "@/components/tools/icc-profile-viewer-tool";
import { ImageColorPickerTool } from "@/components/tools/image-color-picker-tool";
import { ImageAspectRatioCalculatorTool } from "@/components/tools/image-aspect-ratio-calculator-tool";
import { ImageDimensionsCheckerTool } from "@/components/tools/image-dimensions-checker-tool";
import { ImageFormatConverterTool } from "@/components/tools/image-format-converter-tool";
import { ImageHashCompareTool } from "@/components/tools/image-hash-compare-tool";
import { ImageHistogramGeneratorCsvTool } from "@/components/tools/image-histogram-generator-csv-tool";
import { ImageToBase64EncoderTool } from "@/components/tools/image-to-base64-encoder-tool";
import { ImageToIcoConverterTool } from "@/components/tools/image-to-ico-converter-tool";
import { ImageTransparencyCheckerTool } from "@/components/tools/image-transparency-checker-tool";
import { ImageToVideoMakerTool } from "@/components/tools/image-to-video-maker-tool";
import { IdPhotoPrintSheetMakerTool } from "@/components/tools/id-photo-print-sheet-maker-tool";
import { InstagramCarouselPanoramaSplitterTool } from "@/components/tools/instagram-carousel-panorama-splitter-tool";
import { Instagram45FeedCropPreviewTool } from "@/components/tools/instagram-4-5-feed-crop-preview-tool";
import { InstagramGridSplitterTool } from "@/components/tools/instagram-grid-splitter-tool";
import { JpgToPngConverterTool } from "@/components/tools/jpg-to-png-converter-tool";
import { JpgToWebpConverterTool } from "@/components/tools/jpg-to-webp-converter-tool";
import { JpegQualitySliderCompressorTool } from "@/components/tools/jpeg-quality-slider-compressor-tool";
import { OpenGraphImageCheckerTool } from "@/components/tools/open-graph-image-checker-tool";
import { PassportPhotoSizeCheckerTool } from "@/components/tools/passport-photo-size-checker-tool";
import { PerceptualHashGeneratorTool } from "@/components/tools/perceptual-hash-generator-tool";
import { PhotoBorderMakerTool } from "@/components/tools/photo-border-maker-tool";
import { PhotoCollageMakerTool } from "@/components/tools/photo-collage-maker-tool";
import { PhotoContactSheetMakerTool } from "@/components/tools/photo-contact-sheet-maker-tool";
import { PixelByPixelImageDiffTool } from "@/components/tools/pixel-by-pixel-image-diff-tool";
import { PngToJpgConverterTool } from "@/components/tools/png-to-jpg-converter-tool";
import { PngToWebpConverterTool } from "@/components/tools/png-to-webp-converter-tool";
import { PngLosslessOptimizerTool } from "@/components/tools/png-lossless-optimizer-tool";
import { PrintBleedBorderCheckerTool } from "@/components/tools/print-bleed-border-checker-tool";
import { QrCodeDecoderFromImageTool } from "@/components/tools/qr-code-decoder-from-image-tool";
import { QrCodeGeneratorTool } from "@/components/tools/qr-code-generator-tool";
import { RemoveAlphaChannelTool } from "@/components/tools/remove-alpha-channel-tool";
import { RemoveCameraSerialModelFromPhotoTool } from "@/components/tools/remove-camera-serial-model-from-photo-tool";
import { RemoveGpsFromPhotoTool } from "@/components/tools/remove-gps-from-photo-tool";
import { RemoveGpsFromVideoTool } from "@/components/tools/remove-gps-from-video-tool";
import { RotateImage90180270Tool } from "@/components/tools/rotate-image-90-180-270-tool";
import { ScanBorderCropperTool } from "@/components/tools/scan-border-cropper-tool";
import { SocialImageSizeCheckerTool } from "@/components/tools/social-image-size-checker-tool";
import { SrtToVttConverterTool } from "@/components/tools/srt-to-vtt-converter-tool";
import { SvgColorExtractorReplacerTool } from "@/components/tools/svg-color-extractor-replacer-tool";
import { SvgMetadataRemoverTool } from "@/components/tools/svg-metadata-remover-tool";
import { SvgOptimizerTool } from "@/components/tools/svg-optimizer-tool";
import { TargetImageCompressorTool } from "@/components/tools/target-image-compressor-tool";
import { TextAnalysisTool } from "@/components/tools/text-analysis-tool";
import { TextToSlideImagesTool } from "@/components/tools/text-to-slide-images-tool";
import { ToolPage } from "@/components/tools/tool-page";
import { TransparentMarginTrimmerTool } from "@/components/tools/transparent-margin-trimmer-tool";
import { VerificationCheckerTool } from "@/components/tools/verification-checker-tool";
import { VisaPhotoFileSizeCheckerTool } from "@/components/tools/visa-photo-file-size-checker-tool";
import { WalletPhotoSheetMakerTool } from "@/components/tools/wallet-photo-sheet-maker-tool";
import { WebpToJpgConverterTool } from "@/components/tools/webp-to-jpg-converter-tool";
import { WebpToPngConverterTool } from "@/components/tools/webp-to-png-converter-tool";
import {
  getBrowserUtilityToolConfig,
  isBrowserUtilityToolSlug,
  isImageFormatUtilityToolSlug,
} from "@/lib/browser-utility-definitions";
import { isSocialImageSizeToolSlug } from "@/lib/social-image-size";
import { isTextToolSlug } from "@/lib/text-tool-config";
import {
  getToolBySlug,
  getToolPreviewImageUrl,
  getToolUrl,
  tools,
} from "@/lib/tools";
import { isVerificationToolSlug } from "@/lib/verification-checker";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return tools.map((tool) => ({
    slug: tool.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    return {
      title: "Tool Not Found",
    };
  }

  const url = getToolUrl(tool);
  const previewImage = tool.previewImage;
  const previewImageUrl = getToolPreviewImageUrl(tool);
  const imageMetadata =
    previewImage && previewImageUrl
      ? [
          {
            url: previewImageUrl,
            width: previewImage.width,
            height: previewImage.height,
            alt: previewImage.alt,
          },
        ]
      : undefined;

  return {
    title: tool.title,
    description: tool.description,
    keywords: tool.keywords,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: tool.title,
      description: tool.description,
      url,
      type: "website",
      siteName: "TextFaker",
      images: imageMetadata,
    },
    twitter: {
      card: "summary_large_image",
      title: tool.title,
      description: tool.description,
      images: previewImageUrl ? [previewImageUrl] : undefined,
    },
  };
}

export default async function ToolRoutePage({ params }: PageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    notFound();
  }

  if (tool.slug === "gps-coordinates-from-photo") {
    return (
      <ToolPage tool={tool}>
        <GpsCoordinatesFromPhotoTool />
      </ToolPage>
    );
  }

  if (tool.slug === "gps-coordinates-from-video") {
    return (
      <ToolPage tool={tool}>
        <GpsCoordinatesFromVideoTool />
      </ToolPage>
    );
  }

  if (tool.slug === "exif-viewer") {
    return (
      <ToolPage tool={tool}>
        <ExifViewerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "icc-profile-viewer") {
    return (
      <ToolPage tool={tool}>
        <IccProfileViewerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "dpi-ppi-metadata-checker") {
    return (
      <ToolPage tool={tool}>
        <DpiPpiMetadataCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "cmyk-vs-rgb-detector") {
    return (
      <ToolPage tool={tool}>
        <CmykVsRgbDetectorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "color-palette-generator-from-image") {
    return (
      <ToolPage tool={tool}>
        <ColorPaletteGeneratorFromImageTool />
      </ToolPage>
    );
  }

  if (tool.slug === "average-color-finder") {
    return (
      <ToolPage tool={tool}>
        <AverageColorFinderTool />
      </ToolPage>
    );
  }

  if (tool.slug === "dominant-colors-extractor") {
    return (
      <ToolPage tool={tool}>
        <DominantColorsExtractorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-color-picker") {
    return (
      <ToolPage tool={tool}>
        <ImageColorPickerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-histogram-generator-csv") {
    return (
      <ToolPage tool={tool}>
        <ImageHistogramGeneratorCsvTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-to-base64-encoder") {
    return (
      <ToolPage tool={tool}>
        <ImageToBase64EncoderTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-to-ico-converter") {
    return (
      <ToolPage tool={tool}>
        <ImageToIcoConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-format-converter") {
    return (
      <ToolPage tool={tool}>
        <ImageFormatConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "jpg-to-png-converter") {
    return (
      <ToolPage tool={tool}>
        <JpgToPngConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "jpg-to-webp-converter") {
    return (
      <ToolPage tool={tool}>
        <JpgToWebpConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "png-to-jpg-converter") {
    return (
      <ToolPage tool={tool}>
        <PngToJpgConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "png-to-webp-converter") {
    return (
      <ToolPage tool={tool}>
        <PngToWebpConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "webp-to-jpg-converter") {
    return (
      <ToolPage tool={tool}>
        <WebpToJpgConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "webp-to-png-converter") {
    return (
      <ToolPage tool={tool}>
        <WebpToPngConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "heic-to-jpg-converter") {
    return (
      <ToolPage tool={tool}>
        <HeicToJpgConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "avif-to-png-converter") {
    return (
      <ToolPage tool={tool}>
        <AvifToPngConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "favicon-app-icon-pack-generator") {
    return (
      <ToolPage tool={tool}>
        <FaviconAppIconPackGeneratorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "base64-to-image-decoder") {
    return (
      <ToolPage tool={tool}>
        <Base64ToImageDecoderTool />
      </ToolPage>
    );
  }

  if (tool.slug === "pixel-by-pixel-image-diff") {
    return (
      <ToolPage tool={tool}>
        <PixelByPixelImageDiffTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-transparency-checker") {
    return (
      <ToolPage tool={tool}>
        <ImageTransparencyCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-aspect-ratio-calculator") {
    return (
      <ToolPage tool={tool}>
        <ImageAspectRatioCalculatorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-dimensions-checker") {
    return (
      <ToolPage tool={tool}>
        <ImageDimensionsCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "passport-photo-size-checker") {
    return (
      <ToolPage tool={tool}>
        <PassportPhotoSizeCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "id-photo-print-sheet-maker") {
    return (
      <ToolPage tool={tool}>
        <IdPhotoPrintSheetMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "visa-photo-file-size-checker") {
    return (
      <ToolPage tool={tool}>
        <VisaPhotoFileSizeCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "animated-image-frame-counter") {
    return (
      <ToolPage tool={tool}>
        <AnimatedImageFrameCounterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "gif-webp-apng-frame-extractor") {
    return (
      <ToolPage tool={tool}>
        <GifWebpApngFrameExtractorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "qr-code-decoder-from-image") {
    return (
      <ToolPage tool={tool}>
        <QrCodeDecoderFromImageTool />
      </ToolPage>
    );
  }

  if (tool.slug === "barcode-reader-from-image") {
    return (
      <ToolPage tool={tool}>
        <BarcodeReaderFromImageTool />
      </ToolPage>
    );
  }

  if (tool.slug === "data-matrix-reader") {
    return (
      <ToolPage tool={tool}>
        <DataMatrixReaderTool />
      </ToolPage>
    );
  }

  if (tool.slug === "qr-code-generator") {
    return (
      <ToolPage tool={tool}>
        <QrCodeGeneratorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "image-to-video-maker") {
    return (
      <ToolPage tool={tool}>
        <ImageToVideoMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "instagram-carousel-panorama-splitter") {
    return (
      <ToolPage tool={tool}>
        <InstagramCarouselPanoramaSplitterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "instagram-4-5-feed-crop-preview") {
    return (
      <ToolPage tool={tool}>
        <Instagram45FeedCropPreviewTool />
      </ToolPage>
    );
  }

  if (tool.slug === "instagram-grid-splitter") {
    return (
      <ToolPage tool={tool}>
        <InstagramGridSplitterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "photo-border-maker") {
    return (
      <ToolPage tool={tool}>
        <PhotoBorderMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "print-bleed-border-checker") {
    return (
      <ToolPage tool={tool}>
        <PrintBleedBorderCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "scan-border-cropper") {
    return (
      <ToolPage tool={tool}>
        <ScanBorderCropperTool />
      </ToolPage>
    );
  }

  if (tool.slug === "transparent-margin-trimmer") {
    return (
      <ToolPage tool={tool}>
        <TransparentMarginTrimmerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "etsy-digital-print-size-checker") {
    return (
      <ToolPage tool={tool}>
        <EtsyDigitalPrintSizeCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "etsy-listing-image-checker") {
    return (
      <ToolPage tool={tool}>
        <EtsyListingImageCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "srt-to-vtt-converter") {
    return (
      <ToolPage tool={tool}>
        <SrtToVttConverterTool />
      </ToolPage>
    );
  }

  if (tool.slug === "photo-collage-maker") {
    return (
      <ToolPage tool={tool}>
        <PhotoCollageMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "photo-contact-sheet-maker") {
    return (
      <ToolPage tool={tool}>
        <PhotoContactSheetMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "perceptual-hash-generator") {
    return (
      <ToolPage tool={tool}>
        <PerceptualHashGeneratorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "ahash-dhash-phash-compare") {
    return (
      <ToolPage tool={tool}>
        <ImageHashCompareTool />
      </ToolPage>
    );
  }

  if (tool.slug === "alpha-channel-extractor") {
    return (
      <ToolPage tool={tool}>
        <AlphaChannelExtractorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "remove-alpha-channel") {
    return (
      <ToolPage tool={tool}>
        <RemoveAlphaChannelTool />
      </ToolPage>
    );
  }

  if (tool.slug === "png-lossless-optimizer") {
    return (
      <ToolPage tool={tool}>
        <PngLosslessOptimizerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "jpeg-quality-slider-compressor") {
    return (
      <ToolPage tool={tool}>
        <JpegQualitySliderCompressorTool />
      </ToolPage>
    );
  }

  if (tool.slug === "svg-optimizer") {
    return (
      <ToolPage tool={tool}>
        <SvgOptimizerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "svg-color-extractor-replacer") {
    return (
      <ToolPage tool={tool}>
        <SvgColorExtractorReplacerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "svg-metadata-remover") {
    return (
      <ToolPage tool={tool}>
        <SvgMetadataRemoverTool />
      </ToolPage>
    );
  }

  if (tool.slug === "rotate-image-90-180-270") {
    return (
      <ToolPage tool={tool}>
        <RotateImage90180270Tool />
      </ToolPage>
    );
  }

  if (tool.slug === "flip-image-horizontal-vertical") {
    return (
      <ToolPage tool={tool}>
        <FlipImageHorizontalVerticalTool />
      </ToolPage>
    );
  }

  if (tool.slug === "auto-orient-image") {
    return (
      <ToolPage tool={tool}>
        <AutoOrientImageTool />
      </ToolPage>
    );
  }

  if (tool.slug === "grayscale-converter") {
    return (
      <ToolPage tool={tool}>
        <GrayscaleConverterTool />
      </ToolPage>
    );
  }

  if (isSocialImageSizeToolSlug(tool.slug)) {
    return (
      <ToolPage tool={tool}>
        <SocialImageSizeCheckerTool platformSlug={tool.slug} />
      </ToolPage>
    );
  }

  if (tool.slug === "open-graph-image-checker") {
    return (
      <ToolPage tool={tool}>
        <OpenGraphImageCheckerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "compress-image-to-50kb") {
    return (
      <ToolPage tool={tool}>
        <TargetImageCompressorTool
          targetKb={50}
          toolName="Compress Image to 50KB"
          toolSlug="compress-image-to-50kb"
        />
      </ToolPage>
    );
  }

  if (tool.slug === "compress-image-to-100kb") {
    return (
      <ToolPage tool={tool}>
        <TargetImageCompressorTool
          targetKb={100}
          toolName="Compress Image to 100KB"
          toolSlug="compress-image-to-100kb"
        />
      </ToolPage>
    );
  }

  if (tool.slug === "exif-remover") {
    return (
      <ToolPage tool={tool}>
        <ExifRemoverTool />
      </ToolPage>
    );
  }

  if (tool.slug === "remove-camera-serial-model-from-photo") {
    return (
      <ToolPage tool={tool}>
        <RemoveCameraSerialModelFromPhotoTool />
      </ToolPage>
    );
  }

  if (tool.slug === "remove-gps-from-photo") {
    return (
      <ToolPage tool={tool}>
        <RemoveGpsFromPhotoTool />
      </ToolPage>
    );
  }

  if (tool.slug === "remove-gps-from-video") {
    return (
      <ToolPage tool={tool}>
        <RemoveGpsFromVideoTool />
      </ToolPage>
    );
  }

  if (tool.slug === "wallet-photo-sheet-maker") {
    return (
      <ToolPage tool={tool}>
        <WalletPhotoSheetMakerTool />
      </ToolPage>
    );
  }

  if (tool.slug === "text-to-slide-images") {
    return (
      <ToolPage tool={tool}>
        <TextToSlideImagesTool />
      </ToolPage>
    );
  }

  if (tool.slug === "audio-trimmer") {
    return (
      <ToolPage tool={tool}>
        <AudioEditorTool mode="trim" />
      </ToolPage>
    );
  }

  if (tool.slug === "silence-trimmer") {
    return (
      <ToolPage tool={tool}>
        <AudioEditorTool mode="silence" />
      </ToolPage>
    );
  }

  if (tool.slug === "audio-volume-booster") {
    return (
      <ToolPage tool={tool}>
        <AudioEditorTool mode="volume" />
      </ToolPage>
    );
  }

  if (tool.slug === "audio-loudness-normalizer") {
    return (
      <ToolPage tool={tool}>
        <AudioEditorTool mode="normalize" />
      </ToolPage>
    );
  }

  if (isVerificationToolSlug(tool.slug)) {
    return (
      <ToolPage tool={tool}>
        <VerificationCheckerTool toolSlug={tool.slug} />
      </ToolPage>
    );
  }

  if (isTextToolSlug(tool.slug)) {
    return (
      <ToolPage tool={tool}>
        <TextAnalysisTool toolSlug={tool.slug} />
      </ToolPage>
    );
  }

  if (isImageFormatUtilityToolSlug(tool.slug)) {
    const config = getBrowserUtilityToolConfig(tool.slug);
    return (
      <ToolPage tool={tool}>
        <ImageFormatConverterTool
          config={{
            acceptedSourceText: config?.fileText,
            acceptedSourceTypes: config?.sourceTypes,
            fixedTargetMimeType: config?.fixedTargetMimeType,
            privacyText:
              "The source image is decoded, converted, validated, and downloaded locally in your browser.",
            resultTitle: `${tool.name} result`,
            selectHeading: `Choose ${tool.name.replace(
              / Converter$| Extractor$/g,
              ""
            )} input`,
            toolName: tool.name,
            toolSlug: tool.slug,
            unsupportedFileMessage: `Choose a supported input file for ${tool.name}.`,
          }}
        />
      </ToolPage>
    );
  }

  if (isBrowserUtilityToolSlug(tool.slug)) {
    return (
      <ToolPage tool={tool}>
        <BrowserUtilityTool toolSlug={tool.slug} />
      </ToolPage>
    );
  }

  notFound();
}
