export type GeneralUtilityFamily =
  | "application"
  | "audio"
  | "marketplace"
  | "pdf"
  | "scan"
  | "social"
  | "subtitle"
  | "video";

export type GeneralUtilityMode =
  | "archive"
  | "image"
  | "media"
  | "pdf"
  | "subtitle";

export type GeneralBrowserUtilityPreset = {
  accept: string;
  auxiliaryLabel?: string;
  auxiliaryPlaceholder?: string;
  defaultAuxiliaryText?: string;
  demandProofs: string[];
  family: GeneralUtilityFamily;
  inputMode: "file" | "image" | "multi-file" | "text";
  mode: GeneralUtilityMode;
  name: string;
  slug: string;
};

const demandProofBank = {
  application: [
    "https://www.reddit.com/r/nri/comments/1owlbaa/passport_seva_photo_not_accepted_as_per/",
    "https://www.reddit.com/r/Indian_Academia/comments/kq088p/how_do_i_resize_my_photo_and_signature_for_the/",
  ],
  audio: [
    "https://www.reddit.com/r/podcasting/comments/1snjpxo/finally_figured_out_how_to_normalize_my_audio/",
    "https://www.reddit.com/r/androidapps/comments/1r4qr93/searching_for_true_mp3_cutter/",
  ],
  marketplace: [
    "https://community.shopify.com/t/how-can-i-optimize-my-product-image-size-without-losing-quality/123511",
    "https://www.reddit.com/r/ecommerce/comments/1st4dva/how_do_you_handle_product_images_when_listing_on/",
  ],
  pdf: [
    "https://www.reddit.com/r/techsupport/comments/6261h7/urgent_help_needed_need_to_upload_pdf_to_an/",
    "https://support.google.com/docs/thread/259160308/docs-creates-enormous-pdf-files",
  ],
  scan: [
    "https://www.reddit.com/r/software/comments/1ctbegy/desktop_software_to_autostraighten_and_correct/",
    "https://www.reddit.com/r/photoshop/comments/ejiqnc/how_can_i_lighten_the_white_background_of_a_scan/",
  ],
  social: [
    "https://www.reddit.com/r/videography/comments/w1m9re/tiktok_safe_area_template/",
    "https://www.reddit.com/r/PartneredYoutube/comments/1k1k9no/i_wish_they_would_remove_the_2mb_thumbnail_upload/",
  ],
  subtitle: [
    "https://support.google.com/youtube/answer/2734796",
    "https://forum.videohelp.com/threads/383270-How-to-timeshift-a-subtitle-%28-mkv-srt%29",
  ],
  video: [
    "https://www.reddit.com/r/iPhoneAssist/comments/1edzdcn/how_to_compress_a_large_video_file_on_your_iphone/",
    "https://support.google.com/mail/answer/6584",
  ],
} satisfies Record<GeneralUtilityFamily, string[]>;

const IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.gif,.bmp,image/jpeg,image/png,image/webp,image/gif,image/bmp,image/x-ms-bmp";
const PDF_ACCEPT = ".pdf,application/pdf";
const VIDEO_ACCEPT = ".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime";
const AUDIO_ACCEPT =
  ".mp3,.wav,.m4a,.aac,.ogg,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,audio/ogg";
const SUBTITLE_ACCEPT = ".srt,.vtt,.csv,.txt,text/plain,text/vtt,text/csv";
const ZIP_ACCEPT = ".zip,application/zip";

type PlanTool = [
  name: string,
  slug: string,
  family: GeneralUtilityFamily,
  mode: GeneralUtilityMode,
  inputMode?: "file" | "image" | "multi-file" | "text",
  auxiliary?: {
    label: string;
    placeholder: string;
    value?: string;
  }
];

