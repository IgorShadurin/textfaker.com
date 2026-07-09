export const verificationAllowedJurisdictions = [
  "US",
  "UK",
  "Canada",
  "Australia",
  "New Zealand",
  "India",
  "Japan",
  "China",
  "Singapore",
  "UAE",
  "Saudi Arabia",
  "Mexico",
  "Brazil",
  "France",
  "Germany",
  "Italy",
  "Spain",
  "Netherlands",
  "Belgium",
  "Austria",
  "Portugal",
  "Greece",
  "Ireland",
  "Sweden",
  "Norway",
  "Denmark",
  "Finland",
  "Switzerland",
  "Poland",
  "Czechia",
  "Hungary",
  "Schengen area",
] as const;

export type VerificationJurisdiction =
  (typeof verificationAllowedJurisdictions)[number];

export type VerificationInputMode =
  | "audio"
  | "document"
  | "image"
  | "media"
  | "pdf"
  | "print"
  | "subtitle"
  | "text"
  | "video"
  | "web";

export type VerificationSourcePolicy =
  | "general"
  | "official-preferred"
  | "official-required";

export type VerificationSourceProfile =
  | "application-upload"
  | "government-photo"
  | "marketplace"
  | "media-delivery"
  | "pdf-document"
  | "print-production"
  | "social-platform"
  | "subtitle-caption"
  | "tax-business"
  | "web-seo";

export type VerificationRequirementSource = {
  description: string;
  label: string;
  url: string;
};

export type VerificationRepairLink = {
  href: string;
  label: string;
};

export type VerificationToolManifestEntry = {
  allowedJurisdictions: VerificationJurisdiction[];
  category: string;
  cautionText?: string;
  demandProofs: string[];
  inputMode: VerificationInputMode;
  name: string;
  proofKeywords: string[];
  repairLinks: VerificationRepairLink[];
  requirementSources: VerificationRequirementSource[];
  requiresCaution: boolean;
  slug: string;
  sourcePolicy: VerificationSourcePolicy;
  sourceProfile: VerificationSourceProfile;
  variantsCount: number;
};

export type VerificationCheckDefinition =
  | {
      allowedExtensions: string[];
      description: string;
      key: string;
      kind: "allowed-extension";
      label: string;
    }
  | {
      description: string;
      key: string;
      kind: "aspect-ratio";
      label: string;
      ratioHeight: number;
      ratioWidth: number;
      tolerancePercent: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-bitrate";
      label: string;
      maxKbps: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-duration";
      label: string;
      maxSeconds: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-file-size";
      label: string;
      maxBytes: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-name-length";
      label: string;
      maxChars: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-pages";
      label: string;
      maxPages: number;
    }
  | {
      description: string;
      key: string;
      kind: "max-text-length";
      label: string;
      maxChars: number;
    }
  | {
      description: string;
      key: string;
      kind: "min-contrast";
      label: string;
      minRatio: number;
    }
  | {
      description: string;
      key: string;
      kind: "min-dimensions";
      label: string;
      minHeight: number;
      minWidth: number;
    }
  | {
      description: string;
      key: string;
      kind: "min-dpi";
      label: string;
      minDpi: number;
    }
  | {
      description: string;
      expectedHeight: number;
      expectedWidth: number;
      key: string;
      kind: "target-dimensions";
      label: string;
      tolerancePx: number;
    }
  | {
      description: string;
      key: string;
      kind: "text-pattern";
      label: string;
      missingMessage: string;
      pattern: string;
    };

export type VerificationInput = {
  bitrateKbps?: number;
  contrastRatio?: number;
  dpi?: number;
  durationSeconds?: number;
  fileName?: string;
  fileSizeBytes?: number;
  height?: number;
  pageCount?: number;
  text?: string;
  width?: number;
};

export type VerificationCheckResult = {
  detail: string;
  key: string;
  label: string;
  status: "fail" | "pass" | "warn";
};

export type VerificationAnalysis = {
  checks: VerificationCheckResult[];
  copyText: string;
  failedCount: number;
  passedCount: number;
  status: "fail" | "pass" | "warn";
  summary: string;
  warnedCount: number;
};

export type VerificationManifestIssue = {
  message: string;
  path: string;
};

const GOVERNMENT_JURISDICTIONS: VerificationJurisdiction[] = [
  "US",
  "UK",
  "Canada",
  "Australia",
  "New Zealand",
  "India",
  "Japan",
  "China",
  "Singapore",
  "UAE",
  "Saudi Arabia",
  "Mexico",
  "Brazil",
  "France",
  "Germany",
  "Italy",
  "Spain",
  "Netherlands",
  "Belgium",
  "Austria",
  "Portugal",
  "Greece",
  "Ireland",
  "Sweden",
  "Norway",
  "Denmark",
  "Finland",
  "Switzerland",
  "Poland",
  "Schengen area",
];

const SOURCE_SETS: Record<
  VerificationSourceProfile,
  VerificationRequirementSource[]
