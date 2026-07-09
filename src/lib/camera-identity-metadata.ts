import type { ExifViewerResult } from "./exif-viewer";

type MetadataLike = Pick<ExifViewerResult, "groups"> | undefined;

const exactCameraIdentityLabels = new Set([
  "body serial number",
  "bodyserialnumber",
  "camera owner name",
  "cameraownername",
  "device manufacturer",
  "device model",
  "device model number",
  "host computer",
  "internal serial number",
  "internalserialnumber",
  "lens make",
  "lens model",
  "lens serial number",
  "lens serialnumber",
  "lensmake",
  "lensmodel",
  "lensserialnumber",
  "make",
  "model",
  "owner name",
  "ownername",
  "serial number",
  "serialnumber",
  "unique camera model",
  "uniquecameramodel",
]);

export type CameraIdentityField = {
  groupTitle: string;
  label: string;
  value: string;
};

export function getCameraIdentityFields(metadata: MetadataLike) {
  if (!metadata) return [];

  const fields: CameraIdentityField[] = [];

  for (const group of metadata.groups) {
    for (const item of group.items) {
      if (isCameraIdentityLabel(item.label, group.title)) {
        fields.push({
          groupTitle: group.title,
          label: item.label,
          value: item.value,
        });
      }
    }
  }

  return fields;
}

export function countCameraIdentityFields(metadata: MetadataLike) {
  return getCameraIdentityFields(metadata).length;
}

function isCameraIdentityLabel(label: string, groupTitle: string) {
  const normalized = normalizeLabel(label);
  const normalizedGroupTitle = normalizeLabel(groupTitle);
  if (
    normalizedGroupTitle.includes("icc") &&
    (normalized === "device manufacturer" ||
      normalized === "device model" ||
      normalized === "device model number")
  ) {
    return false;
  }

  if (exactCameraIdentityLabels.has(normalized)) return true;

  return (
    /\b(?:body|camera|device|internal|lens)?\s*serial\s*(?:number)?\b/i.test(
      label
    ) || /\b(?:camera|device|unique camera)\s*model\b/i.test(label)
  );
}

function normalizeLabel(label: string) {
  return label
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