const planTools: PlanTool[] = [
  [
    "Online Form Photo and Signature Checker",
    "online-form-photo-signature-checker",
    "application",
    "image",
  ],
  [
    "Signature Image Resizer",
    "signature-image-resizer",
    "application",
    "image",
    "image",
    {
      label: "Target size",
      placeholder: "Example: 300x80 px or 35x15 mm",
      value: "300x80 px",
    },
  ],
  [
    "Signature to 20KB",
    "signature-to-20kb",
    "application",
    "image",
    "image",
    { label: "Target file size", placeholder: "20KB", value: "20KB" },
  ],
  [
    "Signature Background Cleaner",
    "signature-background-cleaner",
    "application",
    "image",
  ],
  [
    "Signature Transparent PNG Maker",
    "signature-transparent-png-maker",
    "application",
    "image",
  ],
  [
    "Signature Dimensions Checker",
    "signature-dimensions-checker",
    "application",
    "image",
  ],
  [
    "Passport Photo Head Size Ruler",
    "passport-photo-head-size-ruler",
    "application",
    "image",
  ],
  [
    "Passport Photo Background Checker",
    "passport-photo-background-checker",
    "application",
    "image",
  ],
  [
    "Visa Photo Face Position Checker",
    "visa-photo-face-position-checker",
    "application",
    "image",
  ],
  [
    "ID Photo Compression Quality Checker",
    "id-photo-compression-quality-checker",
    "application",
    "image",
  ],
  [
    "Application Photo DPI Size Fixer",
    "application-photo-dpi-size-fixer",
    "application",
    "image",
    "image",
    {
      label: "Target DPI and size",
      placeholder: "Example: 300 DPI, 600x600 px, 100KB",
      value: "300 DPI, 600x600 px, 100KB",
    },
  ],
  [
    "Photo and Signature ZIP Pack Checker",
    "photo-signature-zip-pack-checker",
    "application",
    "archive",
    "file",
  ],
  [
    "PDF Compressor to Target Size",
    "pdf-compressor-to-target-size",
    "pdf",
    "pdf",
    "file",
    { label: "Target size", placeholder: "Example: 1MB", value: "1MB" },
  ],
  ["PDF File Size Analyzer", "pdf-file-size-analyzer", "pdf", "pdf"],
  ["PDF Image Extractor", "pdf-image-extractor", "pdf", "pdf"],
  ["PDF Remove Blank Pages", "pdf-remove-blank-pages", "pdf", "pdf"],
  ["PDF Add Page Numbers", "pdf-add-page-numbers", "pdf", "pdf"],
  [
    "PDF Add Watermark",
    "pdf-add-watermark",
    "pdf",
    "pdf",
    "file",
    { label: "Watermark text", placeholder: "Draft", value: "Draft" },
  ],
  ["PDF Flatten Form Fields", "pdf-flatten-form-fields", "pdf", "pdf"],
  ["PDF Crop Margins", "pdf-crop-margins", "pdf", "pdf"],
  ["PDF Add Margins", "pdf-add-margins", "pdf", "pdf"],
  [
    "PDF Resize Pages to A4 or Letter",
    "pdf-resize-pages-a4-letter",
    "pdf",
    "pdf",
    "file",
    { label: "Paper size", placeholder: "A4 or Letter", value: "A4" },
  ],
  ["PDF Grayscale Converter", "pdf-grayscale-converter", "pdf", "pdf"],
  [
    "PDF Black and White Converter",
    "pdf-black-and-white-converter",
    "pdf",
    "pdf",
  ],
  ["PDF Color Page Counter", "pdf-color-page-counter", "pdf", "pdf"],
  ["PDF Deskew Scanned Pages", "pdf-deskew-scanned-pages", "pdf", "pdf"],
  [
    "PDF N-Up Pages Maker",
    "pdf-n-up-pages-maker",
    "pdf",
    "pdf",
    "file",
    { label: "Pages per sheet", placeholder: "2 or 4", value: "2" },
  ],
  [
    "PDF Booklet Imposition Maker",
    "pdf-booklet-imposition-maker",
    "pdf",
    "pdf",
  ],
  [
    "PDF Split by File Size",
    "pdf-split-by-file-size",
    "pdf",
    "pdf",
    "file",
    {
      label: "Maximum chunk size",
      placeholder: "Example: 10MB",
      value: "10MB",
    },
  ],
  [
    "PDF Attachment Size Checker",
    "pdf-attachment-size-checker",
    "pdf",
    "pdf",
    "file",
    { label: "Attachment limit", placeholder: "Example: 25MB", value: "25MB" },
  ],
  ["PDF Invalid Image Fixer", "pdf-invalid-image-fixer", "pdf", "pdf"],
  [
    "PDF Page Orientation Checker",
    "pdf-page-orientation-checker",
    "pdf",
    "pdf",
  ],
  ["PDF Font Embedding Checker", "pdf-font-embedding-checker", "pdf", "pdf"],
  ["PDF Image DPI Checker", "pdf-image-dpi-checker", "pdf", "pdf"],
  ["PDF Redact Blackout Tool", "pdf-redact-blackout-tool", "pdf", "pdf"],
  [
    "PDF Sign with Drawn Signature",
    "pdf-sign-with-drawn-signature",
    "pdf",
    "pdf",
  ],
  [
    "Document Photo Perspective Corrector",
    "document-photo-perspective-corrector",
    "scan",
    "image",
  ],
  ["Document Auto Cropper", "document-auto-cropper", "scan", "image"],
  [
    "Scanned Document Background Whitener",
    "scanned-document-background-whitener",
    "scan",
    "image",
  ],
  [
    "Scanned Document Black and White Converter",
    "scanned-document-black-white-converter",
    "scan",
    "image",
  ],
  [
    "Scanned Document Shadow Remover",
    "scanned-document-shadow-remover",
    "scan",
    "image",
  ],
  ["Yellow Paper Tint Remover", "yellow-paper-tint-remover", "scan", "image"],
  ["Receipt Image Cleanup", "receipt-image-cleanup", "scan", "image"],
  ["Handwritten Notes Cleanup", "handwritten-notes-cleanup", "scan", "image"],
  [
    "Book Scan Two Page Splitter",
    "book-scan-two-page-splitter",
    "scan",
    "image",
  ],
  [
    "Book Scan Gutter Shadow Reducer",
    "book-scan-gutter-shadow-reducer",
    "scan",
    "image",
  ],
  [
    "Speckle Noise Remover for Scans",
    "speckle-noise-remover-for-scans",
    "scan",
    "image",
  ],
  [
    "Deskew Image by Detected Edges",
    "deskew-image-by-detected-edges",
    "scan",
    "image",
  ],
  [
    "Document Scan Quality Checker",
    "document-scan-quality-checker",
    "scan",
    "image",
  ],
  [
    "Photo of Document to Clean PDF",
    "photo-of-document-to-clean-pdf",
    "scan",
    "image",
  ],
  [
    "VTT to SRT Converter",
    "vtt-to-srt-converter",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "SRT Time Shifter",
    "srt-time-shifter",
    "subtitle",
    "subtitle",
    "text",
    { label: "Shift seconds", placeholder: "Example: 1.5 or -2", value: "1.5" },
  ],
  [
    "SRT FPS Converter",
    "srt-fps-converter",
    "subtitle",
    "subtitle",
    "text",
    {
      label: "Source and target FPS",
      placeholder: "Example: 23.976 -> 25",
      value: "23.976 -> 25",
    },
  ],
  [
    "SRT Merge Subtitles",
    "srt-merge-subtitles",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "SRT Split by Time",
    "srt-split-by-time",
    "subtitle",
    "subtitle",
    "text",
    {
      label: "Split time",
      placeholder: "Example: 00:10:00,000",
      value: "00:10:00,000",
    },
  ],
  [
    "SRT Renumber and Repair",
    "srt-renumber-repair",
    "subtitle",
    "subtitle",
    "text",
  ],
  ["SRT to Transcript", "srt-to-transcript", "subtitle", "subtitle", "text"],
  ["VTT to Transcript", "vtt-to-transcript", "subtitle", "subtitle", "text"],
  [
    "SRT Reading Speed Checker",
    "srt-reading-speed-checker",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "SRT Line Length Checker",
    "srt-line-length-checker",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "Remove Hearing Impaired Captions",
    "remove-hearing-impaired-captions",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "Subtitle Encoding Fixer",
    "subtitle-encoding-fixer",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "SRT to CSV Converter",
    "srt-to-csv-converter",
    "subtitle",
    "subtitle",
    "text",
  ],
  [
    "CSV to SRT Converter",
    "csv-to-srt-converter",
    "subtitle",
    "subtitle",
    "text",
  ],
  ["TikTok Safe Zone Checker", "tiktok-safe-zone-checker", "social", "image"],
  [
    "Instagram Reels Safe Zone Checker",
    "instagram-reels-safe-zone-checker",
    "social",
    "image",
  ],
  [
    "YouTube Shorts Safe Zone Checker",
    "youtube-shorts-safe-zone-checker",
    "social",
    "image",
  ],
  [
    "YouTube Thumbnail Checker and Compressor",
    "youtube-thumbnail-checker-compressor",
    "social",
    "image",
  ],
  [
    "YouTube Channel Banner Safe Zone Checker",
    "youtube-channel-banner-safe-zone-checker",
    "social",
    "image",
  ],
  [
    "Facebook Cover Safe Zone Preview",
    "facebook-cover-safe-zone-preview",
    "social",
    "image",
  ],
  [
    "X Twitter Header Safe Zone Preview",
    "x-twitter-header-safe-zone-preview",
    "social",
    "image",
  ],
  [
    "LinkedIn Banner Safe Zone Preview",
    "linkedin-banner-safe-zone-preview",
    "social",
    "image",
  ],
  [
    "Twitch Offline Banner Checker",
    "twitch-offline-banner-checker",
    "social",
    "image",
  ],
  [
    "Discord Emoji and Sticker Checker",
    "discord-emoji-sticker-checker",
    "social",
    "image",
  ],
  [
    "Video Aspect Ratio Checker",
    "video-aspect-ratio-checker",
    "video",
    "media",
    "file",
  ],
  [
    "Video Bitrate and Duration Checker",
    "video-bitrate-duration-checker",
    "video",
    "media",
    "file",
  ],
  [
    "Video Thumbnail Extractor",
    "video-thumbnail-extractor",
    "video",
    "media",
    "file",
  ],
  ["Video Frame Extractor", "video-frame-extractor", "video", "media", "file"],
  [
    "Video Compressor to Target Size",
    "video-compressor-to-target-size",
    "video",
    "media",
    "file",
    { label: "Target size", placeholder: "Example: 25MB", value: "25MB" },
  ],
  [
    "Video Trimmer",
    "video-trimmer",
    "video",
    "media",
    "file",
    {
      label: "Trim range",
      placeholder: "Example: 00:00:05-00:00:20",
      value: "00:00:00-00:00:10",
    },
  ],
  [
    "Video Mute Remove Audio",
    "video-mute-remove-audio",
    "video",
    "media",
    "file",
  ],
  [
    "Video to GIF Clip Maker",
    "video-to-gif-clip-maker",
    "video",
    "media",
    "file",
  ],
  [
    "Extract Audio from Video",
    "extract-audio-from-video",
    "video",
    "media",
    "file",
  ],
  [
    "Audio Waveform Image Generator",
    "audio-waveform-image-generator",
    "audio",
    "media",
    "file",
  ],
  ["Podcast LUFS Checker", "podcast-lufs-checker", "audio", "media", "file"],
  [
    "Audio Loudness Normalizer",
    "audio-loudness-normalizer",
    "audio",
    "media",
    "file",
  ],
  [
    "Audio Trimmer",
    "audio-trimmer",
    "audio",
    "media",
    "file",
    {
      label: "Trim range",
      placeholder: "Example: 00:00:05-00:00:20",
      value: "00:00:00-00:00:10",
    },
  ],
  ["Silence Trimmer", "silence-trimmer", "audio", "media", "file"],
  [
    "Audio Volume Booster",
    "audio-volume-booster",
    "audio",
    "media",
    "file",
    { label: "Gain", placeholder: "Example: +3 dB", value: "+3 dB" },
  ],
  [
    "Audio Bitrate File Size Checker",
    "audio-bitrate-file-size-checker",
    "audio",
    "media",
    "file",
  ],
  [
    "MP3 Metadata Tag Viewer Editor",
    "mp3-metadata-tag-viewer-editor",
    "audio",
    "media",
    "file",
  ],
  [
    "MP3 Cover Art Extractor",
    "mp3-cover-art-extractor",
    "audio",
    "media",
    "file",
  ],
  [
    "Amazon Main Image Checker",
    "amazon-main-image-checker",
    "marketplace",
    "image",
  ],
  [
    "Shopify Product Image Checker",
    "shopify-product-image-checker",
    "marketplace",
    "image",
  ],
  [
    "eBay Listing Photo Checker",
    "ebay-listing-photo-checker",
    "marketplace",
    "image",
  ],
  ["Poshmark Photo Checker", "poshmark-photo-checker", "marketplace", "image"],
  ["Depop Photo Checker", "depop-photo-checker", "marketplace", "image"],
  ["Vinted Photo Checker", "vinted-photo-checker", "marketplace", "image"],
  [
    "Product Photo White Background Checker",
    "product-photo-white-background-checker",
    "marketplace",
    "image",
  ],
  [
    "Marketplace Image Pack Generator",
    "marketplace-image-pack-generator",
    "marketplace",
    "image",
  ],
];

