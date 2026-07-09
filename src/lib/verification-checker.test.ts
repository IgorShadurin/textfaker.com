import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeVerificationInput,
  getVerificationToolSpec,
  validateVerificationManifest,
  verificationToolManifest,
} from "./verification-checker";

describe("verification checker manifest", () => {
  it("contains exactly 100 source-backed base verification tools", () => {
    const issues = validateVerificationManifest();

    assert.equal(verificationToolManifest.length, 100);
    assert.deepEqual(issues, []);
  });

  it("rejects missing demand proofs, missing official sources, and blocked countries", () => {
    const broken = structuredClone(verificationToolManifest);
    broken[0] = {
      ...broken[0]!,
      allowedJurisdictions: ["Russia" as never],
      demandProofs: [],
      requirementSources: [],
      sourcePolicy: "official-required",
    };

    const issues = validateVerificationManifest(broken);

    assert.ok(
      issues.some((issue) => issue.path.includes("demandProofs")),
      "expected a demand proof issue"
    );
    assert.ok(
      issues.some((issue) => issue.path.includes("requirementSources")),
      "expected a requirement source issue"
    );
    assert.ok(
      issues.some((issue) => issue.path.includes("allowedJurisdictions")),
      "expected an allowlist issue"
    );
  });
});

describe("verification checker analysis", () => {
  it("passes a correctly sized YouTube thumbnail input", () => {
    const spec = getVerificationToolSpec(
      "youtube-thumbnail-requirements-checker"
    );
    assert.ok(spec);

    const result = analyzeVerificationInput(spec, {
      fileName: "thumbnail.jpg",
      fileSizeBytes: 900 * 1024,
      height: 720,
      width: 1280,
    });

    assert.equal(result.status, "pass");
    assert.equal(result.failedCount, 0);
    assert.match(
      result.copyText,
      /YouTube Thumbnail Requirements Checker result/
    );
    assert.match(result.copyText, /References:/);
  });

  it("fails wrong format, oversize file, dimensions, and aspect ratio", () => {
    const spec = getVerificationToolSpec(
      "youtube-thumbnail-requirements-checker"
    );
    assert.ok(spec);

    const result = analyzeVerificationInput(spec, {
      fileName: "thumbnail.gif",
      fileSizeBytes: 5 * 1024 * 1024,
      height: 400,
      width: 400,
    });

    assert.equal(result.status, "fail");
    assert.ok(result.failedCount >= 4);
  });

  it("warns when a regulated checker is missing measurable source data", () => {
    const spec = getVerificationToolSpec("passport-photo-requirements-checker");
    assert.ok(spec);

    const result = analyzeVerificationInput(spec, {
      fileName: "passport-photo.jpg",
    });

    assert.equal(spec.requiresCaution, true);
    assert.match(spec.cautionText ?? "", /official source/i);
    assert.equal(result.status, "warn");
    assert.ok(result.warnedCount > 0);
  });
});
