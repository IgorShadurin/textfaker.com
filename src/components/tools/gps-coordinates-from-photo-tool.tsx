"use client";

import { Button } from "@/components/ui/button";
import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileWarning,
  Globe2,
  Image as ImageIcon,
  Loader2,
  Map,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  UploadCloud,
} from "lucide-react";
import Image from "next/image";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ExpandedTags } from "exifreader";

type GpsResult = {
  latitude: number;
  longitude: number;
  altitude?: number;
  camera?: string;
  capturedAt?: string;
  mapDatum?: string;
};

type ToolState = "idle" | "reading" | "found" | "missing" | "error" | "locked";

type ExifOutput = {
  Make?: string;
  Model?: string;
  DateTimeOriginal?: Date | string;
  CreateDate?: Date | string;
  GPSAltitude?: number;
  GPSMapDatum?: string;
};

type ParsedImageMetadata = {
  gps?: {
    latitude?: number;
    longitude?: number;
  };
  metadata?: ExifOutput;
  scannedBytes: number;
  wasTruncated: boolean;
};

const metadataScanBytes = 64 * 1024 * 1024;
const acceptedImageTypes = [
  "image/avif",
  "image/heic",
  "image/heif",
  "image/jpeg",
  "image/jxl",
  "image/png",
  "image/tiff",
  "image/webp",
  "image/x-adobe-dng",
  ".avif",
  ".dng",
  ".heic",
  ".heif",
  ".jfif",
  ".jpeg",
  ".jpg",
  ".jxl",
  ".png",
  ".tif",
  ".tiff",
  ".webp",
].join(",");
const supportedImageExtensions =
  /\.(avif|dng|heic|heif|jfif|jpe?g|jxl|png|tiff?|webp)$/i;
const toolSlug = "gps-coordinates-from-photo";

function isHeicFile(file: File) {
  const type = file.type.toLowerCase();

  return (
    /\.(heic|heif)$/i.test(file.name) ||
    type === "image/heic" ||
    type === "image/heif" ||
    type === "image/heic-sequence" ||
    type === "image/heif-sequence"
  );
}