> = {
  "application-upload": [
    {
      label: "U.S. Digital Photo Upload Guidance",
      url: "https://travel.state.gov/en/passports/renew-replace/online/upload-digital-photo.html",
      description:
        "Official State Department guidance for digital passport-photo upload quality, background, and file handling.",
    },
    {
      label: "GOV.UK Digital Passport Photo Rules",
      url: "https://www.gov.uk/photos-for-passports",
      description:
        "Official UK passport guidance for digital photo dimensions, size, and image quality.",
    },
    {
      label: "Indian Visa Photo Requirements",
      url: "https://indianvisaonline.gov.in/visa/Photo_requirements.html",
      description:
        "Official Indian visa photo-upload guidance for applicant photo files.",
    },
  ],
  "government-photo": [
    {
      label: "U.S. Passport Photo Requirements",
      url: "https://travel.state.gov/en/passports/apply/help/photos.html",
      description:
        "Official State Department passport-photo rules for U.S. passport applications.",
    },
    {
      label: "U.S. Visa Digital Image Requirements",
      url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html",
      description:
        "Official State Department digital image requirements for U.S. visa photo uploads.",
    },
    {
      label: "GOV.UK Passport Photo Rules",
      url: "https://www.gov.uk/photos-for-passports",
      description:
        "Official UK passport photo guidance for digital and printed passport photos.",
    },
  ],
  marketplace: [
    {
      label: "Amazon Product Image Guide",
      url: "https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US",
      description:
        "Official Amazon Seller Central guidance for product image content requirements.",
    },
    {
      label: "eBay Picture Policy",
      url: "https://www.ebay.com/help/policies/listing-policies/picture-policy?id=4370",
      description:
        "Official eBay policy for listing photos and minimum image expectations.",
    },
    {
      label: "Etsy Image Requirements",
      url: "https://help.etsy.com/hc/en-us/articles/115015663347-Requirements-and-Best-Practices-for-Images-in-Your-Etsy-Shop",
      description:
        "Official Etsy help page for listing image requirements and best practices.",
    },
  ],
  "media-delivery": [
    {
      label: "ACX Audio Submission Requirements",
      url: "https://help.acx.com/s/article/what-are-the-acx-audio-submission-requirements",
      description:
        "Official ACX audiobook audio submission requirements for file format and technical checks.",
    },
    {
      label: "Apple Podcasts Audio Requirements",
      url: "https://podcasters.apple.com/support/893-audio-requirements",
      description:
        "Official Apple Podcasts guidance for audio requirements and loudness metadata.",
    },
    {
      label: "TikTok In-Feed Ad Specs",
      url: "https://ads.tiktok.com/help/article/tiktok-auction-in-feed-ads",
      description:
        "Official TikTok Ads guidance for in-feed ad creative specs and safe-zone files.",
    },
  ],
  "pdf-document": [
    {
      label: "PDF Association PDF/A Competence Center",
      url: "https://pdfa.org/resource/iso-19005-pdfa/",
      description:
        "Industry reference for PDF/A conformance and ISO 19005 background.",
    },
    {
      label: "Adobe Acrobat PDF File Properties",
      url: "https://helpx.adobe.com/acrobat/using/pdf-properties-metadata.html",
      description:
        "Adobe documentation for PDF properties and metadata used during document preflight.",
    },
    {
      label: "MDN File API",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/File",
      description:
        "Browser API reference for reading user-selected files locally before upload.",
    },
  ],
  "print-production": [
    {
      label: "USPS Cards and Postcards",
      url: "https://pe.usps.com/businessmail101?ViewName=Cards",
      description:
        "USPS business mail reference for postcard and card mailing dimensions.",
    },
    {
      label: "GS1 Barcode Standards",
      url: "https://www.gs1.org/standards/barcodes",
      description:
        "Official GS1 overview of barcode standards and implementation guidance.",
    },
    {
      label: "ISO 12647 Print Standards",
      url: "https://www.iso.org/standard/66426.html",
      description:
        "ISO reference for process-control standards used in print production workflows.",
    },
  ],
  "social-platform": [
    {
      label: "YouTube Thumbnail Help",
      url: "https://support.google.com/youtube/answer/72431?hl=en",
      description:
        "Official YouTube Help guidance for adding custom video thumbnails.",
    },
    {
      label: "LinkedIn Single Image Ad Specs",
      url: "https://www.linkedin.com/help/lms/answer/a426534/single-image-ads-advertising-specifications?lang=en",
      description:
        "Official LinkedIn Marketing Solutions specs for single image ads.",
    },
    {
      label: "TikTok In-Feed Ad Specs",
      url: "https://ads.tiktok.com/help/article/tiktok-auction-in-feed-ads",
      description:
        "Official TikTok Ads guidance for video creative specs and safe-zone files.",
    },
  ],
  "subtitle-caption": [
    {
      label: "W3C WebVTT Specification",
      url: "https://www.w3.org/TR/webvtt1/",
      description:
        "Official W3C specification for the Web Video Text Tracks format.",
    },
    {
      label: "YouTube Caption File Formats",
      url: "https://support.google.com/youtube/answer/2734698?hl=en",
      description:
        "Official YouTube Help page describing supported subtitle and closed-caption files.",
    },
    {
      label: "MDN WebVTT Format",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format",
      description:
        "Developer reference for WebVTT syntax and browser subtitle behavior.",
    },
  ],
  "tax-business": [
    {
      label: "IRS IRIS",
      url: "https://www.irs.gov/filing/e-file-information-returns-with-iris",
      description:
        "Official IRS page for the Information Returns Intake System and CSV upload workflows.",
    },
    {
      label: "IRS Publication 5717",
      url: "https://www.irs.gov/pub/irs-pdf/p5717.pdf",
      description:
        "IRS publication covering IRIS portal CSV upload workflow details.",
    },
    {
      label: "FinCEN BOI E-Filing",
      url: "https://boiefiling.fincen.gov/",
      description:
        "Official FinCEN portal for beneficial ownership information filing workflows.",
    },
  ],
  "web-seo": [
    {
      label: "Open Graph Protocol",
      url: "https://ogp.me/",
      description:
        "Official Open Graph protocol reference for social preview metadata.",
    },
    {
      label: "Google Search Central Sitemaps",
      url: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps",
      description:
        "Official Google guidance for sitemap index and sitemap size limits.",
    },
    {
      label: "W3C WCAG Contrast Minimum",
      url: "https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html",
      description:
        "Official W3C understanding document for WCAG color contrast minimums.",
    },
  ],
};

const DEMAND_PROOF_SETS: Record<VerificationSourceProfile, string[]> = {
  "application-upload": [
    "https://travel.stackexchange.com/questions/tagged/visas",
    "https://www.reddit.com/r/immigration/",
  ],
  "government-photo": [
    "https://travel.stackexchange.com/questions/tagged/passports",
    "https://www.reddit.com/r/Passports/",
  ],
  marketplace: [
    "https://community.ebay.com/t5/Selling/bd-p/selling-db",
    "https://www.reddit.com/r/EtsySellers/",
  ],
  "media-delivery": [
    "https://www.reddit.com/r/podcasting/",
    "https://video.stackexchange.com/questions/tagged/video",
  ],
  "pdf-document": [
    "https://community.adobe.com/t5/acrobat-discussions/bd-p/acrobat",
    "https://stackoverflow.com/questions/tagged/pdf",
  ],
  "print-production": [
    "https://graphicdesign.stackexchange.com/questions/tagged/print-design",
    "https://www.reddit.com/r/CommercialPrinting/",
  ],
  "social-platform": [
    "https://support.google.com/youtube/community?hl=en",
    "https://www.reddit.com/r/socialmedia/",
  ],
  "subtitle-caption": [
    "https://video.stackexchange.com/questions/tagged/subtitles",
    "https://www.reddit.com/r/editors/",
  ],
  "tax-business": [
    "https://www.reddit.com/r/tax/",
    "https://money.stackexchange.com/questions/tagged/taxes",
  ],
  "web-seo": [
    "https://support.google.com/webmasters/community?hl=en",
    "https://stackoverflow.com/questions/tagged/seo",
  ],
};

