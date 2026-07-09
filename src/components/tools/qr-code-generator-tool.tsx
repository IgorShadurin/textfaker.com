"use client";

import { ToolAccessDialogs } from "@/components/tools/tool-access-dialogs";
import { useToolAccess } from "@/components/tools/use-tool-access";
import { Button } from "@/components/ui/button";
import {
  composeQrCodeGeneratorPayload,
  createQrCodeGeneratorCopyText,
  getQrCodeGeneratorFileName,
  normalizeQrCodeGeneratorSettings,
  qrCodeGeneratorDefaultFields,
  qrCodeGeneratorDefaultSettings,
  qrCodeGeneratorErrorCorrectionLevels,
  qrCodeGeneratorModes,
  type QrCodeGeneratorFields,
  type QrCodeGeneratorMode,
  type QrCodeGeneratorPayloadResult,
  type QrCodeGeneratorSettings,
} from "@/lib/qr-code-generator";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Lock,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import QRCode from "qrcode";
import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ToolState = "idle" | "loading" | "ready" | "error" | "locked";

type GeneratedQrCodeResult = {
  payload: QrCodeGeneratorPayloadResult;
  pngDataUrl: string;
  settings: QrCodeGeneratorSettings;
  svgText: string;
  svgUrl: string;
};

const toolSlug = "qr-code-generator";

