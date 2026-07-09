import {
  getVerificationToolChecks,
  verificationToolManifest,
  type VerificationToolManifestEntry,
} from "./verification-checker";
import type { ToolDefinition, ToolReference } from "./tools";

const PREVIEW_IMAGE_SIZE = 900;

export const verificationToolDefinitions: ToolDefinition[] =
  verificationToolManifest.map(createVerificationToolDefinition);

function createVerificationToolDefinition(
  spec: VerificationToolManifestEntry
): ToolDefinition {
  const requirementSources = spec.requirementSources.map(toToolReference);
  const references = ensureThreeReferences(requirementSources, spec);
  const ruleSummary = getRuleSummary(spec);
  const cautionSection = spec.requiresCaution
    ? [
        {
          title: "Official source caution",
          paragraphs: [
            spec.cautionText ??
              "This is a preflight check only. Confirm current requirements on the official source before submitting.",
          ],
          bullets: [
            "Use this page to catch measurable upload problems before submission.",
            "Use the linked official sources to verify final current requirements.",
            "Do not treat a pass result as agency, marketplace, platform, or filing acceptance.",
          ],
        },
      ]
    : [];

  return {
    slug: spec.slug,
    name: spec.name,
    title: `${spec.name} - Browser Preflight Validator`,
    description: `${spec.name} checks measurable upload and requirement fields in your browser, then shows pass, warn, and fail items with source links.`,
    keywords: [
      spec.name.toLowerCase(),
      `${spec.name.toLowerCase()} online`,
      `${spec.name.toLowerCase()} preflight`,
      `${spec.name.toLowerCase()} validator`,
      ...spec.proofKeywords.map((keyword) => `${keyword} checker`),
    ].slice(0, 8),
    cardDescription: `Run a browser preflight for ${spec.name.toLowerCase()} with measurable checks, copy-ready results, and source references.`,
    intro: [
      `${spec.name} helps you preflight measurable file, dimension, duration, text, or upload fields before using an official or platform workflow.`,
      `The checker returns pass, warn, and fail items, a copy-all result, source references, and local repair links where a TextFaker tool can help.`,
    ],
    previewImage: {
      src: `/tools/${spec.slug}-preview.webp`,
      width: PREVIEW_IMAGE_SIZE,
      height: PREVIEW_IMAGE_SIZE,
      alt: `${spec.name} preview showing a browser preflight checklist and source-backed verification results`,
      sourcePrompt: [
        "Use case: photorealistic-natural.",
        "Asset type: compact square website tool preview image.",
        `Tool: ${spec.name}.`,
        "Primary request: a realistic verification workspace with upload cards, checklist rows, source references, and copy-ready result cues.",
        "Scene/backdrop: practical document, media, print, or platform submission desk with neutral colors and restrained status accents.",
        "Subject: hands reviewing a concise preflight result beside file cards and requirement notes.",
        "Constraints: no logos, no watermark, no readable brand names, no fake official approval seal.",
      ].join("\n"),
    },
    helperTitle: `${spec.name} Guide`,
    helperSections: [
      {
        title: "What this preflight checks",
        paragraphs: [
          `${spec.name} is a base verification utility for measurable fields, not a human review or official approval service. It reads local file metadata where the browser exposes it and accepts manual values for fields that cannot be safely inferred in the browser.`,
          ruleSummary,
        ],
        bullets: getVerificationToolChecks(spec).map(
          (check) => `${check.label}: ${check.description}`
        ),
      },
      {
        title: "How to read the result",
        paragraphs: [
          "A pass item means the provided value met the local rule. A warn item means the checker needs more source data, such as page count, DPI, duration, or pasted markup. A fail item names a measurable value that is outside the configured preflight rule.",
          "Use the copy-all button to save the full report with labels, input values, checks, and reference names. That makes it easier to compare fixes before uploading again.",
        ],
        bullets: [
          "Pass: the provided measurable value fits the configured rule.",
          "Warn: the checker needs more local data before it can decide.",
          "Fail: fix the file, dimensions, duration, text, or naming issue before submission.",
        ],
      },
      {
        title: "Sources and variants",
        paragraphs: [
          `${spec.name} stores official or standards references with the base checker. Country, region, or platform variants should be added as data presets only when their source URL, last-verified date, and allowed jurisdiction are present.`,
          getVariantSentence(spec),
        ],
        bullets: [
          `Source policy: ${spec.sourcePolicy}.`,
          `Base variant count planned: ${spec.variantsCount}.`,
          `Demand proof URLs stored: ${spec.demandProofs.length}.`,
        ],
      },
      ...cautionSection,
    ],
    references,
    comparisons: [],
    openSourceAlternatives: [],
    verification: {
      allowedJurisdictions: spec.allowedJurisdictions,
      cautionText: spec.cautionText,
      demandProofs: spec.demandProofs,
      requirementSources,
      requiresCaution: spec.requiresCaution,
      sourcePolicy: spec.sourcePolicy,
      variantsCount: spec.variantsCount,
    },
  };
}

function getRuleSummary(spec: VerificationToolManifestEntry) {
  if (spec.inputMode === "image") {
    return "Common checks include file extension, file size, pixel dimensions, and aspect ratio where the requirement can be measured from the selected file or entered dimensions.";
  }
  if (spec.inputMode === "pdf") {
    return "Common checks include PDF extension, file size, page count, and attachment name length. Content-level claims such as flattening or encryption are shown as preflight prompts unless the browser can verify them directly.";
  }
  if (spec.inputMode === "subtitle") {
    return "Common checks include caption text size and timestamp structure. Reading speed, line length, overlap, and encoding checks can be expanded as parser presets without creating new page components.";
  }
  if (spec.inputMode === "audio" || spec.inputMode === "video") {
    return "Common checks include extension, file size, duration, dimensions, and bitrate when browser metadata is available or entered manually.";
  }
  if (spec.inputMode === "web") {
    return "Common checks inspect pasted markup, metadata, manifest text, robots text, sitemap snippets, or measured contrast values.";
  }
  if (spec.inputMode === "print") {
    return "Common checks include print resolution, dimensions, contrast, and file format fields that can be measured before a production handoff.";
  }
  return "Common checks include file format, file size, name length, and text or page-count values that can be measured before upload.";
}

function getVariantSentence(spec: VerificationToolManifestEntry) {
  if (spec.allowedJurisdictions.length > 0) {
    return `Allowed jurisdictions for planned variants are limited to: ${spec.allowedJurisdictions.join(
      ", "
    )}.`;
  }
  return "This base checker does not publish country variants unless a future preset includes an approved jurisdiction and source-backed rules.";
}

function ensureThreeReferences(
  references: ToolReference[],
  spec: VerificationToolManifestEntry
) {
  const fallbackReferences: ToolReference[] = [
    {
      label: "MDN File API",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/File",
      description:
        "Browser API reference for reading local file names, sizes, and file objects.",
    },
    {
      label: "MDN Clipboard API",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API",
      description:
        "Browser API reference for copying preflight reports from the result panel.",
    },
    {
      label: "MDN createImageBitmap",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap",
      description:
        "Browser API reference for decoding local images and reading pixel dimensions.",
    },
  ];

  const unique = new Map<string, ToolReference>();
  for (const reference of [...references, ...fallbackReferences]) {
    unique.set(reference.url, reference);
  }

  return Array.from(unique.values()).slice(
    0,
    Math.max(3, Math.min(5, spec.requirementSources.length + 2))
  );
}

function toToolReference(
  source: VerificationToolManifestEntry["requirementSources"][number]
) {
  return {
    description: source.description,
    label: source.label,
    url: source.url,
  };
}