const ROWS = `
Identity / Travel Photo Validators|official-document-photo-requirements-checker|30|image|government-photo|true
Identity / Travel Photo Validators|passport-photo-requirements-checker|25|image|government-photo|true
Identity / Travel Photo Validators|visa-photo-requirements-checker|20|image|government-photo|true
Identity / Travel Photo Validators|residence-permit-photo-checker|12|image|government-photo|true
Identity / Travel Photo Validators|citizenship-photo-requirements-checker|8|image|government-photo|true
Identity / Travel Photo Validators|green-card-photo-checker|1|image|government-photo|true
Identity / Travel Photo Validators|dv-lottery-photo-checker|1|image|government-photo|true
Identity / Travel Photo Validators|passport-photo-shadow-lighting-checker|0|image|government-photo|true
Identity / Travel Photo Validators|passport-photo-eyes-glasses-checker|0|image|government-photo|true
Identity / Travel Photo Validators|passport-photo-child-infant-checker|10|image|government-photo|true
Application Upload Asset Validators|government-portal-photo-upload-checker|15|image|application-upload|true
Application Upload Asset Validators|application-signature-upload-checker|0|image|application-upload|true
Application Upload Asset Validators|photo-signature-combined-requirements-checker|0|image|application-upload|true
Application Upload Asset Validators|id-photo-file-size-format-checker|0|image|application-upload|true
Application Upload Asset Validators|head-size-eye-line-ratio-checker|0|image|application-upload|true
Application Upload Asset Validators|face-centered-photo-checker|0|image|application-upload|true
Application Upload Asset Validators|plain-background-photo-checker|0|image|application-upload|true
Application Upload Asset Validators|photo-dpi-print-size-checker|0|image|application-upload|true
Application Upload Asset Validators|application-zip-upload-pack-checker|0|document|application-upload|true
Application Upload Asset Validators|document-scan-upload-readiness-checker|0|image|application-upload|true
PDF / Document Submission Validators|pdf-upload-size-limit-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-page-size-requirements-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-password-encryption-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-form-flattening-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-attachment-name-length-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-a-compliance-preflight-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-image-resolution-preflight-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-blank-page-preflight-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-color-vs-grayscale-print-checker|0|pdf|pdf-document|false
PDF / Document Submission Validators|pdf-scanned-text-readability-checker|0|pdf|pdf-document|false
Tax / Business Filing Preflight Validators|irs-pdf-attachment-name-checker|0|pdf|tax-business|true
Tax / Business Filing Preflight Validators|irs-information-return-csv-format-checker|0|text|tax-business|true
Tax / Business Filing Preflight Validators|tax-document-pdf-preflight-checker|0|pdf|tax-business|true
Tax / Business Filing Preflight Validators|w9-form-completeness-preflight-checker|0|pdf|tax-business|true
Tax / Business Filing Preflight Validators|w8-form-completeness-preflight-checker|0|pdf|tax-business|true
Tax / Business Filing Preflight Validators|1099-recipient-csv-preflight-checker|0|text|tax-business|true
Tax / Business Filing Preflight Validators|invoice-pdf-submission-checker|0|pdf|tax-business|true
Tax / Business Filing Preflight Validators|expense-receipt-scan-checker|0|image|tax-business|true
Tax / Business Filing Preflight Validators|business-license-upload-file-checker|0|document|tax-business|true
Tax / Business Filing Preflight Validators|beneficial-ownership-id-upload-preflight-checker|0|image|tax-business|true
Marketplace Image Validators|amazon-main-image-requirements-checker|0|image|marketplace|false
Marketplace Image Validators|amazon-secondary-image-checker|0|image|marketplace|false
Marketplace Image Validators|ebay-photo-policy-checker|0|image|marketplace|false
Marketplace Image Validators|etsy-listing-photo-requirements-checker|0|image|marketplace|false
Marketplace Image Validators|shopify-product-media-checker|0|image|marketplace|false
Marketplace Image Validators|walmart-marketplace-image-checker|0|image|marketplace|false
Marketplace Image Validators|poshmark-listing-photo-checker|0|image|marketplace|false
Marketplace Image Validators|depop-listing-photo-checker|0|image|marketplace|false
Marketplace Image Validators|vinted-listing-photo-checker|0|image|marketplace|false
Marketplace Image Validators|marketplace-white-background-checker|0|image|marketplace|false
Social / Ads / Creator Requirement Validators|youtube-thumbnail-requirements-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|youtube-channel-banner-safe-area-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|meta-reels-stories-safe-zone-checker|0|video|social-platform|false
Social / Ads / Creator Requirement Validators|instagram-profile-grid-crop-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|tiktok-vertical-video-safe-zone-checker|0|video|social-platform|false
Social / Ads / Creator Requirement Validators|linkedin-ad-image-spec-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|pinterest-pin-image-spec-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|snapchat-ad-safe-zone-checker|0|video|social-platform|false
Social / Ads / Creator Requirement Validators|twitch-emote-badge-size-checker|0|image|social-platform|false
Social / Ads / Creator Requirement Validators|discord-emoji-sticker-requirements-checker|0|image|social-platform|false
Print / Production Validators|business-card-bleed-safe-zone-checker|0|print|print-production|false
Print / Production Validators|postcard-mailing-size-checker|0|print|print-production|false
Print / Production Validators|flyer-print-bleed-checker|0|print|print-production|false
Print / Production Validators|label-sheet-alignment-checker|0|print|print-production|false
Print / Production Validators|sticker-cutline-margin-checker|0|print|print-production|false
Print / Production Validators|qr-code-print-size-contrast-checker|0|print|print-production|false
Print / Production Validators|barcode-quiet-zone-checker|0|print|print-production|false
Print / Production Validators|book-cover-spine-width-checker|0|print|print-production|false
Print / Production Validators|print-ready-cmyk-rgb-profile-checker|0|print|print-production|false
Print / Production Validators|image-resolution-for-print-checker|0|print|print-production|false
Subtitle / Caption Requirement Validators|youtube-caption-file-checker|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|webvtt-spec-validator|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|srt-format-validator|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|subtitle-reading-speed-validator|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|subtitle-line-length-validator|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|caption-overlap-gap-checker|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|caption-accessibility-style-checker|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|subtitle-encoding-line-ending-checker|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|caption-csv-import-checker|0|subtitle|subtitle-caption|false
Subtitle / Caption Requirement Validators|transcript-timestamp-readability-checker|0|subtitle|subtitle-caption|false
Audio / Video Delivery Validators|podcast-loudness-requirements-checker|0|audio|media-delivery|false
Audio / Video Delivery Validators|audiobook-audio-spec-checker|0|audio|media-delivery|false
Audio / Video Delivery Validators|video-upload-codec-container-checker|0|video|media-delivery|false
Audio / Video Delivery Validators|video-bitrate-file-size-preflight-checker|0|video|media-delivery|false
Audio / Video Delivery Validators|video-aspect-ratio-platform-checker|0|video|media-delivery|false
Audio / Video Delivery Validators|short-form-video-duration-checker|0|video|media-delivery|false
Audio / Video Delivery Validators|audio-peak-clipping-checker|0|audio|media-delivery|false
Audio / Video Delivery Validators|mp3-id3-tag-completeness-checker|0|audio|media-delivery|false
Audio / Video Delivery Validators|album-art-size-format-checker|0|image|media-delivery|false
Audio / Video Delivery Validators|video-thumbnail-frame-quality-checker|0|image|media-delivery|false
Web / SEO / Data Requirement Validators|open-graph-meta-tag-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|twitter-x-card-meta-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|schema-org-json-ld-validator|0|web|web-seo|false
Web / SEO / Data Requirement Validators|robots-txt-directive-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|sitemap-url-limit-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|hreflang-return-tag-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|favicon-app-icon-requirements-checker|0|image|web-seo|false
Web / SEO / Data Requirement Validators|web-manifest-icon-purpose-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|wcag-color-contrast-checker|0|web|web-seo|false
Web / SEO / Data Requirement Validators|email-html-size-compatibility-checker|0|web|web-seo|false
`;

