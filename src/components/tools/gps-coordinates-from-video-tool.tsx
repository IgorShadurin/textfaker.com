"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { ToolUploadDropZone } from "@/components/tools/tool-upload-drop-zone";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  getSupportedVideoAcceptValue,
  isSupportedVideoFile,
  readVideoMetadata,
  type VideoGpsResult,
} from "@/lib/video-gps-metadata";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileVideo,
  FileWarning,
  Globe2,
  Loader2,
  Map,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  UploadCloud,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "reading" | "found" | "missing" | "error" | "locked";

const toolSlug = "gps-coordinates-from-video";
const acceptedVideoTypes = getSupportedVideoAcceptValue();

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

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

export function GpsCoordinatesFromVideoTool() {
  const inputRef = useRef<HTMLInputElement>(null);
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
  const [result, setResult] = useState<VideoGpsResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetTool = useCallback(() => {
    setState("idle");
    setFileInfo(null);
    setResult(null);
    setMessage(null);
    setCopied(false);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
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

      if (!isSupportedVideoFile(file)) {
        resetTool();
        setState("error");
        setMessage(
          "Choose a MOV, MP4, M4V, 3GP, AVI, MKV, WebM, MPEG, TS, or similar video file."
        );
        return;
      }

      setState("reading");
      setResult(null);
      setMessage(null);
      setFileInfo({
        name: file.name,
        size: formatBytes(file.size),
        type: file.type || "video file",
      });
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });

      try {
        const metadata = await readVideoMetadata(file);

        if (!metadata.location) {
          setState("missing");
          setMessage(
            "No readable GPS location metadata was found in this video."
          );
          return;
        }

        const accessSnapshot = await fetchToolAccessStatus();

        if (!accessSnapshot) {
          setState("error");
          setMessage("Failed to check tool access. Please try again.");
          return;
        }

        if (accessSnapshot.access === "needs_login") {
          setState("locked");
          setMessage(
            "This video contains readable GPS coordinates. Sign in to view the latitude, longitude, and map links."
          );
          setShowLoginRequiredModal(true);
          return;
        }

        if (accessSnapshot.access === "needs_payment") {
          setState("locked");
          setMessage(
            "This video contains readable GPS coordinates. Upgrade to view the latitude, longitude, and map links."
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

        setResult(metadata.location);
        setState("found");
      } catch (error) {
        console.error(error);
        setState("error");
        setMessage(
          "This video could not be read. Try the original MOV or MP4 file."
        );
      }
    },
    [
      fetchToolAccessStatus,
      recordToolUse,
      resetTool,
      setPaymentNotice,
      setShowLoginRequiredModal,
      setShowPaymentRequiredModal,
    ]
  );

  const coordinates = useMemo(() => {
    if (!result) return "";

    return `${formatCoordinate(result.latitude)}, ${formatCoordinate(
      result.longitude
    )}`;
  }, [result]);

  const resultText = useMemo(() => {
    if (!result) return "";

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

    lines.push(
      ["Source tag", result.source],
      ["Raw value", result.rawLocation]
    );

    return lines.map(([label, value]) => `${label}: ${value}`).join("\n");
  }, [coordinates, result]);

  const mapLinks = useMemo(() => {
    if (!result) return [];

    const latitude = result.latitude;
    const longitude = result.longitude;
    const encodedCoordinates = encodeURIComponent(`${latitude},${longitude}`);
    const encodedLabel = encodeURIComponent("Video location");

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
    if (file) void readFile(file);
  };

  const copyResultText = async () => {
    if (!resultText) return;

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
          accept={acceptedVideoTypes}
          ariaLabel="Select a video for GPS coordinate extraction"
          onFiles={handleFiles}
        >
          {previewUrl ? (
            <div className="relative h-64 w-full max-w-lg overflow-hidden rounded-md border bg-background">
              <video
                src={previewUrl}
                className="h-full w-full object-contain"
                controls
                muted
                playsInline
              />
            </div>
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border bg-background">
              <UploadCloud className="h-9 w-9 text-muted-foreground" />
            </div>
          )}

          <div className="mt-5 space-y-2">
            <h2 className="text-xl font-semibold">Choose a video</h2>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">
              MOV, MP4, M4V, 3GP, AVI, MKV, WebM, MPEG, TS, MTS, M2TS, WMV, FLV,
              OGV, and related video files. Large videos are scanned locally in
              chunks instead of being fully loaded.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={() => inputRef.current?.click()}>
              <FileVideo className="h-4 w-4" />
              Select video
            </Button>
            {state !== "idle" ? (
              <Button type="button" variant="outline" onClick={resetTool}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            ) : null}
          </div>

          {fileInfo ? (
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md border bg-background px-2 py-1">
                {fileInfo.name}
              </span>
              <span className="rounded-md border bg-background px-2 py-1">
                {fileInfo.size}
              </span>
              <span className="rounded-md border bg-background px-2 py-1">
                {fileInfo.type}
              </span>
            </div>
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
                Video GPS coordinates from the selected file.
              </p>
            </div>
          </div>

          <div className="mt-6">
            {state === "idle" ? <EmptyState /> : null}

            {state === "reading" ? (
              <StatusMessage
                icon={<Loader2 className="h-5 w-5 animate-spin" />}
                title="Reading video metadata"
                text="Checking the file for QuickTime and ISO-style location metadata."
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

                <div className="grid gap-3 sm:grid-cols-2">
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
                  <ResultItem label="Source tag" value={result.source} />
                  <ResultItem label="Raw value" value={result.rawLocation} />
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
                    Location services may have been off when the video was
                    recorded.
                  </li>
                  <li>
                    The video may have been exported, compressed, or edited
                    without metadata.
                  </li>
                  <li>
                    Social and messaging apps often remove location metadata
                    from shared videos.
                  </li>
                  <li>
                    Some cameras store GPS in sidecar files or proprietary
                    tracks this browser parser cannot read.
                  </li>
                </ul>
              </div>
            ) : null}

            {state === "error" ? (
              <StatusMessage
                icon={<AlertTriangle className="h-5 w-5" />}
                title="Could not read this video"
                text={message || "Try another original video file."}
              />
            ) : null}

            {state === "locked" ? (
              <StatusMessage
                icon={
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                }
                title="GPS metadata found"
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
      Select an original video file to check for embedded GPS latitude and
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
