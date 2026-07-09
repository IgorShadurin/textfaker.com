export type QrCodeGeneratorMode =
  | "text"
  | "url"
  | "email"
  | "phone"
  | "sms"
  | "wifi"
  | "vcard"
  | "geo";

export type QrCodeGeneratorErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export type QrCodeGeneratorFields = {
  emailAddress: string;
  emailBody: string;
  emailSubject: string;
  geoLabel: string;
  geoLatitude: string;
  geoLongitude: string;
  phoneNumber: string;
  smsMessage: string;
  text: string;
  url: string;
  vcardAddress: string;
  vcardEmail: string;
  vcardFirstName: string;
  vcardLastName: string;
  vcardOrganization: string;
  vcardPhone: string;
  vcardTitle: string;
  vcardUrl: string;
  wifiHidden: boolean;
  wifiPassword: string;
  wifiSecurity: "WPA" | "WEP" | "nopass";
  wifiSsid: string;
};

export type QrCodeGeneratorSettings = {
  backgroundColor: string;
  errorCorrectionLevel: QrCodeGeneratorErrorCorrectionLevel;
  foregroundColor: string;
  margin: number;
  size: number;
};

export type QrCodeGeneratorPayloadResult = {
  byteCount: number;
  characterCount: number;
  mode: QrCodeGeneratorMode;
  modeLabel: string;
  payload: string;
  payloadLabel: string;
};

export const qrCodeGeneratorModes: {
  id: QrCodeGeneratorMode;
  label: string;
}[] = [
  { id: "text", label: "Text" },
  { id: "url", label: "URL" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "sms", label: "SMS" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "vcard", label: "vCard" },
  { id: "geo", label: "Geo" },
];

export const qrCodeGeneratorErrorCorrectionLevels: {
  description: string;
  id: QrCodeGeneratorErrorCorrectionLevel;
  label: string;
}[] = [
  { id: "L", label: "L", description: "Low, smallest symbol" },
  { id: "M", label: "M", description: "Medium, general use" },
  { id: "Q", label: "Q", description: "Quartile, extra recovery" },
  { id: "H", label: "H", description: "High, most robust" },
];

export const qrCodeGeneratorDefaultFields: QrCodeGeneratorFields = {
  emailAddress: "hello@example.com",
  emailBody: "Hi, I found this QR code useful.",
  emailSubject: "QR code message",
  geoLabel: "Pinned location",
  geoLatitude: "40.7128",
  geoLongitude: "-74.0060",
  phoneNumber: "+12025550123",
  smsMessage: "Hello from a QR code",
  text: "Create a QR code online with TextFaker.",
  url: "https://textfaker.com/tools/qr-code-generator",
  vcardAddress: "123 Example Street, New York, NY",
  vcardEmail: "alex@example.com",
  vcardFirstName: "Alex",
  vcardLastName: "Taylor",
  vcardOrganization: "Example Studio",
  vcardPhone: "+12025550123",
  vcardTitle: "Designer",
  vcardUrl: "https://example.com",
  wifiHidden: false,
  wifiPassword: "safe-password",
  wifiSecurity: "WPA",
  wifiSsid: "Example WiFi",
};

export const qrCodeGeneratorDefaultSettings: QrCodeGeneratorSettings = {
  backgroundColor: "#ffffff",
  errorCorrectionLevel: "M",
  foregroundColor: "#111111",
  margin: 4,
  size: 512,
};

const sizeMin = 128;
const sizeMax = 1024;
const marginMin = 0;
const marginMax = 8;
const colorContrastMin = 2.5;

export function composeQrCodeGeneratorPayload(input: {
  fields: QrCodeGeneratorFields;
  mode: QrCodeGeneratorMode;
}): QrCodeGeneratorPayloadResult {
  const payload = createPayload(input.mode, input.fields);
  const modeLabel = formatQrCodeGeneratorMode(input.mode);

  return {
    byteCount: new TextEncoder().encode(payload).length,
    characterCount: payload.length,
    mode: input.mode,
    modeLabel,
    payload,
    payloadLabel: `${modeLabel} payload`,
  };
}