const WORD_OVERRIDES: Record<string, string> = {
  acx: "ACX",
  amazon: "Amazon",
  audiobook: "Audiobook",
  barcode: "Barcode",
  csv: "CSV",
  discord: "Discord",
  dpi: "DPI",
  dv: "DV",
  ebay: "eBay",
  etsy: "Etsy",
  html: "HTML",
  id: "ID",
  id3: "ID3",
  irs: "IRS",
  json: "JSON",
  ld: "LD",
  linkedin: "LinkedIn",
  marketplace: "Marketplace",
  meta: "Meta",
  mp3: "MP3",
  pdf: "PDF",
  poshmark: "Poshmark",
  qr: "QR",
  rgb: "RGB",
  cmyk: "CMYK",
  schema: "Schema",
  seo: "SEO",
  shopify: "Shopify",
  snapchat: "Snapchat",
  srt: "SRT",
  tiktok: "TikTok",
  twitch: "Twitch",
  twitter: "Twitter",
  vinted: "Vinted",
  walmart: "Walmart",
  w8: "W-8",
  w9: "W-9",
  wcag: "WCAG",
  webvtt: "WebVTT",
  x: "X",
  youtube: "YouTube",
};

const NAME_OVERRIDES: Record<string, string> = {
  "1099-recipient-csv-preflight-checker":
    "1099 Recipient CSV Preflight Checker",
  "dv-lottery-photo-checker": "DV Lottery Photo Checker",
  "mp3-id3-tag-completeness-checker": "MP3 ID3 Tag Completeness Checker",
  "pdf-a-compliance-preflight-checker": "PDF/A Compliance Preflight Checker",
  "schema-org-json-ld-validator": "Schema.org JSON-LD Validator",
  "twitter-x-card-meta-checker": "Twitter/X Card Meta Checker",
};

const LEGAL_CAUTION =
  "This is a browser preflight check, not legal, tax, immigration, or government filing advice. Confirm the current requirements on the official source before submitting an application, tax filing, or regulated upload.";

const GENERAL_CAUTION =
  "This is a browser preflight check. Platform and agency rules can change, so confirm the current requirements on the official source before relying on the result.";

function titleFromSlug(slug: string) {
  const override = NAME_OVERRIDES[slug];
  if (override) return override;

  return slug
    .split("-")
    .map(
      (word) =>
        WORD_OVERRIDES[word] ?? `${word[0]?.toUpperCase()}${word.slice(1)}`
    )
    .join(" ");
}

function sourcePolicyForProfile(
  profile: VerificationSourceProfile
): VerificationSourcePolicy {
  if (profile === "pdf-document" || profile === "print-production") {
    return "official-preferred";
  }
  return "official-required";
}

function allowedJurisdictionsForProfile(
  profile: VerificationSourceProfile,
  variantsCount: number
): VerificationJurisdiction[] {
  if (profile !== "government-photo" && profile !== "application-upload") {
    return [];
  }
  if (variantsCount <= 0) {
    return [];
  }
  return GOVERNMENT_JURISDICTIONS.slice(0, variantsCount);
}

function repairLinksForSlug(slug: string): VerificationRepairLink[] {
  const links: VerificationRepairLink[] = [];
  if (
    /dpi|print|bleed|resolution|photo|image|thumbnail|marketplace/.test(slug)
  ) {
    links.push({
      href: "/tools/image-dimensions-checker",
      label: "Check image dimensions",
    });
  }
  if (/dpi|ppi|print/.test(slug)) {
    links.push({
      href: "/tools/dpi-ppi-metadata-checker",
      label: "Inspect DPI/PPI metadata",
    });
  }
  if (/cmyk|rgb|profile|color/.test(slug)) {
    links.push({
      href: "/tools/cmyk-vs-rgb-detector",
      label: "Check CMYK vs RGB",
    });
  }
  if (/srt|webvtt|subtitle|caption/.test(slug)) {
    links.push({
      href: "/tools/srt-to-vtt-converter",
      label: "Convert SRT to VTT",
    });
  }
  if (/qr/.test(slug)) {
    links.push({
      href: "/tools/qr-code-generator",
      label: "Generate a clean QR code",
    });
  }
  return links.slice(0, 3);
}

function parseManifestRows(): VerificationToolManifestEntry[] {
  return ROWS.trim()
    .split("\n")
    .map((line) => {
      const [category, slug, variants, inputMode, sourceProfile, caution] =
        line.split("|");
      const profile = sourceProfile as VerificationSourceProfile;
      const variantsCount = Number(variants);
      const requiresCaution = caution === "true";
      return {
        allowedJurisdictions: allowedJurisdictionsForProfile(
          profile,
          variantsCount
        ),
        category,
        cautionText: requiresCaution
          ? profile === "tax-business" ||
            profile === "government-photo" ||
            profile === "application-upload"
            ? LEGAL_CAUTION
            : GENERAL_CAUTION
          : undefined,
        demandProofs: DEMAND_PROOF_SETS[profile],
        inputMode: inputMode as VerificationInputMode,
        name: titleFromSlug(slug),
        proofKeywords: slug
          .split("-")
          .filter(
            (word) => !["checker", "validator", "preflight"].includes(word)
          )
          .slice(0, 5),
        repairLinks: repairLinksForSlug(slug),
        requirementSources: SOURCE_SETS[profile],
        requiresCaution,
        slug,
        sourcePolicy: sourcePolicyForProfile(profile),
        sourceProfile: profile,
        variantsCount,
      };
    });
}