export function QrCodeGeneratorTool() {
  const svgUrlRef = useRef<string | null>(null);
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
  const [mode, setMode] = useState<QrCodeGeneratorMode>("url");
  const [fields, setFields] = useState<QrCodeGeneratorFields>(
    qrCodeGeneratorDefaultFields
  );
  const [settings, setSettings] = useState<QrCodeGeneratorSettings>(
    qrCodeGeneratorDefaultSettings
  );
  const [state, setState] = useState<ToolState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedQrCodeResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (svgUrlRef.current) {
        URL.revokeObjectURL(svgUrlRef.current);
      }
    };
  }, []);

  const clearResult = useCallback(() => {
    setResult((current) => {
      if (current?.svgUrl) {
        URL.revokeObjectURL(current.svgUrl);
      }
      return null;
    });
    svgUrlRef.current = null;
    setCopied(false);
  }, []);

  const resetTool = useCallback(() => {
    clearResult();
    setFields(qrCodeGeneratorDefaultFields);
    setSettings(qrCodeGeneratorDefaultSettings);
    setMode("url");
    setState("idle");
    setMessage(null);
    setPaymentNotice(null);
  }, [clearResult, setPaymentNotice]);

  const updateField = <Key extends keyof QrCodeGeneratorFields>(
    key: Key,
    value: QrCodeGeneratorFields[Key]
  ) => {
    setFields((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateSetting = <Key extends keyof QrCodeGeneratorSettings>(
    key: Key,
    value: QrCodeGeneratorSettings[Key]
  ) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const generateQrCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentNotice(null);
    clearResult();
    setState("loading");
    setMessage(null);
    setCopied(false);

    let payload: QrCodeGeneratorPayloadResult;
    let normalizedSettings: QrCodeGeneratorSettings;

    try {
      payload = composeQrCodeGeneratorPayload({ fields, mode });
      normalizedSettings = normalizeQrCodeGeneratorSettings(settings);
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Check the QR code content and settings."
      );
      return;
    }

    try {
      const accessSnapshot = await fetchToolAccessStatus();

      if (!accessSnapshot) {
        setState("error");
        setMessage("Failed to check tool access. Please try again.");
        return;
      }

      if (accessSnapshot.access === "needs_login") {
        setState("locked");
        setMessage("QR code is ready to generate. Sign in to view the result.");
        setShowLoginRequiredModal(true);
        return;
      }

      if (accessSnapshot.access === "needs_payment") {
        setState("locked");
        setMessage(
          "QR code is ready to generate. Upgrade to create more QR codes."
        );
        setShowPaymentRequiredModal(true);
        return;
      }

      const renderOptions = {
        color: {
          dark: normalizedSettings.foregroundColor,
          light: normalizedSettings.backgroundColor,
        },
        errorCorrectionLevel: normalizedSettings.errorCorrectionLevel,
        margin: normalizedSettings.margin,
        width: normalizedSettings.size,
      } as const;

      const [pngDataUrl, svgText] = await Promise.all([
        QRCode.toDataURL(payload.payload, {
          ...renderOptions,
          type: "image/png",
        }),
        QRCode.toString(payload.payload, {
          ...renderOptions,
          type: "svg",
        }),
      ]);

      const recordedUse = await recordToolUse();

      if (!recordedUse) {
        setState("error");
        setMessage("Failed to record this tool use. Please try again.");
        return;
      }

      const svgUrl = URL.createObjectURL(
        new Blob([svgText], { type: "image/svg+xml" })
      );
      svgUrlRef.current = svgUrl;
      setResult({
        payload,
        pngDataUrl,
        settings: normalizedSettings,
        svgText,
        svgUrl,
      });
      setSettings(normalizedSettings);
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The QR code could not be generated in this browser."
      );
    }
  };

  const copyText = useMemo(() => {
    if (!result) return "";
    return createQrCodeGeneratorCopyText({
      payload: result.payload,
      settings: result.settings,
    });
  }, [result]);

  const copyAll = async () => {
    if (!copyText) return;

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      setCopied(false);
      setMessage("Copy failed. Select the generated payload manually.");
    }
  };

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)]">
        <form className="space-y-5" onSubmit={generateQrCode}>
          <div>
            <div className="mb-3 flex items-center gap-2">
              <QrCode className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-xl font-semibold text-foreground">
                Create QR code
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {qrCodeGeneratorModes.map((entry) => {
                const isActive = entry.id === mode;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`rounded-md border px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? "border-foreground bg-foreground text-background"
                        : "bg-background text-foreground hover:bg-muted"
                    }`}
                    onClick={() => {
                      setMode(entry.id);
                      setMessage(null);
                    }}
                  >
                    {entry.label}
                  </button>
                );
              })}
            </div>
          </div>

          <ModeFields fields={fields} mode={mode} updateField={updateField} />

          <div className="rounded-lg border bg-background p-4">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold text-foreground">QR settings</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField
                label="Foreground"
                value={settings.foregroundColor}
                onChange={(value) => updateSetting("foregroundColor", value)}
              />
              <ColorField
                label="Background"
                value={settings.backgroundColor}
                onChange={(value) => updateSetting("backgroundColor", value)}
              />
              <NumberField
                label="Output size"
                max={1024}
                min={128}
                step={16}
                suffix="px"
                value={settings.size}
                onChange={(value) => updateSetting("size", value)}
              />
              <NumberField
                label="Margin"
                max={8}
                min={0}
                step={1}
                value={settings.margin}
                onChange={(value) => updateSetting("margin", value)}
              />
              <label className="sm:col-span-2">
                <span className="text-sm font-medium text-foreground">
                  Error correction
                </span>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
                  value={settings.errorCorrectionLevel}
                  onChange={(event) =>
                    updateSetting(
                      "errorCorrectionLevel",
                      event.target
                        .value as QrCodeGeneratorSettings["errorCorrectionLevel"]
                    )
                  }
                >
                  {qrCodeGeneratorErrorCorrectionLevels.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.label} - {entry.description}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={state === "loading"}>
              {state === "loading" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <QrCode className="mr-2 h-4 w-4" />
              )}
              Generate QR code
            </Button>
            <Button type="button" variant="outline" onClick={resetTool}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>

          <p className="rounded-lg border bg-background px-4 py-3 text-sm text-muted-foreground">
            QR codes are generated locally in your browser. Validation errors,
            incomplete fields, and access prompts do not consume a tool use.
          </p>
        </form>

        <div className="rounded-lg border bg-background p-4">
          {result ? (
            <ResultPanel copied={copied} onCopy={copyAll} result={result} />
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <QrCode className="h-8 w-8" />
              </div>
              <p className="font-semibold text-foreground">
                QR preview appears here
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Choose a content preset, confirm the encoded value, then
                download a PNG or SVG for sharing, print, packaging, or signage.
              </p>
            </div>
          )}

          {paymentNotice ? (
            <StatusNote icon={<ShieldCheck className="h-4 w-4" />}>
              {paymentNotice.text}
            </StatusNote>
          ) : null}
          {message ? (
            <StatusNote
              tone={state === "error" || state === "locked" ? "error" : "info"}
              icon={
                state === "locked" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )
              }
            >
              {message}
            </StatusNote>
          ) : null}
        </div>
      </div>

      <ToolAccessDialogs
        isCreatingCheckoutSession={isCreatingCheckoutSession}
        isProcessingPayment={isProcessingPayment}
        onCreateCheckoutSession={handleCreateCheckoutSession}
        onGoogleSignIn={handleGoogleSignIn}
        onLoginOpenChange={setShowLoginRequiredModal}
        onPaymentOpenChange={setShowPaymentRequiredModal}
        paymentOpen={showPaymentRequiredModal}
        loginOpen={showLoginRequiredModal}
      />
    </div>
  );
}