export function normalizeQrCodeGeneratorSettings(
  settings: QrCodeGeneratorSettings
): QrCodeGeneratorSettings {
  const size = normalizeInteger(settings.size, "Output size", sizeMin, sizeMax);
  const margin = normalizeInteger(
    settings.margin,
    "Margin",
    marginMin,
    marginMax
  );
  const foregroundColor = normalizeHexColor(
    settings.foregroundColor,
    "Foreground color"
  );
  const backgroundColor = normalizeHexColor(
    settings.backgroundColor,
    "Background color"
  );

  if (!isQrCodeGeneratorErrorCorrectionLevel(settings.errorCorrectionLevel)) {
    throw new Error("Choose a valid error correction level.");
  }

  const contrastRatio = getColorContrastRatio(foregroundColor, backgroundColor);

  if (contrastRatio < colorContrastMin) {
    throw new Error(
      "Choose foreground and background colors with stronger contrast."
    );
  }

  return {
    backgroundColor,
    errorCorrectionLevel: settings.errorCorrectionLevel,
    foregroundColor,
    margin,
    size,
  };
}

export function createQrCodeGeneratorCopyText(input: {
  payload: QrCodeGeneratorPayloadResult;
  settings: QrCodeGeneratorSettings;
}) {
  return [
    `QR type: ${input.payload.modeLabel}`,
    `Encoded payload: ${input.payload.payload}`,
    `Characters: ${input.payload.characterCount}`,
    `Bytes: ${input.payload.byteCount}`,
    `Error correction: ${input.settings.errorCorrectionLevel}`,
    `Output size: ${input.settings.size}px`,
    `Margin: ${input.settings.margin}`,
    `Foreground color: ${input.settings.foregroundColor}`,
    `Background color: ${input.settings.backgroundColor}`,
    "Downloads: PNG, SVG",
  ].join("\n");
}

export function formatQrCodeGeneratorMode(mode: QrCodeGeneratorMode) {
  return (
    qrCodeGeneratorModes.find((entry) => entry.id === mode)?.label ?? "Text"
  );
}

export function getQrCodeGeneratorFileName(
  mode: QrCodeGeneratorMode,
  extension: "png" | "svg"
) {
  return `qr-code-${mode}.${extension}`;
}

function createPayload(
  mode: QrCodeGeneratorMode,
  fields: QrCodeGeneratorFields
) {
  switch (mode) {
    case "text":
      return requireNonEmpty(fields.text, "Enter text to encode.");
    case "url":
      return createUrlPayload(fields.url);
    case "email":
      return createEmailPayload(fields);
    case "phone":
      return `tel:${normalizePhoneNumber(fields.phoneNumber)}`;
    case "sms":
      return createSmsPayload(fields);
    case "wifi":
      return createWifiPayload(fields);
    case "vcard":
      return createVcardPayload(fields);
    case "geo":
      return createGeoPayload(fields);
  }
}

function createUrlPayload(value: string) {
  const trimmed = requireNonEmpty(value, "Enter a URL to encode.");

  try {
    const url = new URL(trimmed);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Use an http:// or https:// URL.");
    }

    return url.toString();
  } catch (error) {
    if (error instanceof Error && error.message.includes("http")) {
      throw error;
    }

    throw new Error("Enter a valid http:// or https:// URL.");
  }
}