export const verificationToolManifest = parseManifestRows();

export function isVerificationToolSlug(slug: string) {
  return verificationToolManifest.some((tool) => tool.slug === slug);
}

export function getVerificationToolSpec(slug: string) {
  return verificationToolManifest.find((tool) => tool.slug === slug);
}

export function getVerificationToolChecks(
  spec: VerificationToolManifestEntry
): VerificationCheckDefinition[] {
  const special = specialChecksForSlug(spec.slug);
  if (special.length > 0) return special;

  if (spec.sourceProfile === "government-photo") {
    return [
      allowedExtensionCheck(["jpg", "jpeg"], "JPEG photo format"),
      maxFileSizeCheck(10 * 1024 * 1024),
      minDimensionsCheck(600, 600),
      aspectRatioCheck(1, 1, 4),
    ];
  }

  if (spec.sourceProfile === "application-upload") {
    return [
      allowedExtensionCheck(
        ["jpg", "jpeg", "png", "pdf", "zip"],
        "Allowed upload format"
      ),
      maxFileSizeCheck(10 * 1024 * 1024),
      maxNameLengthCheck(80),
      minDimensionsCheck(300, 300),
    ];
  }

  if (spec.sourceProfile === "pdf-document") {
    return [
      allowedExtensionCheck(["pdf"], "PDF file format"),
      maxFileSizeCheck(25 * 1024 * 1024),
      maxNameLengthCheck(120),
      maxPagesCheck(100),
    ];
  }

  if (spec.sourceProfile === "tax-business") {
    return [
      allowedExtensionCheck(
        ["pdf", "csv", "jpg", "jpeg", "png"],
        "Filing upload format"
      ),
      maxFileSizeCheck(25 * 1024 * 1024),
      maxNameLengthCheck(64),
      maxPagesCheck(50),
    ];
  }

  if (spec.sourceProfile === "marketplace") {
    return [
      allowedExtensionCheck(
        ["jpg", "jpeg", "png", "webp"],
        "Marketplace image format"
      ),
      maxFileSizeCheck(10 * 1024 * 1024),
      minDimensionsCheck(1000, 1000),
      aspectRatioCheck(1, 1, 8),
    ];
  }

  if (spec.sourceProfile === "social-platform") {
    return [
      allowedExtensionCheck(
        ["jpg", "jpeg", "png", "webp", "mp4", "mov"],
        "Platform upload format"
      ),
      maxFileSizeCheck(50 * 1024 * 1024),
      minDimensionsCheck(720, 720),
      maxDurationCheck(60),
    ];
  }

  if (spec.sourceProfile === "print-production") {
    return [
      allowedExtensionCheck(
        ["pdf", "jpg", "jpeg", "png", "tif", "tiff"],
        "Print asset format"
      ),
      minDpiCheck(300),
      minDimensionsCheck(900, 900),
      minContrastCheck(4.5),
    ];
  }

  if (spec.sourceProfile === "subtitle-caption") {
    return [
      allowedExtensionCheck(
        ["srt", "vtt", "txt", "csv"],
        "Caption text format"
      ),
      maxFileSizeCheck(2 * 1024 * 1024),
      maxTextLengthCheck(200000),
      textPatternCheck(
        "(-->|WEBVTT|\\d{2}:\\d{2}:\\d{2})",
        "Timestamp structure",
        "Add caption timestamps such as WEBVTT cues or SRT time ranges."
      ),
    ];
  }

  if (spec.sourceProfile === "media-delivery") {
    return [
      allowedExtensionCheck(
        ["mp3", "wav", "m4a", "mp4", "mov", "jpg", "jpeg", "png"],
        "Media upload format"
      ),
      maxFileSizeCheck(500 * 1024 * 1024),
      maxDurationCheck(7200),
      maxBitrateCheck(50000),
    ];
  }

  return [
    maxTextLengthCheck(200000),
    textPatternCheck(
      "[a-zA-Z0-9]",
      "Non-empty text",
      "Paste markup, metadata, or manifest text to check."
    ),
    maxFileSizeCheck(50 * 1024 * 1024),
    maxNameLengthCheck(120),
  ];
}