function ModeFields({
  fields,
  mode,
  updateField,
}: {
  fields: QrCodeGeneratorFields;
  mode: QrCodeGeneratorMode;
  updateField: <Key extends keyof QrCodeGeneratorFields>(
    key: Key,
    value: QrCodeGeneratorFields[Key]
  ) => void;
}) {
  switch (mode) {
    case "text":
      return (
        <TextAreaField
          label="Text"
          rows={4}
          value={fields.text}
          onChange={(value) => updateField("text", value)}
        />
      );
    case "url":
      return (
        <TextInputField
          label="URL"
          placeholder="https://example.com/page"
          type="url"
          value={fields.url}
          onChange={(value) => updateField("url", value)}
        />
      );
    case "email":
      return (
        <div className="grid gap-4">
          <TextInputField
            label="Email address"
            type="email"
            value={fields.emailAddress}
            onChange={(value) => updateField("emailAddress", value)}
          />
          <TextInputField
            label="Subject"
            value={fields.emailSubject}
            onChange={(value) => updateField("emailSubject", value)}
          />
          <TextAreaField
            label="Body"
            rows={3}
            value={fields.emailBody}
            onChange={(value) => updateField("emailBody", value)}
          />
        </div>
      );
    case "phone":
      return (
        <TextInputField
          label="Phone number"
          inputMode="tel"
          value={fields.phoneNumber}
          onChange={(value) => updateField("phoneNumber", value)}
        />
      );
    case "sms":
      return (
        <div className="grid gap-4">
          <TextInputField
            label="Phone number"
            inputMode="tel"
            value={fields.phoneNumber}
            onChange={(value) => updateField("phoneNumber", value)}
          />
          <TextAreaField
            label="Message"
            rows={3}
            value={fields.smsMessage}
            onChange={(value) => updateField("smsMessage", value)}
          />
        </div>
      );
    case "wifi":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInputField
            label="Network name"
            value={fields.wifiSsid}
            onChange={(value) => updateField("wifiSsid", value)}
          />
          <label>
            <span className="text-sm font-medium text-foreground">
              Security
            </span>
            <select
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
              value={fields.wifiSecurity}
              onChange={(event) =>
                updateField(
                  "wifiSecurity",
                  event.target.value as QrCodeGeneratorFields["wifiSecurity"]
                )
              }
            >
              <option value="WPA">WPA/WPA2/WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">No password</option>
            </select>
          </label>
          <TextInputField
            label="Password"
            type="text"
            value={fields.wifiPassword}
            onChange={(value) => updateField("wifiPassword", value)}
          />
          <label className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={fields.wifiHidden}
              onChange={(event) =>
                updateField("wifiHidden", event.target.checked)
              }
            />
            Hidden network
          </label>
        </div>
      );
    case "vcard":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInputField
            label="First name"
            value={fields.vcardFirstName}
            onChange={(value) => updateField("vcardFirstName", value)}
          />
          <TextInputField
            label="Last name"
            value={fields.vcardLastName}
            onChange={(value) => updateField("vcardLastName", value)}
          />
          <TextInputField
            label="Organization"
            value={fields.vcardOrganization}
            onChange={(value) => updateField("vcardOrganization", value)}
          />
          <TextInputField
            label="Title"
            value={fields.vcardTitle}
            onChange={(value) => updateField("vcardTitle", value)}
          />
          <TextInputField
            label="Phone"
            inputMode="tel"
            value={fields.vcardPhone}
            onChange={(value) => updateField("vcardPhone", value)}
          />
          <TextInputField
            label="Email"
            type="email"
            value={fields.vcardEmail}
            onChange={(value) => updateField("vcardEmail", value)}
          />
          <TextInputField
            label="Website"
            type="url"
            value={fields.vcardUrl}
            onChange={(value) => updateField("vcardUrl", value)}
          />
          <TextInputField
            label="Address"
            value={fields.vcardAddress}
            onChange={(value) => updateField("vcardAddress", value)}
          />
        </div>
      );
    case "geo":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInputField
            label="Latitude"
            inputMode="decimal"
            value={fields.geoLatitude}
            onChange={(value) => updateField("geoLatitude", value)}
          />
          <TextInputField
            label="Longitude"
            inputMode="decimal"
            value={fields.geoLongitude}
            onChange={(value) => updateField("geoLongitude", value)}
          />
          <div className="sm:col-span-2">
            <TextInputField
              label="Location label"
              value={fields.geoLabel}
              onChange={(value) => updateField("geoLabel", value)}
            />
          </div>
        </div>
      );
  }
}