function createEmailPayload(fields: QrCodeGeneratorFields) {
  const emailAddress = requireEmailAddress(fields.emailAddress);
  const query = new URLSearchParams();

  if (fields.emailSubject.trim()) {
    query.set("subject", fields.emailSubject.trim());
  }

  if (fields.emailBody.trim()) {
    query.set("body", fields.emailBody.trim());
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";
  return `mailto:${emailAddress}${suffix}`;
}

function createSmsPayload(fields: QrCodeGeneratorFields) {
  const phoneNumber = normalizePhoneNumber(fields.phoneNumber);
  const message = fields.smsMessage.trim();

  return message
    ? `SMSTO:${phoneNumber}:${escapeQrSmsValue(message)}`
    : `SMSTO:${phoneNumber}:`;
}

function createWifiPayload(fields: QrCodeGeneratorFields) {
  const ssid = requireNonEmpty(fields.wifiSsid, "Enter a Wi-Fi network name.");
  const security = fields.wifiSecurity;

  if (security !== "WPA" && security !== "WEP" && security !== "nopass") {
    throw new Error("Choose a valid Wi-Fi security type.");
  }

  const password =
    security === "nopass"
      ? ""
      : requireNonEmpty(fields.wifiPassword, "Enter the Wi-Fi password.");
  const hidden = fields.wifiHidden ? "true" : "false";

  return [
    "WIFI:",
    `T:${security};`,
    `S:${escapeQrWifiValue(ssid)};`,
    password ? `P:${escapeQrWifiValue(password)};` : "",
    fields.wifiHidden ? `H:${hidden};` : "",
    ";",
  ].join("");
}

function createVcardPayload(fields: QrCodeGeneratorFields) {
  const firstName = fields.vcardFirstName.trim();
  const lastName = fields.vcardLastName.trim();
  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  if (!fullName) {
    throw new Error("Enter at least a first name or last name for the vCard.");
  }

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVcardValue(lastName)};${escapeVcardValue(firstName)};;;`,
    `FN:${escapeVcardValue(fullName)}`,
  ];

  addVcardLine(lines, "ORG", fields.vcardOrganization);
  addVcardLine(lines, "TITLE", fields.vcardTitle);
  addVcardLine(lines, "TEL", fields.vcardPhone);
  addVcardLine(lines, "EMAIL", fields.vcardEmail);
  addVcardLine(lines, "URL", fields.vcardUrl);
  addVcardLine(lines, "ADR", fields.vcardAddress, ";;", ";;;;");
  lines.push("END:VCARD");

  return lines.join("\n");
}

function createGeoPayload(fields: QrCodeGeneratorFields) {
  const latitude = normalizeCoordinate(fields.geoLatitude, "Latitude", -90, 90);
  const longitude = normalizeCoordinate(
    fields.geoLongitude,
    "Longitude",
    -180,
    180
  );
  const query = fields.geoLabel.trim()
    ? `?q=${encodeURIComponent(fields.geoLabel.trim())}`
    : "";

  return `geo:${latitude},${longitude}${query}`;
}

function addVcardLine(
  lines: string[],
  key: string,
  value: string,
  prefix = "",
  suffix = ""
) {
  const trimmed = value.trim();
  if (!trimmed) return;
  lines.push(`${key}:${prefix}${escapeVcardValue(trimmed)}${suffix}`);
}

function normalizePhoneNumber(value: string) {
  const trimmed = requireNonEmpty(value, "Enter a phone number.");

  if (!/^\+?[0-9][0-9\s().-]{5,}$/.test(trimmed)) {
    throw new Error("Enter a valid phone number.");
  }

  return trimmed.replace(/[^\d+]/g, "");
}

function requireEmailAddress(value: string) {
  const trimmed = requireNonEmpty(value, "Enter an email address.");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new Error("Enter a valid email address.");
  }

  return trimmed;
}

function normalizeCoordinate(
  value: string,
  label: string,
  min: number,
  max: number
) {
  const trimmed = requireNonEmpty(value, `Enter ${label.toLowerCase()}.`);
  const numberValue = Number(trimmed);

  if (!Number.isFinite(numberValue) || numberValue < min || numberValue > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`);
  }

  return trimNumber(numberValue);
}

function normalizeInteger(
  value: number,
  label: string,
  min: number,
  max: number
) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a number.`);
  }

  const integer = Math.round(value);

  if (integer < min || integer > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`);
  }

  return integer;
}

function requireNonEmpty(value: string, message: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(message);
  return trimmed;
}

function isQrCodeGeneratorErrorCorrectionLevel(
  value: string
): value is QrCodeGeneratorErrorCorrectionLevel {
  return value === "L" || value === "M" || value === "Q" || value === "H";
}

function normalizeHexColor(value: string, label: string) {
  const trimmed = value.trim();
  const shortMatch = /^#([0-9a-f]{3})$/i.exec(trimmed);
  const longMatch = /^#([0-9a-f]{6})$/i.exec(trimmed);

  if (shortMatch) {
    return `#${shortMatch[1]!
      .split("")
      .map((char) => `${char}${char}`)
      .join("")
      .toLowerCase()}`;
  }

  if (longMatch) {
    return `#${longMatch[1]!.toLowerCase()}`;
  }

  throw new Error(`${label} must be a hex color.`);
}

function getColorContrastRatio(colorA: string, colorB: string) {
  const a = getRelativeLuminance(parseHexColor(colorA));
  const b = getRelativeLuminance(parseHexColor(colorB));
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);

  return (lighter + 0.05) / (darker + 0.05);
}

function parseHexColor(value: string) {
  const normalized = normalizeHexColor(value, "Color");

  return {
    b: Number.parseInt(normalized.slice(5, 7), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    r: Number.parseInt(normalized.slice(1, 3), 16),
  };
}

function getRelativeLuminance(color: { b: number; g: number; r: number }) {
  const [r, g, b] = [color.r, color.g, color.b].map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function escapeQrWifiValue(value: string) {
  return value.replace(/([\\;,":])/g, "\\$1");
}

function escapeQrSmsValue(value: string) {
  return value.replace(/[\r\n]+/g, " ");
}

function escapeVcardValue(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function trimNumber(value: number) {
  return Number.parseFloat(value.toFixed(7)).toString();
}