function specialChecksForSlug(slug: string): VerificationCheckDefinition[] {
  if (slug === "youtube-thumbnail-requirements-checker") {
    return [
      allowedExtensionCheck(["jpg", "jpeg", "png"], "YouTube thumbnail format"),
      maxFileSizeCheck(2 * 1024 * 1024),
      targetDimensionsCheck(1280, 720, 20),
      aspectRatioCheck(16, 9, 2),
    ];
  }
  if (slug === "youtube-channel-banner-safe-area-checker") {
    return [
      allowedExtensionCheck(["jpg", "jpeg", "png"], "YouTube banner format"),
      maxFileSizeCheck(6 * 1024 * 1024),
      minDimensionsCheck(2560, 1440),
      aspectRatioCheck(16, 9, 4),
    ];
  }
  if (slug === "instagram-profile-grid-crop-checker") {
    return [
      allowedExtensionCheck(
        ["jpg", "jpeg", "png", "webp"],
        "Instagram image format"
      ),
      minDimensionsCheck(1080, 1080),
      aspectRatioCheck(1, 1, 5),
      maxFileSizeCheck(30 * 1024 * 1024),
    ];
  }
  if (slug === "tiktok-vertical-video-safe-zone-checker") {
    return [
      allowedExtensionCheck(["mp4", "mov"], "TikTok video format"),
      minDimensionsCheck(540, 960),
      aspectRatioCheck(9, 16, 4),
      maxFileSizeCheck(500 * 1024 * 1024),
    ];
  }
  if (slug === "linkedin-ad-image-spec-checker") {
    return [
      allowedExtensionCheck(
        ["jpg", "jpeg", "png", "gif"],
        "LinkedIn image format"
      ),
      maxFileSizeCheck(5 * 1024 * 1024),
      minDimensionsCheck(401, 401),
      maxNameLengthCheck(120),
    ];
  }
  if (slug === "pinterest-pin-image-spec-checker") {
    return [
      allowedExtensionCheck(["jpg", "jpeg", "png"], "Pinterest image format"),
      minDimensionsCheck(1000, 1500),
      aspectRatioCheck(2, 3, 6),
      maxFileSizeCheck(20 * 1024 * 1024),
    ];
  }
  if (slug === "twitch-emote-badge-size-checker") {
    return [
      allowedExtensionCheck(["png", "gif"], "Twitch emote or badge format"),
      targetDimensionsCheck(112, 112, 4),
      aspectRatioCheck(1, 1, 2),
      maxFileSizeCheck(1 * 1024 * 1024),
    ];
  }
  if (slug === "discord-emoji-sticker-requirements-checker") {
    return [
      allowedExtensionCheck(
        ["png", "jpg", "jpeg", "gif", "webp"],
        "Discord asset format"
      ),
      targetDimensionsCheck(128, 128, 8),
      aspectRatioCheck(1, 1, 4),
      maxFileSizeCheck(512 * 1024),
    ];
  }
  if (slug === "podcast-loudness-requirements-checker") {
    return [
      allowedExtensionCheck(["mp3", "wav", "m4a"], "Podcast audio format"),
      maxDurationCheck(14400),
      maxBitrateCheck(320),
      maxFileSizeCheck(250 * 1024 * 1024),
    ];
  }
  if (slug === "audiobook-audio-spec-checker") {
    return [
      allowedExtensionCheck(["mp3"], "Audiobook MP3 format"),
      maxDurationCheck(7200),
      maxBitrateCheck(320),
      maxFileSizeCheck(170 * 1024 * 1024),
    ];
  }
  if (slug === "album-art-size-format-checker") {
    return [
      allowedExtensionCheck(["jpg", "jpeg", "png"], "Album art image format"),
      minDimensionsCheck(1400, 1400),
      aspectRatioCheck(1, 1, 2),
      maxFileSizeCheck(10 * 1024 * 1024),
    ];
  }
  if (slug === "open-graph-meta-tag-checker") {
    return [
      textPatternCheck(
        "property=[\"']og:title[\"']",
        "og:title",
        "Add an og:title meta tag."
      ),
      textPatternCheck(
        "property=[\"']og:description[\"']",
        "og:description",
        "Add an og:description meta tag."
      ),
      textPatternCheck(
        "property=[\"']og:image[\"']",
        "og:image",
        "Add an og:image meta tag."
      ),
      maxTextLengthCheck(200000),
    ];
  }
  if (slug === "twitter-x-card-meta-checker") {
    return [
      textPatternCheck(
        "name=[\"']twitter:card[\"']",
        "twitter:card",
        "Add a twitter:card meta tag."
      ),
      textPatternCheck(
        "name=[\"']twitter:title[\"']",
        "twitter:title",
        "Add a twitter:title meta tag."
      ),
      textPatternCheck(
        "name=[\"']twitter:image[\"']",
        "twitter:image",
        "Add a twitter:image meta tag."
      ),
      maxTextLengthCheck(200000),
    ];
  }
  if (slug === "schema-org-json-ld-validator") {
    return [
      textPatternCheck(
        "application/ld\\+json",
        "JSON-LD script",
        "Add a script tag with application/ld+json."
      ),
      textPatternCheck(
        "@context",
        "Schema context",
        "Include an @context value."
      ),
      textPatternCheck("@type", "Schema type", "Include an @type value."),
      maxTextLengthCheck(200000),
    ];
  }
  if (slug === "robots-txt-directive-checker") {
    return [
      textPatternCheck(
        "User-agent\\s*:",
        "User-agent directive",
        "Add at least one User-agent directive."
      ),
      textPatternCheck(
        "(Allow|Disallow)\\s*:",
        "Allow or Disallow directive",
        "Add an Allow or Disallow directive."
      ),
      maxTextLengthCheck(500000),
      maxNameLengthCheck(120),
    ];
  }
  if (slug === "wcag-color-contrast-checker") {
    return [
      minContrastCheck(4.5),
      textPatternCheck(
        "[#a-fA-F0-9]",
        "Color values",
        "Enter color values or notes with a measured contrast ratio."
      ),
      maxTextLengthCheck(20000),
      maxNameLengthCheck(120),
    ];
  }
  if (slug === "email-html-size-compatibility-checker") {
    return [
      maxTextLengthCheck(102400),
      textPatternCheck(
        "<(table|div|html|body)",
        "HTML structure",
        "Paste HTML email markup."
      ),
      textPatternCheck("</", "Closing tags", "Include valid closing tags."),
      maxFileSizeCheck(102400),
    ];
  }
  return [];
}

function allowedExtensionCheck(
  allowedExtensions: string[],
  label: string
): VerificationCheckDefinition {
  return {
    allowedExtensions,
    description: `File extension should be one of: ${allowedExtensions.join(
      ", "
    )}.`,
    key: "allowed-extension",
    kind: "allowed-extension",
    label,
  };
}

function aspectRatioCheck(
  ratioWidth: number,
  ratioHeight: number,
  tolerancePercent: number
): VerificationCheckDefinition {
  return {
    description: `Aspect ratio should be close to ${ratioWidth}:${ratioHeight}.`,
    key: "aspect-ratio",
    kind: "aspect-ratio",
    label: `${ratioWidth}:${ratioHeight} aspect ratio`,
    ratioHeight,
    ratioWidth,
    tolerancePercent,
  };
}

function maxBitrateCheck(maxKbps: number): VerificationCheckDefinition {
  return {
    description: `Bitrate should be ${maxKbps} kbps or lower for this preflight.`,
    key: "max-bitrate",
    kind: "max-bitrate",
    label: "Bitrate limit",
    maxKbps,
  };
}

function maxDurationCheck(maxSeconds: number): VerificationCheckDefinition {
  return {
    description: `Duration should be ${formatDuration(maxSeconds)} or shorter.`,
    key: "max-duration",
    kind: "max-duration",
    label: "Duration limit",
    maxSeconds,
  };
}

function maxFileSizeCheck(maxBytes: number): VerificationCheckDefinition {
  return {
    description: `File size should be ${formatBytes(maxBytes)} or smaller.`,
    key: "max-file-size",
    kind: "max-file-size",
    label: "File size limit",
    maxBytes,
  };
}

function maxNameLengthCheck(maxChars: number): VerificationCheckDefinition {
  return {
    description: `File name should be ${maxChars} characters or fewer.`,
    key: "max-name-length",
    kind: "max-name-length",
    label: "File name length",
    maxChars,
  };
}

function maxPagesCheck(maxPages: number): VerificationCheckDefinition {
  return {
    description: `Page count should be ${maxPages} pages or fewer.`,
    key: "max-pages",
    kind: "max-pages",
    label: "Page count",
    maxPages,
  };
}

function maxTextLengthCheck(maxChars: number): VerificationCheckDefinition {
  return {
    description: `Text input should be ${maxChars.toLocaleString()} characters or fewer.`,
    key: "max-text-length",
    kind: "max-text-length",
    label: "Text size",
    maxChars,
  };
}