function ResultPanel({
  copied,
  onCopy,
  result,
}: {
  copied: boolean;
  onCopy: () => void;
  result: GeneratedQrCodeResult;
}) {
  const isCompactPayload =
    result.payload.payload.length <= 140 &&
    !result.payload.payload.includes("\n");

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <p className="font-semibold text-foreground">QR code generated</p>
            </div>
            {isCompactPayload ? (
              <p className="mt-3 break-words font-mono text-lg text-foreground">
                {result.payload.payload}
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Encoded payload is ready. Copy the full result or review the
                payload below.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy generated QR code result"
            onClick={onCopy}
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <img
          src={result.pngDataUrl}
          alt={`${result.payload.modeLabel} QR code preview`}
          className="mx-auto h-auto max-h-[360px] w-full max-w-[360px]"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <a
            href={result.pngDataUrl}
            download={getQrCodeGeneratorFileName(result.payload.mode, "png")}
          >
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </a>
        </Button>
        <Button asChild variant="outline">
          <a
            href={result.svgUrl}
            download={getQrCodeGeneratorFileName(result.payload.mode, "svg")}
          >
            <Download className="mr-2 h-4 w-4" />
            Download SVG
          </a>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Type" value={result.payload.modeLabel} />
        <Metric label="Characters" value={result.payload.characterCount} />
        <Metric label="Bytes" value={result.payload.byteCount} />
        <Metric
          label="Error correction"
          value={result.settings.errorCorrectionLevel}
        />
        <Metric label="Size" value={`${result.settings.size}px`} />
        <Metric label="Margin" value={result.settings.margin} />
      </div>

      {!isCompactPayload ? (
        <div className="rounded-lg border bg-muted/20 p-3">
          <p className="text-sm font-semibold text-foreground">
            Encoded payload
          </p>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-background p-3 font-mono text-sm text-foreground">
            {result.payload.payload}
          </pre>
        </div>
      ) : null}

      <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">
        Confirm the payload before printing or sharing. URLs, Wi-Fi passwords,
        contact cards, and location payloads can expose sensitive information.
      </div>

      {copied ? (
        <p className="text-sm text-muted-foreground">
          Generated QR code result copied.
        </p>
      ) : null}
    </div>
  );
}

function TextInputField({
  inputMode,
  label,
  onChange,
  placeholder,
  type = "text",
  value,
}: {
  inputMode?: "decimal" | "email" | "numeric" | "tel" | "text" | "url";
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  value: string;
}) {
  return (
    <label>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
        inputMode={inputMode}
        placeholder={placeholder}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextAreaField({
  label,
  onChange,
  rows,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  rows: number;
  value: string;
}) {
  return (
    <label>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <textarea
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ColorField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="mt-1 flex rounded-md border bg-background">
        <input
          className="h-10 w-12 shrink-0 cursor-pointer border-r bg-transparent p-1"
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-sm text-foreground"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </label>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  step,
  suffix,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step: number;
  suffix?: string;
  value: number;
}) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(event.target.value));
  };

  return (
    <label>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="mt-1 flex rounded-md border bg-background">
        <input
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-foreground"
          max={max}
          min={min}
          step={step}
          type="number"
          value={value}
          onChange={handleChange}
        />
        {suffix ? (
          <span className="border-l px-3 py-2 text-sm text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words font-mono text-sm text-foreground">
        {value}
      </p>
    </div>
  );
}

function StatusNote({
  children,
  icon,
  tone = "info",
}: {
  children: ReactNode;
  icon: ReactNode;
  tone?: "info" | "error";
}) {
  return (
    <div
      className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
        tone === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "bg-muted/25 text-muted-foreground"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}