export const generalBrowserUtilityPresets: GeneralBrowserUtilityPreset[] =
  planTools.map(([name, slug, family, mode, inputMode, auxiliary]) => ({
    accept: acceptFor(family, mode),
    auxiliaryLabel: auxiliary?.label,
    auxiliaryPlaceholder: auxiliary?.placeholder,
    defaultAuxiliaryText: auxiliary?.value,
    demandProofs: demandProofBank[family],
    family,
    inputMode: inputMode ?? defaultInputModeFor(mode),
    mode,
    name,
    slug,
  }));

export const GENERAL_BROWSER_UTILITY_SLUGS = generalBrowserUtilityPresets.map(
  (preset) => preset.slug
);

export function getGeneralBrowserUtilityPreset(slug: string) {
  return generalBrowserUtilityPresets.find((preset) => preset.slug === slug);
}

function defaultInputModeFor(mode: GeneralUtilityMode) {
  if (mode === "subtitle") return "text" as const;
  if (mode === "image") return "image" as const;
  return "file" as const;
}

function acceptFor(family: GeneralUtilityFamily, mode: GeneralUtilityMode) {
  if (mode === "archive") return ZIP_ACCEPT;
  if (mode === "pdf") return PDF_ACCEPT;
  if (mode === "subtitle") return SUBTITLE_ACCEPT;
  if (family === "video") return VIDEO_ACCEPT;
  if (family === "audio") return AUDIO_ACCEPT;
  return IMAGE_ACCEPT;
}