function minContrastCheck(minRatio: number): VerificationCheckDefinition {
  return {
    description: `Measured contrast ratio should be at least ${minRatio}:1.`,
    key: "min-contrast",
    kind: "min-contrast",
    label: "Contrast ratio",
    minRatio,
  };
}

function minDimensionsCheck(
  minWidth: number,
  minHeight: number
): VerificationCheckDefinition {
  return {
    description: `Dimensions should be at least ${minWidth} x ${minHeight} pixels.`,
    key: "min-dimensions",
    kind: "min-dimensions",
    label: "Minimum dimensions",
    minHeight,
    minWidth,
  };
}

function minDpiCheck(minDpi: number): VerificationCheckDefinition {
  return {
    description: `Print resolution should be at least ${minDpi} DPI when a print asset requires DPI metadata.`,
    key: "min-dpi",
    kind: "min-dpi",
    label: "Print resolution",
    minDpi,
  };
}

function targetDimensionsCheck(
  expectedWidth: number,
  expectedHeight: number,
  tolerancePx: number
): VerificationCheckDefinition {
  return {
    description: `Dimensions should be near ${expectedWidth} x ${expectedHeight} pixels.`,
    expectedHeight,
    expectedWidth,
    key: "target-dimensions",
    kind: "target-dimensions",
    label: "Target dimensions",
    tolerancePx,
  };
}