function shouldPreferExifReader(file: File) {
  const type = file.type.toLowerCase();

  return (
    isHeicFile(file) ||
    /\.(dng|jxl)$/i.test(file.name) ||
    type === "image/jxl" ||
    type === "image/x-adobe-dng"
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatCoordinate(value: number) {
  return value.toFixed(7);
}

function toDms(value: number, axis: "latitude" | "longitude") {
  const direction =
    axis === "latitude" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  const absolute = Math.abs(value);
  const degrees = Math.floor(absolute);
  const minutesFloat = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = (minutesFloat - minutes) * 60;

  return `${degrees}° ${minutes}' ${seconds.toFixed(2)}" ${direction}`;
}

function formatDate(value?: Date | string) {
  if (!value) {
    return undefined;
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getExifReaderTagDescription(tags: ExpandedTags, tagName: string) {
  const exifTags = tags.exif as
    | Record<string, { description?: unknown; value?: unknown }>
    | undefined;
  const tag = exifTags?.[tagName];

  if (!tag) {
    return undefined;
  }

  if (
    typeof tag.description === "string" ||
    typeof tag.description === "number"
  ) {
    return String(tag.description);
  }

  if (Array.isArray(tag.value)) {
    return tag.value.map(String).join(" ").trim() || undefined;
  }

  if (typeof tag.value === "string" || typeof tag.value === "number") {
    return String(tag.value);
  }

  return undefined;
}

function toFiniteNumber(value: unknown) {
  const numberValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
      ? Number(value)
      : undefined;

  return typeof numberValue === "number" && Number.isFinite(numberValue)
    ? numberValue
    : undefined;
}

function hasGpsCoordinates(gps: ParsedImageMetadata["gps"] | undefined) {
  return (
    typeof gps?.latitude === "number" &&
    Number.isFinite(gps.latitude) &&
    typeof gps.longitude === "number" &&
    Number.isFinite(gps.longitude)
  );
}

function createMetadataSource(file: File) {
  if (file.size > metadataScanBytes) {
    return {
      blob: file.slice(0, metadataScanBytes, file.type),
      scannedBytes: metadataScanBytes,
      wasTruncated: true,
    };
  }

  return {
    blob: file,
    scannedBytes: file.size,
    wasTruncated: false,
  };
}

async function readWithExifReader(
  blob: Blob,
  scanInfo: Pick<ParsedImageMetadata, "scannedBytes" | "wasTruncated">
): Promise<ParsedImageMetadata> {
  const ExifReaderModule = await import("exifreader");
  const loadExifReader =
    (
      ExifReaderModule as typeof ExifReaderModule & {
        default?: { load: typeof ExifReaderModule.load };
      }
    ).default?.load ?? ExifReaderModule.load;
  const tags = await loadExifReader(blob as File, { expanded: true });

  return {
    gps: {
      latitude: toFiniteNumber(tags.gps?.Latitude),
      longitude: toFiniteNumber(tags.gps?.Longitude),
    },
    metadata: {
      Make: getExifReaderTagDescription(tags, "Make"),
      Model: getExifReaderTagDescription(tags, "Model"),
      DateTimeOriginal:
        getExifReaderTagDescription(tags, "DateTimeOriginal") ||
        getExifReaderTagDescription(tags, "DateTime"),
      GPSAltitude: toFiniteNumber(tags.gps?.Altitude),
      GPSMapDatum: getExifReaderTagDescription(tags, "GPSMapDatum"),
    },
    ...scanInfo,
  };
}

async function tryReadWithExifReader(
  blob: Blob,
  scanInfo: Pick<ParsedImageMetadata, "scannedBytes" | "wasTruncated">
) {
  try {
    return await readWithExifReader(blob, scanInfo);
  } catch {
    return null;
  }
}

async function readWithExifr(
  blob: Blob,
  scanInfo: Pick<ParsedImageMetadata, "scannedBytes" | "wasTruncated">
): Promise<ParsedImageMetadata> {
  const exifr = await import("exifr");
  const exifrSource = blob as File;
  const [gps, metadata] = await Promise.all([
    exifr.gps(exifrSource) as Promise<
      | {
          latitude?: number;
          longitude?: number;
        }
      | undefined
    >,
    exifr.parse(exifrSource, [
      "Make",
      "Model",
      "DateTimeOriginal",
      "CreateDate",
      "GPSAltitude",
      "GPSMapDatum",
    ]) as Promise<ExifOutput | undefined>,
  ]);

  return { gps, metadata, ...scanInfo };
}

async function tryReadWithExifr(
  blob: Blob,
  scanInfo: Pick<ParsedImageMetadata, "scannedBytes" | "wasTruncated">
) {
  try {
    return await readWithExifr(blob, scanInfo);
  } catch {
    return null;
  }
}

async function readImageMetadata(file: File): Promise<ParsedImageMetadata> {
  const metadataSource = createMetadataSource(file);
  const scanInfo = {
    scannedBytes: metadataSource.scannedBytes,
    wasTruncated: metadataSource.wasTruncated,
  };

  if (shouldPreferExifReader(file)) {
    const exifReaderResult = await tryReadWithExifReader(
      metadataSource.blob,
      scanInfo
    );

    if (exifReaderResult) {
      return exifReaderResult;
    }
  }

  const exifrResult = await tryReadWithExifr(metadataSource.blob, scanInfo);

  if (exifrResult && hasGpsCoordinates(exifrResult.gps)) {
    return exifrResult;
  }

  const exifReaderResult = await tryReadWithExifReader(
    metadataSource.blob,
    scanInfo
  );

  if (exifReaderResult) {
    return {
      gps: hasGpsCoordinates(exifReaderResult.gps)
        ? exifReaderResult.gps
        : exifrResult?.gps,
      metadata: {
        ...exifrResult?.metadata,
        ...exifReaderResult.metadata,
      },
      ...scanInfo,
    };
  }

  if (exifrResult) {
    return exifrResult;
  }

  throw new Error("Image metadata could not be parsed.");
}

export function GpsCoordinatesFromPhotoTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRequestIdRef = useRef(0);
  const {
    fetchToolAccessStatus,
    handleCreateCheckoutSession,
    handleGoogleSignIn,
    isCreatingCheckoutSession,
    isProcessingPayment,
    paymentNotice,
    recordToolUse,
    setPaymentNotice,
    setShowLoginRequiredModal,
    setShowPaymentRequiredModal,
    showLoginRequiredModal,
    showPaymentRequiredModal,
  } = useToolAccess(toolSlug);
  const [state, setState] = useState<ToolState>("idle");
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    size: string;
    type: string;
  } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);
  const [result, setResult] = useState<GpsResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const preparePreview = useCallback(async (file: File) => {
    const requestId = previewRequestIdRef.current + 1;
    previewRequestIdRef.current = requestId;
    setPreviewNotice(null);
    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return null;
    });

    if (!isHeicFile(file)) {
      setIsPreparingPreview(false);
      setPreviewUrl(URL.createObjectURL(file));
      return;
    }

    setIsPreparingPreview(true);

    try {
      const { default: heic2any } = await import("heic2any");
      const converted = await heic2any({
        blob: file,
        quality: 0.86,
        toType: "image/jpeg",
      });

      if (previewRequestIdRef.current !== requestId) {
        return;
      }

      const previewBlob = Array.isArray(converted) ? converted[0] : converted;
      setPreviewUrl(URL.createObjectURL(previewBlob));
      setPreviewNotice("HEIC preview converted in your browser.");
    } catch {
      if (previewRequestIdRef.current === requestId) {
        setPreviewNotice(
          "This HEIC preview cannot be displayed in this browser, but GPS metadata was still checked."
        );
      }
    } finally {
      if (previewRequestIdRef.current === requestId) {
        setIsPreparingPreview(false);
      }
    }
  }, []);

  const resetTool = useCallback(() => {
    previewRequestIdRef.current += 1;
    setState("idle");
    setFileInfo(null);
    setPreviewNotice(null);
    setIsPreparingPreview(false);
    setResult(null);
    setMessage(null);
    setCopied(false);
    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return null;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const readFile = useCallback(
    async (file: File) => {
      setCopied(false);
      setPaymentNotice(null);

      if (
        !file.type.startsWith("image/") &&
        !supportedImageExtensions.test(file.name)
      ) {
        resetTool();
        setState("error");
        setMessage("Choose an image file with readable metadata.");
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);
      setFileInfo({
        name: file.name,
        size: formatBytes(file.size),
        type: file.type || "image file",
      });
      void preparePreview(file);

      try {
        const parsedMetadata = await readImageMetadata(file);
        const { gps, metadata } = parsedMetadata;

        if (
          typeof gps?.latitude !== "number" ||
          typeof gps.longitude !== "number"
        ) {
          setState("missing");
          setMessage(
            parsedMetadata.wasTruncated
              ? `No GPS latitude and longitude were found in the first ${formatBytes(
                  parsedMetadata.scannedBytes
                )} of this file. Most camera GPS data is stored near the file header; try the original file if this is an edited export.`
              : "No GPS latitude and longitude were found in this file."
          );
          return;
        }

        const camera = [metadata?.Make, metadata?.Model]
          .filter(Boolean)
          .join(" ")
          .trim();

        const nextResult = {
          latitude: gps.latitude,
          longitude: gps.longitude,
          altitude:
            typeof metadata?.GPSAltitude === "number"
              ? metadata.GPSAltitude
              : undefined,
          camera: camera || undefined,
          capturedAt: formatDate(
            metadata?.DateTimeOriginal || metadata?.CreateDate
          ),
          mapDatum: metadata?.GPSMapDatum,
        };

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage(
            "This photo contains readable GPS coordinates. Sign in to view the latitude, longitude, and map links."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "This photo contains readable GPS coordinates. Upgrade to view the latitude, longitude, and map links."
          );
          setShowPaymentRequiredModal(true);
          return;
        }

        const recordedUse = await recordToolUse();

        if (!recordedUse) {
          setState("error");
          setMessage("Failed to record this tool use. Please try again.");
          return;
        }

        setResult(nextResult);
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage("This file could not be read. Try the original photo file.");
      }
    },
    [
      fetchToolAccessStatus,
      preparePreview,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const coordinates = useMemo(() => {
    if (!result) {
      return "";
    }

    return `${formatCoordinate(result.latitude)}, ${formatCoordinate(
      result.longitude
    )}`;
  }, [result]);

  const resultText = useMemo(() => {
    if (!result) {
      return "";
    }

    const lines: Array<[string, string]> = [
      ["Coordinates", coordinates],
      ["Latitude", formatCoordinate(result.latitude)],
      ["Longitude", formatCoordinate(result.longitude)],
      ["Latitude DMS", toDms(result.latitude, "latitude")],
      ["Longitude DMS", toDms(result.longitude, "longitude")],
    ];

    if (typeof result.altitude === "number") {
      lines.push(["Altitude", `${result.altitude.toFixed(2)} m`]);
    }

    if (result.mapDatum) {
      lines.push(["Map datum", result.mapDatum]);
    }

    if (result.capturedAt) {
      lines.push(["Captured", result.capturedAt]);
    }

    if (result.camera) {
      lines.push(["Camera", result.camera]);
    }

    return lines.map(([label, value]) => `${label}: ${value}`).join("\n");
  }, [coordinates, result]);

  const mapLinks = useMemo(() => {
    if (!result) {
      return [];
    }

    const latitude = result.latitude;
    const longitude = result.longitude;
    const encodedCoordinates = encodeURIComponent(`${latitude},${longitude}`);
    const encodedLabel = encodeURIComponent("Photo location");

    return [
      {
        label: "Google Maps",
        href: `https://www.google.com/maps/search/?api=1&query=${encodedCoordinates}`,
        icon: <Map className="h-4 w-4" />,
      },
      {
        label: "Apple Maps",
        href: `https://maps.apple.com/?ll=${latitude},${longitude}&q=${encodedCoordinates}`,
        icon: <Navigation className="h-4 w-4" />,
      },
      {
        label: "Yandex Maps",
        href: `https://yandex.com/maps/?ll=${longitude},${latitude}&z=16&pt=${longitude},${latitude},pm2rdm`,
        icon: (
          <span className="inline-flex h-4 w-4 items-center justify-center text-[10px] font-bold">
            Ya
          </span>
        ),
      },
      {
        label: "OpenStreetMap",
        href: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`,
        icon: <Globe2 className="h-4 w-4" />,
      },
      {
        label: "Bing Maps",
        href: `https://www.bing.com/maps?cp=${latitude}~${longitude}&lvl=16&sp=point.${latitude}_${longitude}_${encodedLabel}`,
        icon: <Search className="h-4 w-4" />,
      },
    ];
  }, [result]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];

    if (!file) {
      return;
    }

    void readFile(file);
  };

  const copyResultText = async () => {
    if (!resultText) {
      return;
    }

    await navigator.clipboard.writeText(resultText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div className="mb-4 space-y-3">
        {paymentNotice ? (
          <div
            className={`rounded-lg border px-3 py-2 text-sm ${
              paymentNotice.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : paymentNotice.tone === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              {paymentNotice.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              {paymentNotice.text}
            </span>
          </div>
        ) : null}

        {isProcessingPayment ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying payment...
          </div>
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(320px,1.05fr)]">
        <ToolUploadDropZone
          inputRef={inputRef}
          accept={acceptedImageTypes}
          ariaLabel="Select a photo for GPS coordinate extraction"
          onFiles={handleFiles}
        >
          {previewUrl ? (
            <div className="relative h-64 w-full max-w-lg overflow-hidden rounded-md border bg-background">
              <Image
                src={previewUrl}
                alt={fileInfo?.name || "Selected photo"}
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          ) : isPreparingPreview ? (
            <div className="flex h-64 w-full max-w-lg flex-col items-center justify-center gap-3 rounded-md border bg-background text-sm text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
              Preparing HEIC preview...
            </div>
          ) : fileInfo && previewNotice ? (
            <div className="flex h-64 w-full max-w-lg flex-col items-center justify-center gap-3 rounded-md border bg-background p-6 text-center text-sm text-muted-foreground">
              <FileWarning className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              <span className="font-medium text-foreground">
                Preview unavailable
              </span>
              <span>Metadata can still be checked from the selected file.</span>
            </div>
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose a photo</h2>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">
              JPG, JPEG, JFIF, PNG, WebP, HEIC, HEIF, TIFF, DNG, AVIF, or JPEG
              XL files. Large photos are scanned from the metadata header
              instead of being fully loaded.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <ImageIcon className="h-4 w-4" />
              Select image
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          {fileInfo ? (
            <div className="mt-5 flex max-w-full flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-2.5 py-1">
                {fileInfo.name}
              </span>
              <span className="rounded-md border bg-background px-2.5 py-1">
                {fileInfo.size}
              </span>
              <span className="rounded-md border bg-background px-2.5 py-1">
                {fileInfo.type}
              </span>
            </div>
          ) : null}

          {previewNotice ? (
            <p className="mt-3 max-w-sm text-xs text-muted-foreground">
              {previewNotice}
            </p>
          ) : null}
        </ToolUploadDropZone>

        <div className="rounded-lg border bg-background p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted/50">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Location result</h2>
              <p className="text-sm text-muted-foreground">
                EXIF GPS coordinates from the selected file.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading metadata"
                text="Checking the selected image for EXIF GPS tags."
              />
            ) : null}

            {state === "found" && result ? (
              <div className="space-y-5">
                <div className="rounded-md border border-emerald-500/50 bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">GPS coordinates found</div>
                      <p className="mt-2 break-all font-mono text-lg">
                        {coordinates}
                      </p>
                      {copied ? (
                        <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">
                          Copied all results.
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={copyResultText}
                      title={
                        copied
                          ? "Copied all result text"
                          : "Copy all result text"
                      }
                      aria-label={
                        copied
                          ? "Copied all result text"
                          : "Copy all result text"
                      }
                      className="border-emerald-300 bg-white/70 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100 dark:hover:bg-emerald-900/40"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <ResultItem
                    label="Latitude"
                    value={formatCoordinate(result.latitude)}
                  />
                  <ResultItem
                    label="Longitude"
                    value={formatCoordinate(result.longitude)}
                  />
                  <ResultItem
                    label="Latitude DMS"
                    value={toDms(result.latitude, "latitude")}
                  />
                  <ResultItem
                    label="Longitude DMS"
                    value={toDms(result.longitude, "longitude")}
                  />
                  {typeof result.altitude === "number" ? (
                    <ResultItem
                      label="Altitude"
                      value={`${result.altitude.toFixed(2)} m`}
                    />
                  ) : null}
                  {result.mapDatum ? (
                    <ResultItem label="Map datum" value={result.mapDatum} />
                  ) : null}
                  {result.capturedAt ? (
                    <ResultItem label="Captured" value={result.capturedAt} />
                  ) : null}
                  {result.camera ? (
                    <ResultItem label="Camera" value={result.camera} />
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-3">
                  {mapLinks.map((mapLink) => (
                    <Button key={mapLink.href} asChild variant="outline">
                      <a
                        href={mapLink.href}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                      >
                        {mapLink.icon}
                        {mapLink.label}
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {state === "missing" ? (
              <div className="space-y-5">
                <StatusMessage
                  icon={
                    <FileWarning className="h-5 w-5 text-red-600 dark:text-red-400" />
                  }
                  title="No GPS metadata found"
                  text={message || "No readable location tags were found."}
                />
                <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                  <li>
                    Location services may have been off when the photo was
                    taken.
                  </li>
                  <li>The file may be a screenshot or edited export.</li>
                  <li>
                    Social apps often remove EXIF metadata from shared photos.
                  </li>
                  <li>The camera may not support GPS tagging.</li>
                </ul>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5" />}
                title="Could not read this image"
                text={message || "Try another image file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                }
                title="GPS coordinates found"
                text={message || "Sign in or upgrade to view this result."}
              />
            ) : null}
          </div>
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        loginOpen={showLoginRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
      />
    </>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border bg-muted/30 p-5 text-sm text-muted-foreground">
      Select an original photo file to check for embedded GPS latitude and
      longitude.
    </div>
  );
}

function StatusMessage({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-md border bg-muted/30 p-5">
      <div className="flex items-center gap-2 font-medium">
        {icon}
        {title}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function ResultItem({ label, value }: { label: string; value: string }) {
  return (
    <dl className="rounded-md border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-mono text-sm">{value}</dd>
    </dl>
  );
}
