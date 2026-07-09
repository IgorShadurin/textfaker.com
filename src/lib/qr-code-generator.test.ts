import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  composeQrCodeGeneratorPayload,
  createQrCodeGeneratorCopyText,
  normalizeQrCodeGeneratorSettings,
  qrCodeGeneratorDefaultFields,
  qrCodeGeneratorDefaultSettings,
} from "./qr-code-generator";

describe("QR code generator helpers", () => {
  it("creates URL and text payloads with byte counts", () => {
    const urlResult = composeQrCodeGeneratorPayload({
      fields: {
        ...qrCodeGeneratorDefaultFields,
        url: "https://example.com/path",
      },
      mode: "url",
    });

    assert.equal(urlResult.modeLabel, "URL");
    assert.equal(urlResult.payload, "https://example.com/path");
    assert.equal(urlResult.characterCount, 24);
    assert.equal(urlResult.byteCount, 24);

    const textResult = composeQrCodeGeneratorPayload({
      fields: {
        ...qrCodeGeneratorDefaultFields,
        text: "hello",
      },
      mode: "text",
    });

    assert.equal(textResult.payload, "hello");
  });

  it("formats email, phone, SMS, Wi-Fi, vCard, and geo payloads", () => {
    const fields = {
      ...qrCodeGeneratorDefaultFields,
      emailAddress: "person@example.com",
      emailBody: "Hello there",
      emailSubject: "Hello QR",
      geoLabel: "Office",
      geoLatitude: "53.9223667",
      geoLongitude: "27.6238556",
      phoneNumber: "+1 (202) 555-0123",
      smsMessage: "Meet at 5",
      vcardFirstName: "Ada",
      vcardLastName: "Lovelace",
      wifiPassword: "semi;colon,pass",
      wifiSsid: "Studio:Main",
    };

    assert.equal(
      composeQrCodeGeneratorPayload({ fields, mode: "email" }).payload,
      "mailto:person@example.com?subject=Hello+QR&body=Hello+there"
    );
    assert.equal(
      composeQrCodeGeneratorPayload({ fields, mode: "phone" }).payload,
      "tel:+12025550123"
    );
    assert.equal(
      composeQrCodeGeneratorPayload({ fields, mode: "sms" }).payload,
      "SMSTO:+12025550123:Meet at 5"
    );
    assert.equal(
      composeQrCodeGeneratorPayload({ fields, mode: "wifi" }).payload,
      "WIFI:T:WPA;S:Studio\\:Main;P:semi\\;colon\\,pass;;"
    );
    assert.match(
      composeQrCodeGeneratorPayload({ fields, mode: "vcard" }).payload,
      /BEGIN:VCARD\nVERSION:3\.0\nN:Lovelace;Ada;;;\nFN:Ada Lovelace/
    );
    assert.equal(
      composeQrCodeGeneratorPayload({ fields, mode: "geo" }).payload,
      "geo:53.9223667,27.6238556?q=Office"
    );
  });

  it("validates required fields and settings before generation", () => {
    assert.throws(
      () =>
        composeQrCodeGeneratorPayload({
          fields: {
            ...qrCodeGeneratorDefaultFields,
            url: "javascript:alert(1)",
          },
          mode: "url",
        }),
      /http/
    );
    assert.throws(
      () =>
        composeQrCodeGeneratorPayload({
          fields: {
            ...qrCodeGeneratorDefaultFields,
            geoLatitude: "91",
          },
          mode: "geo",
        }),
      /Latitude/
    );
    assert.throws(
      () =>
        normalizeQrCodeGeneratorSettings({
          ...qrCodeGeneratorDefaultSettings,
          backgroundColor: "#111111",
          foregroundColor: "#111111",
        }),
      /contrast/
    );
    assert.equal(
      normalizeQrCodeGeneratorSettings({
        ...qrCodeGeneratorDefaultSettings,
        margin: 4.4,
        size: 511.7,
      }).size,
      512
    );
  });

  it("creates copy-all text for generated output", () => {
    const payload = composeQrCodeGeneratorPayload({
      fields: qrCodeGeneratorDefaultFields,
      mode: "url",
    });
    const settings = normalizeQrCodeGeneratorSettings(
      qrCodeGeneratorDefaultSettings
    );
    const copyText = createQrCodeGeneratorCopyText({ payload, settings });

    assert.match(copyText, /QR type: URL/);
    assert.match(copyText, /Encoded payload: https:\/\/textfaker\.com/);
    assert.match(copyText, /Downloads: PNG, SVG/);
  });
});