function textPatternCheck(
  pattern: string,
  label: string,
  missingMessage: string
): VerificationCheckDefinition {
  return {
    description: missingMessage,
    key: `text-pattern-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    kind: "text-pattern",
    label,
    missingMessage,
    pattern,
  };
}

export function analyzeVerificationInput(
  spec: VerificationToolManifestEntry,
  input: VerificationInput
): VerificationAnalysis {
  const checks = getVerificationToolChecks(spec).map((check) =>
    evaluateCheck(check, input)
  );
  const failedCount = checks.filter((check) => check.status === "fail").length;
  const warnedCount = checks.filter((check) => check.status === "warn").length;
  const passedCount = checks.filter((check) => check.status === "pass").length;
  const status = failedCount > 0 ? "fail" : warnedCount > 0 ? "warn" : "pass";
  const summary =
    status === "pass"
      ? `${spec.name} found ${passedCount} passing checks and no blocking issues.`
      : status === "warn"
      ? `${spec.name} found ${passedCount} passing checks with ${warnedCount} item(s) needing more source data.`
      : `${spec.name} found ${failedCount} failing check(s) to fix before upload.`;

  return {
    checks,
    copyText: formatVerificationCopyText(spec, checks, input, summary),
    failedCount,
    passedCount,
    status,
    summary,
    warnedCount,
  };
}

function evaluateCheck(
  check: VerificationCheckDefinition,
  input: VerificationInput
): VerificationCheckResult {
  if (check.kind === "allowed-extension") {
    const extension = getExtension(input.fileName);
    if (!extension) {
      return warn(check, "Add a file name so the extension can be checked.");
    }
    return check.allowedExtensions.includes(extension)
      ? pass(check, `.${extension} is allowed.`)
      : fail(
          check,
          `.${extension} is not in the allowed list: ${check.allowedExtensions.join(
            ", "
          )}.`
        );
  }

  if (check.kind === "aspect-ratio") {
    if (!input.width || !input.height) {
      return warn(check, "Add width and height to check aspect ratio.");
    }
    const actual = input.width / input.height;
    const expected = check.ratioWidth / check.ratioHeight;
    const deltaPercent = (Math.abs(actual - expected) / expected) * 100;
    return deltaPercent <= check.tolerancePercent
      ? pass(check, `Ratio is ${formatRatio(input.width, input.height)}.`)
      : fail(
          check,
          `Ratio is ${formatRatio(input.width, input.height)}, outside ${
            check.tolerancePercent
          }% tolerance.`
        );
  }

  if (check.kind === "max-bitrate") {
    if (!input.bitrateKbps) {
      return warn(check, "Add bitrate in kbps to check this limit.");
    }
    return input.bitrateKbps <= check.maxKbps
      ? pass(check, `${input.bitrateKbps} kbps is within the limit.`)
      : fail(check, `${input.bitrateKbps} kbps exceeds ${check.maxKbps} kbps.`);
  }

  if (check.kind === "max-duration") {
    if (!input.durationSeconds) {
      return warn(check, "Add duration to check this limit.");
    }
    return input.durationSeconds <= check.maxSeconds
      ? pass(
          check,
          `${formatDuration(input.durationSeconds)} is within the limit.`
        )
      : fail(
          check,
          `${formatDuration(input.durationSeconds)} exceeds ${formatDuration(
            check.maxSeconds
          )}.`
        );
  }

  if (check.kind === "max-file-size") {
    if (!input.fileSizeBytes) {
      return warn(check, "Add file size to check this limit.");
    }
    return input.fileSizeBytes <= check.maxBytes
      ? pass(check, `${formatBytes(input.fileSizeBytes)} is within the limit.`)
      : fail(
          check,
          `${formatBytes(input.fileSizeBytes)} exceeds ${formatBytes(
            check.maxBytes
          )}.`
        );
  }

  if (check.kind === "max-name-length") {
    if (!input.fileName) {
      return warn(check, "Add a file name to check this limit.");
    }
    return input.fileName.length <= check.maxChars
      ? pass(check, `${input.fileName.length} characters is within the limit.`)
      : fail(
          check,
          `${input.fileName.length} characters exceeds ${check.maxChars}.`
        );
  }

  if (check.kind === "max-pages") {
    if (!input.pageCount) {
      return warn(check, "Add page count to check this limit.");
    }
    return input.pageCount <= check.maxPages
      ? pass(check, `${input.pageCount} pages is within the limit.`)
      : fail(check, `${input.pageCount} pages exceeds ${check.maxPages}.`);
  }

  if (check.kind === "max-text-length") {
    const textLength = input.text?.length ?? 0;
    if (textLength === 0) {
      return warn(check, "Paste text or markup to check text size.");
    }
    return textLength <= check.maxChars
      ? pass(
          check,
          `${textLength.toLocaleString()} characters is within the limit.`
        )
      : fail(
          check,
          `${textLength.toLocaleString()} characters exceeds ${check.maxChars.toLocaleString()}.`
        );
  }

  if (check.kind === "min-contrast") {
    if (!input.contrastRatio) {
      return warn(
        check,
        "Add a measured contrast ratio to check this requirement."
      );
    }
    return input.contrastRatio >= check.minRatio
      ? pass(check, `${input.contrastRatio}:1 meets the threshold.`)
      : fail(check, `${input.contrastRatio}:1 is below ${check.minRatio}:1.`);
  }

  if (check.kind === "min-dimensions") {
    if (!input.width || !input.height) {
      return warn(check, "Add width and height to check pixel dimensions.");
    }
    return input.width >= check.minWidth && input.height >= check.minHeight
      ? pass(check, `${input.width} x ${input.height}px meets the minimum.`)
      : fail(
          check,
          `${input.width} x ${input.height}px is below ${check.minWidth} x ${check.minHeight}px.`
        );
  }

  if (check.kind === "min-dpi") {
    if (!input.dpi) {
      return warn(check, "Add DPI/PPI metadata to check print resolution.");
    }
    return input.dpi >= check.minDpi
      ? pass(check, `${input.dpi} DPI meets the threshold.`)
      : fail(check, `${input.dpi} DPI is below ${check.minDpi} DPI.`);
  }

  if (check.kind === "target-dimensions") {
    if (!input.width || !input.height) {
      return warn(check, "Add width and height to check target dimensions.");
    }
    const widthDelta = Math.abs(input.width - check.expectedWidth);
    const heightDelta = Math.abs(input.height - check.expectedHeight);
    return widthDelta <= check.tolerancePx && heightDelta <= check.tolerancePx
      ? pass(check, `${input.width} x ${input.height}px is within tolerance.`)
      : fail(
          check,
          `${input.width} x ${input.height}px is not near ${check.expectedWidth} x ${check.expectedHeight}px.`
        );
  }

  if (check.kind === "text-pattern") {
    const text = input.text ?? "";
    if (!text.trim()) {
      return warn(check, "Paste text or markup to check this pattern.");
    }
    const regex = new RegExp(check.pattern, "i");
    return regex.test(text)
      ? pass(check, "Required pattern was found.")
      : fail(check, check.missingMessage);
  }

  return warn(check, "This check is not available.");
}

function pass(
  check: VerificationCheckDefinition,
  detail: string
): VerificationCheckResult {
  return { detail, key: check.key, label: check.label, status: "pass" };
}

function warn(
  check: VerificationCheckDefinition,
  detail: string
): VerificationCheckResult {
  return { detail, key: check.key, label: check.label, status: "warn" };
}

function fail(
  check: VerificationCheckDefinition,
  detail: string
): VerificationCheckResult {
  return { detail, key: check.key, label: check.label, status: "fail" };
}

function formatVerificationCopyText(
  spec: VerificationToolManifestEntry,
  checks: VerificationCheckResult[],
  input: VerificationInput,
  summary: string
) {
  const lines = [
    `${spec.name} result`,
    `Summary: ${summary}`,
    `File: ${input.fileName || "not provided"}`,
    `File size: ${
      input.fileSizeBytes ? formatBytes(input.fileSizeBytes) : "not provided"
    }`,
    `Dimensions: ${
      input.width && input.height
        ? `${input.width} x ${input.height}px`
        : "not provided"
    }`,
    `Duration: ${
      input.durationSeconds
        ? formatDuration(input.durationSeconds)
        : "not provided"
    }`,
    "Checks:",
    ...checks.map(
      (check) =>
        `- ${check.label}: ${check.status.toUpperCase()} - ${check.detail}`
    ),
    "References:",
    ...spec.requirementSources.map(
      (source) => `- ${source.label}: ${source.url}`
    ),
  ];

  if (spec.requiresCaution && spec.cautionText) {
    lines.push(`Caution: ${spec.cautionText}`);
  }

  return lines.join("\n");
}

export function validateVerificationManifest(
  manifest: VerificationToolManifestEntry[] = verificationToolManifest
) {
  const issues: VerificationManifestIssue[] = [];
  const allowed = new Set<string>(verificationAllowedJurisdictions);
  const slugs = new Set<string>();

  manifest.forEach((tool, index) => {
    const base = `verificationToolManifest[${index}](${tool.slug})`;
    if (slugs.has(tool.slug)) {
      issues.push({ path: `${base}.slug`, message: "Duplicate slug." });
    }
    slugs.add(tool.slug);
    if (tool.demandProofs.length < 2) {
      issues.push({
        path: `${base}.demandProofs`,
        message: "At least two demand proofs are required.",
      });
    }
    for (const [proofIndex, proof] of tool.demandProofs.entries()) {
      if (!isHttpUrl(proof)) {
        issues.push({
          path: `${base}.demandProofs[${proofIndex}]`,
          message: "Demand proof must be an HTTP(S) URL.",
        });
      }
    }
    if (
      tool.sourcePolicy === "official-required" &&
      tool.requirementSources.length < 1
    ) {
      issues.push({
        path: `${base}.requirementSources`,
        message:
          "Official requirement tools need at least one official/current requirement source.",
      });
    }
    for (const [sourceIndex, source] of tool.requirementSources.entries()) {
      if (!source.label || !source.description || !isHttpUrl(source.url)) {
        issues.push({
          path: `${base}.requirementSources[${sourceIndex}]`,
          message: "Requirement source needs label, description, and URL.",
        });
      }
    }
    for (const jurisdiction of tool.allowedJurisdictions) {
      if (!allowed.has(jurisdiction)) {
        issues.push({
          path: `${base}.allowedJurisdictions`,
          message: `Jurisdiction is outside the allowlist: ${jurisdiction}.`,
        });
      }
    }
    if (tool.requiresCaution && !tool.cautionText) {
      issues.push({
        path: `${base}.cautionText`,
        message: "Caution text is required for regulated preflight tools.",
      });
    }
  });

  if (manifest.length !== 100) {
    issues.push({
      path: "verificationToolManifest",
      message: `Expected exactly 100 base tools; found ${manifest.length}.`,
    });
  }

  return issues;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function getExtension(fileName: string | undefined) {
  const match = fileName?.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] ?? "";
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${
    value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)
  } ${units[unitIndex]}`;
}

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0s";
  const rounded = Math.round(seconds);
  const minutes = Math.floor(rounded / 60);
  const remainingSeconds = rounded % 60;
  if (minutes < 1) return `${remainingSeconds}s`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours < 1) return `${minutes}m ${remainingSeconds}s`;
  return `${hours}h ${remainingMinutes}m ${remainingSeconds}s`;
}

function formatRatio(width: number, height: number) {
  const divisor = gcd(width, height);
  return `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;
}

function gcd(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b) {
    const next = a % b;
    a = b;
    b = next;
  }
  return a || 1;
}
