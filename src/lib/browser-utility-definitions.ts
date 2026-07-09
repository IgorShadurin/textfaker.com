import {
  avifToPngConverterSourceTypes,
  heicToJpgConverterSourceTypes,
  imageFormatConverterSourceTypes,
  type ImageFormatConverterSourceType,
  type ImageFormatConverterTargetMimeType,
} from "./image-format-converter";
import {
  generalBrowserUtilityPresets,
  getGeneralBrowserUtilityPreset,
  type GeneralUtilityFamily,
} from "./general-browser-utility-presets";
import type {
  ToolComparison,
  ToolDefinition,
  ToolImage,
  ToolInfoSection,
  ToolOpenSourceAlternative,
  ToolReference,
} from "./tools";
import type {
  DataToolOperation,
  FileToolOperation,
  PdfToolOperation,
} from "./browser-utility-core";

export type BrowserUtilityToolKind =
  | "data"
  | "file"
  | "general"
  | "image-format"
  | "image-geometry"
  | "pdf";

export type ImageGeometryOperation =
  | "add-padding"
  | "crop-pixels"
  | "pixels-to-print-size"
  | "resize-percent"
  | "resize-pixels";

export type BrowserUtilityToolConfig = {
  accept: string;
  auxiliaryLabel?: string;
  auxiliaryPlaceholder?: string;
  cardText: string;
  defaultAuxiliaryText?: string;
  defaultNumeric?: Record<string, number | string>;
  description: string;
  fileText?: string;
  fixedTargetMimeType?: ImageFormatConverterTargetMimeType;
  imageGeometryOperation?: ImageGeometryOperation;
  inputMode: "file" | "image" | "multi-file" | "text";
  kind: BrowserUtilityToolKind;
  keywords: string[];
  generalFamily?: GeneralUtilityFamily;
  multiple?: boolean;
  name: string;
  operation?: DataToolOperation | FileToolOperation | PdfToolOperation;
  placeholder?: string;
  selectHeading?: string;
  slug: string;
  sourceTypes?: ImageFormatConverterSourceType[];
};

type UtilitySeed = Omit<
  BrowserUtilityToolConfig,
  "accept" | "cardText" | "description" | "fileText" | "placeholder"
> & {
  audience: string;
  cardText?: string;
  description?: string;
  fileText?: string;
  keywords: string[];
  outcome: string;
  placeholder?: string;
  topic: UtilityTopic;
};

type UtilityTopic = "data" | "file" | "image" | "pdf";

type MarketTool = {
  focus: string;
  name: string;
  slug: string;
  type: string;
  url: string;
};

const avifSources = avifToPngConverterSourceTypes;
const heicSources = heicToJpgConverterSourceTypes;
const bmpSources = imageFormatConverterSourceTypes.filter(
  (source) => source.extension === ".bmp"
);
const gifSources = imageFormatConverterSourceTypes.filter(
  (source) => source.extension === ".gif"
);

const tiffSources: ImageFormatConverterSourceType[] = [
  {
    extension: ".tif",
    inputMimeTypes: ["image/tiff"],
    label: "TIFF image",
  },
  {
    extension: ".tiff",
    inputMimeTypes: ["image/tiff"],
    label: "TIFF image",
  },
];

const icoSources: ImageFormatConverterSourceType[] = [
  {
    extension: ".ico",
    inputMimeTypes: ["image/x-icon", "image/vnd.microsoft.icon"],
    label: "ICO icon",
  },
];

const IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/x-ms-bmp";
const PDF_ACCEPT = ".pdf,application/pdf";
const ANY_FILE_ACCEPT = "*/*";
const TEXT_ACCEPT =
  ".txt,.json,.csv,.yaml,.yml,.xml,.html,.log,text/*,application/json,application/xml";

const seeds: UtilitySeed[] = [
  imageSeed(
    "resize-image-by-pixels",
    "Resize Image by Pixels",
    "resize-pixels",
    [
      "resize image by pixels",
      "resize photo exact width height",
      "image resizer px",
      "browser image resize",
    ]
  ),
  imageSeed(
    "resize-image-by-percentage",
    "Resize Image by Percentage",
    "resize-percent",
    [
      "resize image by percentage",
      "scale image percent",
      "reduce image dimensions percentage",
      "browser image scaler",
    ]
  ),
  imageSeed("crop-image-by-pixels", "Crop Image by Pixels", "crop-pixels", [
    "crop image by pixels",
    "exact pixel crop",
    "image crop coordinates",
    "browser crop image",
  ]),
  imageSeed("add-padding-to-image", "Add Padding to Image", "add-padding", [
    "add padding to image",
    "add border around image",
    "extend image canvas",
    "image padding tool",
  ]),
  imageFormatSeed(
    "avif-to-jpg-converter",
    "AVIF to JPG Converter",
    avifSources,
    "image/jpeg",
    [
      "avif to jpg converter",
      "convert avif to jpg",
      "avif to jpeg online",
      "browser avif converter",
    ]
  ),
  imageFormatSeed(
    "avif-to-webp-converter",
    "AVIF to WebP Converter",
    avifSources,
    "image/webp",
    [
      "avif to webp converter",
      "convert avif to webp",
      "avif webp browser converter",
      "image conversion",
    ]
  ),
  imageFormatSeed(
    "heic-to-png-converter",
    "HEIC to PNG Converter",
    heicSources,
    "image/png",
    [
      "heic to png converter",
      "convert heic to png",
      "iphone photo to png",
      "browser heic converter",
    ]
  ),
  imageFormatSeed(
    "heic-to-webp-converter",
    "HEIC to WebP Converter",
    heicSources,
    "image/webp",
    [
      "heic to webp converter",
      "convert heic to webp",
      "iphone photo webp",
      "browser heic webp",
    ]
  ),
  imageFormatSeed(
    "tiff-to-png-converter",
    "TIFF to PNG Converter",
    tiffSources,
    "image/png",
    [
      "tiff to png converter",
      "convert tif to png",
      "browser tiff converter",
      "lossless image conversion",
    ]
  ),
  imageFormatSeed(
    "bmp-to-png-converter",
    "BMP to PNG Converter",
    bmpSources,
    "image/png",
    [
      "bmp to png converter",
      "convert bmp to png",
      "bitmap to png",
      "browser bmp converter",
    ]
  ),
  imageFormatSeed(
    "ico-to-png-extractor",
    "ICO to PNG Extractor",
    icoSources,
    "image/png",
    [
      "ico to png extractor",
      "extract png from ico",
      "favicon to png",
      "icon converter",
    ]
  ),
  imageFormatSeed(
    "gif-to-png-first-frame-converter",
    "GIF to PNG First Frame Converter",
    gifSources,
    "image/png",
    [
      "gif to png converter",
      "extract first frame from gif",
      "gif first frame png",
      "browser gif converter",
    ]
  ),
  imageSeed(
    "pixels-to-print-size-calculator",
    "Pixels to Print Size Calculator",
    "pixels-to-print-size",
    [
      "pixels to print size calculator",
      "ppi print size",
      "image pixel dimensions to inches",
      "photo print size",
    ]
  ),

  pdfSeed("pdf-metadata-viewer", "PDF Metadata Viewer", "metadata", [
    "pdf metadata viewer",
    "view pdf properties online",
    "pdf document info",
    "browser pdf metadata",
  ]),
  pdfSeed("remove-pdf-metadata", "Remove PDF Metadata", "remove-metadata", [
    "remove pdf metadata",
    "pdf metadata remover",
    "clean pdf properties",
    "browser pdf privacy",
  ]),
  pdfSeed("pdf-page-count-checker", "PDF Page Count Checker", "page-count", [
    "pdf page count checker",
    "count pages in pdf",
    "pdf page counter",
    "browser pdf page count",
  ]),
  pdfSeed("pdf-page-size-checker", "PDF Page Size Checker", "page-size", [
    "pdf page size checker",
    "check pdf page dimensions",
    "pdf media box size",
    "browser pdf size check",
  ]),
  pdfSeed("split-pdf", "Split PDF", "split", [
    "split pdf",
    "separate pdf pages",
    "extract each pdf page",
    "browser pdf splitter",
  ]),
  pdfSeed(
    "merge-pdf",
    "Merge PDF",
    "merge",
    ["merge pdf", "combine pdf files", "pdf merger", "browser pdf merge"],
    "multi-file"
  ),
  pdfSeed(
    "extract-pdf-pages",
    "Extract PDF Pages",
    "extract-pages",
    [
      "extract pdf pages",
      "save selected pdf pages",
      "pdf page extractor",
      "browser pdf extraction",
    ],
    "file",
    "Pages to extract",
    "Example: 1,3,5-8"
  ),
  pdfSeed(
    "reorder-pdf-pages",
    "Reorder PDF Pages",
    "reorder-pages",
    [
      "reorder pdf pages",
      "organize pdf pages",
      "change pdf page order",
      "browser pdf reorder",
    ],
    "file",
    "New page order",
    "Example: 3,1,2"
  ),
  pdfSeed("rotate-pdf-pages", "Rotate PDF Pages", "rotate-pages", [
    "rotate pdf pages",
    "turn pdf pages",
    "pdf rotate 90 degrees",
    "browser pdf rotation",
  ]),
  pdfSeed(
    "pdf-to-images-converter",
    "PDF to Images Converter",
    "pdf-to-images",
    [
      "pdf to images converter",
      "pdf to png",
      "convert pdf pages to images",
      "browser pdf renderer",
    ]
  ),
  pdfSeed(
    "images-to-pdf-converter",
    "Images to PDF Converter",
    "images-to-pdf",
    [
      "images to pdf converter",
      "jpg to pdf",
      "png to pdf",
      "browser images to pdf",
    ],
    "multi-file"
  ),
  pdfSeed("pdf-text-extractor", "PDF Text Extractor", "text-extract", [
    "pdf text extractor",
    "extract text from pdf",
    "copy text from pdf",
    "browser pdf text",
  ]),

  fileSeed("file-checksum-generator", "File Checksum Generator", "checksum", [
    "file checksum generator",
    "sha256 file hash",
    "md5 file checksum",
    "browser file hash",
  ]),
  fileSeed(
    "checksum-verifier",
    "Checksum Verifier",
    "checksum-verify",
    [
      "checksum verifier",
      "verify file checksum",
      "compare sha256 hash",
      "browser checksum check",
    ],
    "Expected checksum",
    "Paste MD5, SHA-1, SHA-256, or SHA-512"
  ),
  fileSeed("file-type-detector", "File Type Detector", "file-type", [
    "file type detector",
    "magic bytes viewer",
    "detect file format",
    "browser file signature",
  ]),
  fileSeed("hex-viewer", "Hex Viewer", "hex-viewer", [
    "hex viewer",
    "file hex dump",
    "view file bytes",
    "browser hex viewer",
  ]),
  fileSeed(
    "file-to-base64-encoder",
    "File to Base64 Encoder",
    "file-to-base64",
    [
      "file to base64 encoder",
      "base64 data uri file",
      "encode file base64",
      "browser base64 file",
    ]
  ),
  dataSeed(
    "base64-to-file-decoder",
    "Base64 to File Decoder",
    "base64-to-file",
    [
      "base64 to file decoder",
      "data uri to file",
      "decode base64 file",
      "browser base64 decoder",
    ],
    "Paste Base64 or a data URI"
  ),
  fileSeed("gzip-compressor", "GZIP Compressor", "gzip", [
    "gzip compressor",
    "compress file gzip",
    "create gz file",
    "browser gzip",
  ]),
  fileSeed("gzip-decompressor", "GZIP Decompressor", "gunzip", [
    "gzip decompressor",
    "decompress gz file",
    "extract gzip",
    "browser gunzip",
  ]),
  fileSeed("zip-file-viewer", "ZIP File Viewer", "zip-viewer", [
    "zip file viewer",
    "view zip contents",
    "list zip entries",
    "browser zip reader",
  ]),

  dataSeed(
    "json-formatter-validator",
    "JSON Formatter and Validator",
    "json-format",
    [
      "json formatter validator",
      "format json online",
      "json beautifier",
      "browser json validator",
    ],
    "Paste JSON to validate and format"
  ),
  dataSeed(
    "json-minifier",
    "JSON Minifier",
    "json-minify",
    [
      "json minifier",
      "minify json",
      "compress json whitespace",
      "browser json minify",
    ],
    "Paste JSON to minify"
  ),
  dataSeed(
    "json-diff",
    "JSON Diff",
    "json-diff",
    [
      "json diff",
      "compare json",
      "json difference checker",
      "browser json compare",
    ],
    "Paste the first JSON document",
    "Second JSON document",
    "Paste the second JSON document"
  ),
  dataSeed(
    "json-to-csv-converter",
    "JSON to CSV Converter",
    "json-to-csv",
    [
      "json to csv converter",
      "convert json array to csv",
      "json csv export",
      "browser json to csv",
    ],
    "Paste a JSON object or array"
  ),
  dataSeed(
    "csv-to-json-converter",
    "CSV to JSON Converter",
    "csv-to-json",
    [
      "csv to json converter",
      "convert csv to json",
      "csv parser json",
      "browser csv to json",
    ],
    "Paste CSV with a header row"
  ),
  dataSeed(
    "csv-validator-delimiter-detector",
    "CSV Validator and Delimiter Detector",
    "csv-validator",
    [
      "csv validator",
      "csv delimiter detector",
      "validate csv online",
      "browser csv checker",
    ],
    "Paste CSV to validate and detect delimiter"
  ),
  dataSeed(
    "yaml-formatter-validator",
    "YAML Formatter and Validator",
    "yaml-format",
    [
      "yaml formatter validator",
      "format yaml",
      "yaml validator",
      "browser yaml beautifier",
    ],
    "Paste YAML to validate and format"
  ),
  dataSeed(
    "yaml-to-json-converter",
    "YAML to JSON Converter",
    "yaml-to-json",
    [
      "yaml to json converter",
      "convert yaml to json",
      "yaml json migration",
      "browser yaml converter",
    ],
    "Paste YAML"
  ),
  dataSeed(
    "json-to-yaml-converter",
    "JSON to YAML Converter",
    "json-to-yaml",
    [
      "json to yaml converter",
      "convert json to yaml",
      "json yaml migration",
      "browser json yaml",
    ],
    "Paste JSON"
  ),
  dataSeed(
    "xml-formatter-validator",
    "XML Formatter and Validator",
    "xml-format",
    [
      "xml formatter validator",
      "format xml",
      "xml beautifier",
      "browser xml validator",
    ],
    "Paste XML"
  ),
  dataSeed(
    "xml-to-json-converter",
    "XML to JSON Converter",
    "xml-to-json",
    [
      "xml to json converter",
      "convert xml to json",
      "xml parser json",
      "browser xml converter",
    ],
    "Paste XML"
  ),
  dataSeed(
    "json-to-xml-converter",
    "JSON to XML Converter",
    "json-to-xml",
    [
      "json to xml converter",
      "convert json to xml",
      "json xml transform",
      "browser json xml",
    ],
    "Paste JSON"
  ),
  dataSeed(
    "url-encoder-decoder",
    "URL Encoder and Decoder",
    "url-codec",
    [
      "url encoder decoder",
      "encode url component",
      "decode url online",
      "browser url codec",
    ],
    "Paste a URL component or encoded string"
  ),
  dataSeed(
    "html-entity-encoder-decoder",
    "HTML Entity Encoder and Decoder",
    "html-entity",
    [
      "html entity encoder decoder",
      "encode html entities",
      "decode html entities",
      "browser html entities",
    ],
    "Paste text with HTML-sensitive characters"
  ),
  dataSeed(
    "jwt-decoder",
    "JWT Decoder",
    "jwt-decode",
    [
      "jwt decoder",
      "decode jwt token",
      "json web token viewer",
      "browser jwt decode",
    ],
    "Paste a JWT"
  ),
  dataSeed(
    "unix-timestamp-converter",
    "Unix Timestamp Converter",
    "timestamp",
    [
      "unix timestamp converter",
      "timestamp to date",
      "date to unix time",
      "browser timestamp converter",
    ],
    "Paste a Unix timestamp or ISO date"
  ),
];

const seededBrowserUtilityToolConfigs: BrowserUtilityToolConfig[] = seeds.map(
  (seed) => ({
    ...seed,
    accept: acceptFor(seed),
    cardText:
      seed.cardText ??
      `${seed.name} runs locally in your browser and returns copy-ready, testable output for ${seed.audience}.`,
    description:
      seed.description ??
      `${seed.name} helps ${seed.audience} ${seed.outcome} locally in the browser with copy-ready results, clear downloads, and deterministic validation.`,
    fileText: seed.fileText ?? fileTextFor(seed),
    placeholder:
      seed.placeholder ??
      "Paste input here, or choose a local file when the tool supports files.",
  })
);

const generalBrowserUtilityToolConfigs: BrowserUtilityToolConfig[] =
  generalBrowserUtilityPresets.map((preset) => ({
    accept: preset.accept,
    auxiliaryLabel: preset.auxiliaryLabel,
    auxiliaryPlaceholder: preset.auxiliaryPlaceholder,
    cardText: `${preset.name} runs locally in your browser and returns a copy-ready preflight, conversion, or checker report for general users.`,
    defaultAuxiliaryText: preset.defaultAuxiliaryText,
    description: `${preset.name} checks local ${familyNoun(
      preset.family
    )} input in the browser with measurable results, mobile-safe limits, copy-ready output, and no file upload.`,
    fileText: fileTextForGeneralPreset(preset.family, preset.mode),
    generalFamily: preset.family,
    inputMode: preset.inputMode,
    kind: "general",
    keywords: keywordsForGeneralTool(preset.name, preset.slug),
    multiple: preset.inputMode === "multi-file",
    name: preset.name,
    placeholder:
      preset.mode === "subtitle"
        ? "Paste SRT, VTT, transcript, or caption CSV text here."
        : undefined,
    selectHeading:
      preset.mode === "image"
        ? "Choose an image"
        : preset.mode === "pdf"
        ? "Choose a PDF"
        : "Choose a local file",
    slug: preset.slug,
  }));

export const browserUtilityToolConfigs: BrowserUtilityToolConfig[] = [
  ...seededBrowserUtilityToolConfigs,
  ...generalBrowserUtilityToolConfigs,
];

export const BROWSER_UTILITY_TOOL_SLUGS = browserUtilityToolConfigs.map(
  (config) => config.slug
);

export function getBrowserUtilityToolConfig(slug: string) {
  return browserUtilityToolConfigs.find((config) => config.slug === slug);
}

export function isBrowserUtilityToolSlug(slug: string) {
  return browserUtilityToolConfigs.some((config) => config.slug === slug);
}

export function isImageFormatUtilityToolSlug(slug: string) {
  return getBrowserUtilityToolConfig(slug)?.kind === "image-format";
}

function imageSeed(
  slug: string,
  name: string,
  operation: ImageGeometryOperation,
  keywords: string[]
): UtilitySeed {
  return {
    audience: "designers, publishers, developers, and support teams",
    imageGeometryOperation: operation,
    inputMode: "image",
    kind: "image-geometry",
    keywords,
    name,
    outcome:
      "measure or create a precise image result without uploading the source file",
    slug,
    topic: "image",
  };
}

function imageFormatSeed(
  slug: string,
  name: string,
  sourceTypes: ImageFormatConverterSourceType[],
  fixedTargetMimeType: ImageFormatConverterTargetMimeType,
  keywords: string[]
): UtilitySeed {
  return {
    audience:
      "people converting web, phone, design, and compatibility image files",
    fixedTargetMimeType,
    inputMode: "image",
    kind: "image-format",
    keywords,
    name,
    outcome:
      "convert one image format into a verified browser-generated output file",
    slug,
    sourceTypes,
    topic: "image",
  };
}

function pdfSeed(
  slug: string,
  name: string,
  operation: PdfToolOperation,
  keywords: string[],
  inputMode: "file" | "multi-file" = "file",
  auxiliaryLabel?: string,
  auxiliaryPlaceholder?: string
): UtilitySeed {
  return {
    audience:
      "students, operators, legal teams, and office users handling PDF files",
    auxiliaryLabel,
    auxiliaryPlaceholder,
    defaultAuxiliaryText:
      operation === "extract-pages"
        ? "1"
        : operation === "reorder-pages"
        ? "1"
        : undefined,
    inputMode,
    kind: "pdf",
    keywords,
    multiple: inputMode === "multi-file",
    name,
    operation,
    outcome: "inspect or transform PDF documents with local browser processing",
    slug,
    topic: "pdf",
  };
}

function fileSeed(
  slug: string,
  name: string,
  operation: FileToolOperation,
  keywords: string[],
  auxiliaryLabel?: string,
  auxiliaryPlaceholder?: string
): UtilitySeed {
  return {
    audience: "developers, QA teams, analysts, and privacy-conscious users",
    auxiliaryLabel,
    auxiliaryPlaceholder,
    inputMode: "file",
    kind: "file",
    keywords,
    name,
    operation,
    outcome: "inspect, encode, compress, or verify files without server upload",
    slug,
    topic: "file",
  };
}

function dataSeed(
  slug: string,
  name: string,
  operation: DataToolOperation,
  keywords: string[],
  placeholder: string,
  auxiliaryLabel?: string,
  auxiliaryPlaceholder?: string
): UtilitySeed {
  return {
    audience: "developers, SEO teams, API testers, and content operators",
    auxiliaryLabel,
    auxiliaryPlaceholder,
    inputMode: "text",
    kind: "data",
    keywords,
    name,
    operation,
    outcome:
      "format, validate, compare, encode, decode, or convert structured text",
    placeholder,
    slug,
    topic: "data",
  };
}

function acceptFor(seed: UtilitySeed) {
  if (seed.kind === "image-format") {
    return [
      ...(seed.sourceTypes ?? []).map((source) => source.extension),
      ...(seed.sourceTypes ?? []).flatMap((source) => source.inputMimeTypes),
    ].join(",");
  }
  if (seed.kind === "image-geometry") return IMAGE_ACCEPT;
  if (seed.kind === "pdf") {
    return seed.operation === "images-to-pdf"
      ? ".jpg,.jpeg,.png,image/jpeg,image/png"
      : PDF_ACCEPT;
  }
  if (seed.kind === "file") {
    if (seed.operation === "gunzip") return ".gz,application/gzip";
    if (seed.operation === "zip-viewer") return ".zip,application/zip";
    return ANY_FILE_ACCEPT;
  }
  return TEXT_ACCEPT;
}

function fileTextFor(seed: UtilitySeed) {
  if (seed.kind === "pdf") {
    if (seed.operation === "images-to-pdf") {
      return "Choose JPG or PNG images. The tool creates one PDF page per image locally.";
    }
    return "Choose a PDF file. PDF data is read locally in your browser.";
  }
  if (seed.kind === "file") {
    return "Choose a local file. Bytes are read in the browser for deterministic processing.";
  }
  if (seed.kind === "image-geometry") {
    return "Choose a supported image file. The source stays on this device.";
  }
  return "Paste text first. File loading is optional for text-like inputs.";
}

function fileTextForGeneralPreset(
  family: GeneralUtilityFamily,
  mode: "archive" | "image" | "media" | "pdf" | "subtitle"
) {
  if (mode === "archive") {
    return "Choose a ZIP containing form photos and signatures. The archive is inspected locally.";
  }
  if (mode === "pdf") {
    return "Choose a PDF file. Page and file facts are checked locally in your browser.";
  }
  if (mode === "media") {
    return family === "audio"
      ? "Choose an audio file. The tool keeps checker output available even when browser export is unsupported."
      : "Choose a video file. Short common-codec clips work best on mobile browsers.";
  }
  if (mode === "subtitle") {
    return "Paste subtitle text. The conversion and checks run locally in the browser.";
  }
  return "Choose an image. The tool checks dimensions, file size, format, and upload-risk signals locally.";
}

function familyNoun(family: GeneralUtilityFamily) {
  if (family === "application") return "photo, signature, or form";
  if (family === "audio") return "audio";
  if (family === "marketplace") return "product image";
  if (family === "pdf") return "PDF";
  if (family === "scan") return "document scan";
  if (family === "social") return "social creative";
  if (family === "subtitle") return "subtitle";
  return "video";
}

function keywordsForGeneralTool(name: string, slug: string) {
  const lowerName = name.toLowerCase();
  return [
    lowerName,
    `${lowerName} online`,
    `${lowerName} browser tool`,
    slug.replace(/-/g, " "),
  ];
}

function createToolDefinition(
  config: BrowserUtilityToolConfig
): ToolDefinition {
  const title = config.name;
  const description = `${config.name} ${config.description
    .replace(new RegExp(`^${escapeRegExp(config.name)}\\s*`, "i"), "")
    .trim()}`;

  return {
    cardDescription: config.cardText,
    comparisons: createComparisons(config),
    description,
    helperSections: helperSectionsFor(config),
    helperTitle: `${config.name} Guide`,
    intro: [
      `${config.name} ${config.description
        .replace(new RegExp(`^${escapeRegExp(config.name)}\\s*`, "i"), "")
        .trim()}`,
      `Use it when you need a local, repeatable result that can be copied, downloaded, and verified without judging visual taste.`,
    ],
    keywords: config.keywords,
    name: config.name,
    openSourceAlternatives: createOpenSourceAlternatives(config),
    previewImage: previewImageForConfig(config),
    references: referencesFor(
      config.kind === "image-format" ? "image" : topicFor(config)
    ),
    slug: config.slug,
    title,
  };
}

function helperSectionsFor(
  config: BrowserUtilityToolConfig
): ToolInfoSection[] {
  return [
    {
      bullets: [
        "The file or text is processed in the browser session.",
        "Result values are displayed with a copy-all button.",
        "Downloads are generated as browser Blob files when the tool creates output.",
      ],
      paragraphs: [
        `${config.name} is built for objective checks where the output can be validated by size, text, structure, page count, bytes, hashes, or generated file type.`,
      ],
      title: "What this tool does",
    },
    {
      bullets: [
        "Use original files when metadata, pages, bytes, or exact dimensions matter.",
        "For large files, keep the browser tab active until processing finishes.",
        "If a browser cannot decode a format, the tool shows a clear error instead of uploading it somewhere else.",
      ],
      paragraphs: [
        `The workflow fits ${
          config.inputMode === "text"
            ? "pasted text and text-like files"
            : "local file processing"
        } where privacy and repeatable output matter more than a full desktop application.`,
      ],
      title: "Input rules",
    },
    {
      bullets: [
        "Copy the complete labeled result for tickets, QA notes, or documentation.",
        "Download generated output files before closing the tab.",
        "Keep source files unchanged; generated downloads are separate browser outputs.",
      ],
      paragraphs: [
        `The result section focuses on concise, labeled values so ${config.name.toLowerCase()} can be checked by tests and by humans without subjective design review.`,
      ],
      title: "How to use the result",
    },
  ];
}

function referencesFor(topic: UtilityTopic): ToolReference[] {
  if (topic === "pdf") {
    return [
      {
        description:
          "JavaScript library documentation for creating, reading, splitting, merging, and modifying PDF files.",
        label: "pdf-lib documentation",
        url: "https://pdf-lib.js.org/",
      },
      {
        description:
          "Mozilla project documentation for browser-based PDF parsing and rendering workflows.",
        label: "PDF.js documentation",
        url: "https://mozilla.github.io/pdf.js/",
      },
      {
        description:
          "Adobe PDF reference landing page for the underlying document format family.",
        label: "Adobe PDF reference",
        url: "https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/",
      },
    ];
  }
  if (topic === "image") {
    return [
      {
        description:
          "MDN documentation for canvas image drawing and pixel-based browser output.",
        label: "MDN Canvas API",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API",
      },
      {
        description:
          "MDN documentation for creating object URLs for browser-generated downloads.",
        label: "MDN URL.createObjectURL",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static",
      },
      {
        description:
          "WHATWG image bitmap documentation for decoding browser-readable image sources.",
        label: "HTML image bitmap",
        url: "https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html",
      },
    ];
  }
  if (topic === "file") {
    return [
      {
        description:
          "MDN documentation for the browser File API used to read local user-selected files.",
        label: "MDN File API",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/File_API",
      },
      {
        description:
          "MDN documentation for Web Crypto digest support for SHA-family checksums.",
        label: "MDN SubtleCrypto digest",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest",
      },
      {
        description:
          "PKWARE APPNOTE documents the ZIP file format used by ZIP archive readers.",
        label: "ZIP APPNOTE",
        url: "https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT",
      },
    ];
  }
  return [
    {
      description:
        "ECMA-404 defines the JSON data interchange syntax used by JSON validators and formatters.",
      label: "ECMA-404 JSON standard",
      url: "https://www.ecma-international.org/publications-and-standards/standards/ecma-404/",
    },
    {
      description:
        "YAML specification for structured configuration and data serialization.",
      label: "YAML specification",
      url: "https://yaml.org/spec/",
    },
    {
      description:
        "RFC 7519 defines JSON Web Token structure and standard registered claims.",
      label: "RFC 7519 JSON Web Token",
      url: "https://www.rfc-editor.org/rfc/rfc7519",
    },
  ];
}

function topicFor(config: BrowserUtilityToolConfig): UtilityTopic {
  if (config.kind === "pdf") return "pdf";
  if (config.kind === "file") return "file";
  if (config.kind === "image-geometry") return "image";
  if (config.kind === "general") {
    const preset = getGeneralBrowserUtilityPreset(config.slug);
    if (preset?.family === "pdf") return "pdf";
    if (preset?.family === "subtitle") return "data";
    if (preset?.family === "video" || preset?.family === "audio") return "file";
    return "image";
  }
  return "data";
}

function previewImageForConfig(
  config: BrowserUtilityToolConfig
): ToolImage | undefined {
  if (config.kind !== "general") return undefined;
  const preset = getGeneralBrowserUtilityPreset(config.slug);
  const src =
    preset?.family === "pdf"
      ? "/tools/pdf-page-count-checker-preview.webp"
      : preset?.family === "subtitle"
      ? "/tools/srt-to-vtt-converter-preview.webp"
      : preset?.family === "video"
      ? "/tools/image-to-video-maker-preview.webp"
      : preset?.family === "audio"
      ? "/tools/image-histogram-generator-csv-preview.webp"
      : preset?.family === "application"
      ? "/tools/passport-photo-size-checker-preview.webp"
      : preset?.family === "marketplace"
      ? "/tools/etsy-listing-image-checker-preview.webp"
      : preset?.family === "scan"
      ? "/tools/scan-border-cropper-preview.webp"
      : "/tools/image-dimensions-checker-preview.webp";

  return {
    alt: `${config.name} preview showing a browser-local ${familyNoun(
      preset?.family ?? "scan"
    )} workflow with copy-ready results`,
    height: 900,
    sourcePrompt: `Shared compact preview image for ${config.name}, representing a local browser utility workflow with file cards, result chips, and no brand logos.`,
    src,
    width: 900,
  };
}

const competitorsByTopic: Record<UtilityTopic, MarketTool[]> = {
  data: [
    market(
      "cyberchef",
      "CyberChef",
      "https://gchq.github.io/CyberChef/",
      "client-side data workbench",
      "chained encoding, decoding, hashing, and data transforms"
    ),
    market(
      "toolcove",
      "ToolCove",
      "https://toolcove.dev/",
      "developer utility suite",
      "focused client-side developer tools"
    ),
    market(
      "jsonformatter",
      "JSONFormatter.org",
      "https://jsonformatter.org/",
      "online formatter collection",
      "JSON formatting, validation, and conversion tools"
    ),
    market(
      "freeformatter",
      "FreeFormatter",
      "https://www.freeformatter.com/",
      "online formatter collection",
      "formatting, validation, and web developer utilities"
    ),
    market(
      "code-beautify",
      "Code Beautify",
      "https://codebeautify.org/",
      "developer tool library",
      "formatters, converters, and validators"
    ),
    market(
      "jwt-io",
      "JWT.io",
      "https://jwt.io/",
      "JWT debugging site",
      "JWT decoding and token learning resources"
    ),
    market(
      "reqbin",
      "ReqBin",
      "https://reqbin.com/",
      "API testing tools",
      "request testing and data utilities"
    ),
    market(
      "browserling",
      "Browserling Tools",
      "https://www.browserling.com/tools",
      "browser-based tool suite",
      "text, encoding, and developer utilities"
    ),
    market(
      "devtoys",
      "DevToys",
      "https://devtoys.app/",
      "desktop developer toolbox",
      "offline utilities for developers"
    ),
    market(
      "jsonlint",
      "JSONLint",
      "https://jsonlint.com/",
      "JSON validator",
      "strict JSON validation and formatting"
    ),
  ],
  file: [
    market(
      "cyberchef",
      "CyberChef",
      "https://gchq.github.io/CyberChef/",
      "client-side data workbench",
      "hashing, compression, encoding, and binary inspection"
    ),
    market(
      "emn178",
      "Online Tools by emn178",
      "https://emn178.github.io/online-tools/",
      "hash and encoding tools",
      "browser hash calculators and encoders"
    ),
    market(
      "md5file",
      "MD5File",
      "https://emn178.github.io/online-tools/md5_checksum.html",
      "checksum calculator",
      "file hash calculation in the browser"
    ),
    market(
      "hashes-com",
      "Hashes.com",
      "https://hashes.com/en/tools/hash_identifier",
      "hash utility site",
      "hash identification and lookup workflows"
    ),
    market(
      "base64-guru",
      "Base64 Guru",
      "https://base64.guru/",
      "Base64 utility site",
      "Base64 conversion and repair"
    ),
    market(
      "filesignatures",
      "FileSignatures.net",
      "https://www.filesignatures.net/",
      "file signature database",
      "magic byte lookup and file identification"
    ),
    market(
      "hexed-it",
      "HexEd.it",
      "https://hexed.it/",
      "browser hex editor",
      "interactive byte-level file inspection"
    ),
    market(
      "ezyzip",
      "ezyZip",
      "https://www.ezyzip.com/",
      "archive web app",
      "ZIP archive viewing and extraction"
    ),
    market(
      "cloudconvert",
      "CloudConvert",
      "https://cloudconvert.com/",
      "hosted conversion platform",
      "hosted file conversion workflows"
    ),
    market(
      "aconvert",
      "Aconvert",
      "https://www.aconvert.com/",
      "online conversion site",
      "file conversion and compression utilities"
    ),
  ],
  image: [
    market(
      "cloudconvert",
      "CloudConvert",
      "https://cloudconvert.com/image-converter",
      "hosted image converter",
      "broad image format conversion"
    ),
    market(
      "convertio",
      "Convertio",
      "https://convertio.co/image-converter/",
      "hosted image converter",
      "many input formats and cloud import"
    ),
    market(
      "freeconvert",
      "FreeConvert",
      "https://www.freeconvert.com/image-converter",
      "hosted image converter",
      "format conversion with output options"
    ),
    market(
      "online-convert",
      "Online-Convert",
      "https://image.online-convert.com/",
      "hosted converter suite",
      "image conversion and optimization"
    ),
    market(
      "zamzar",
      "Zamzar",
      "https://www.zamzar.com/",
      "hosted file converter",
      "email and browser file conversion"
    ),
    market(
      "iloveimg",
      "iLoveIMG",
      "https://www.iloveimg.com/",
      "image tool suite",
      "image compression, resize, crop, and conversion"
    ),
    market(
      "canva",
      "Canva",
      "https://www.canva.com/features/image-converter/",
      "design platform",
      "image conversion inside a design workflow"
    ),
    market(
      "adobe-express",
      "Adobe Express",
      "https://www.adobe.com/express/feature/image/convert",
      "design and conversion platform",
      "image conversion alongside creative editing"
    ),
    market(
      "picflow",
      "Picflow",
      "https://picflow.com/convert",
      "browser image converter",
      "simple image format conversion"
    ),
    market(
      "pixelied",
      "Pixelied",
      "https://pixelied.com/convert",
      "design and image tool",
      "image conversion and editing workflows"
    ),
  ],
  pdf: [
    market(
      "adobe-acrobat",
      "Adobe Acrobat",
      "https://www.adobe.com/acrobat/online.html",
      "PDF platform",
      "hosted and desktop PDF workflows"
    ),
    market(
      "smallpdf",
      "Smallpdf",
      "https://smallpdf.com/pdf-tools",
      "PDF tool suite",
      "PDF conversion, organization, and editing"
    ),
    market(
      "ilovepdf",
      "iLovePDF",
      "https://www.ilovepdf.com/",
      "PDF tool suite",
      "PDF merge, split, convert, and organize workflows"
    ),
    market(
      "pdf24",
      "PDF24 Tools",
      "https://tools.pdf24.org/",
      "PDF tool suite",
      "browser and desktop PDF utilities"
    ),
    market(
      "sejda",
      "Sejda",
      "https://www.sejda.com/",
      "PDF editor suite",
      "PDF editing and page operations"
    ),
    market(
      "pdfcandy",
      "PDF Candy",
      "https://pdfcandy.com/",
      "PDF tool suite",
      "PDF conversion and page management"
    ),
    market(
      "xodo",
      "Xodo",
      "https://xodo.com/",
      "PDF productivity platform",
      "PDF viewing, editing, and signing"
    ),
    market(
      "pdfescape",
      "PDFescape",
      "https://www.pdfescape.com/",
      "PDF editor",
      "PDF editing and forms"
    ),
    market(
      "soda-pdf",
      "Soda PDF",
      "https://www.sodapdf.com/",
      "PDF software platform",
      "PDF editing, conversion, and e-signatures"
    ),
    market(
      "pdfgear",
      "PDFgear",
      "https://www.pdfgear.com/",
      "PDF app suite",
      "desktop and online PDF tools"
    ),
  ],
};

function createComparisons(config: BrowserUtilityToolConfig): ToolComparison[] {
  return competitorsByTopic[topicFor(config)].map((competitor) => ({
    analysisSections: [
      section(
        "Workflow fit",
        `${config.name} is narrow and direct: the user gives it one clear input, gets labeled output, and can copy or download the result without navigating a larger suite.`
      ),
      section(
        "Privacy posture",
        `The TextFaker workflow keeps processing in the browser for the supported input, while ${competitor.name} is usually a broader product or hosted tool with its own account, upload, or suite model.`
      ),
      section(
        "Validation",
        `${config.name} emphasizes deterministic output such as bytes, hashes, page counts, parsed fields, generated files, or formatted text that can be checked in tests.`
      ),
      section(
        "When to choose each",
        `Use ${config.name} for a quick browser-local task. Use ${competitor.name} when its wider ${competitor.focus} workflow is more important than a focused single-purpose result.`
      ),
    ],
    category: topicFor(config),
    comparisonRows: comparisonRows(config, competitor),
    competitorBestFor: [
      `teams already using ${competitor.name}`,
      `workflows needing ${competitor.focus}`,
      "users who prefer a larger suite over a focused single page",
    ],
    competitorName: competitor.name,
    competitorSummary: `${competitor.name} is a ${competitor.type} focused on ${competitor.focus}.`,
    competitorType: competitor.type,
    competitorUrl: competitor.url,
    conclusion: `${config.name} is better for a focused local browser result; ${competitor.name} is stronger when users want its wider product workflow.`,
    detailImage: detailImage(
      `/tools/shared-${topicFor(config)}-comparison.webp`,
      `${config.name} comparison with ${competitor.name}`,
      config.name
    ),
    ourBestFor: [
      "quick one-off browser-local checks",
      "copy-ready labeled results",
      "deterministic output that can be validated without subjective review",
    ],
    ourSummary: `${config.name} focuses on ${config.description.toLowerCase()}`,
    researchNotes: [
      `${competitor.name} is included because users often compare focused utilities against broader suites in this category.`,
      `${config.name} should not claim complete feature parity with ${competitor.name}.`,
      "The comparison keeps outbound links only in the official source section rendered by the shared page.",
    ],
    shortDescription: `Compare ${config.name} with ${competitor.name} for local utility work versus ${competitor.focus}.`,
    slug: `${config.slug}-vs-${competitor.slug}`,
  }));
}

function createOpenSourceAlternatives(
  config: BrowserUtilityToolConfig
): ToolOpenSourceAlternative[] {
  return competitorsByTopic[topicFor(config)].map((product) => {
    const primaryKeyword = `Open Source Alternatives to ${product.name}`;
    return {
      alternativeSignals: [
        signal(
          "Local processing",
          "Browser-local when the format is supported",
          product.focus
        ),
        signal(
          "Install path",
          "Open the web page and use the tool",
          "Product-specific account, app, or hosted workflow"
        ),
        signal(
          "Output model",
          "Copy-ready labels or generated file download",
          "Broader suite output and feature set"
        ),
        signal(
          "Validation",
          "Deterministic result checks",
          "Depends on product workflow"
        ),
      ],
      analysisSections: [
        section(
          "Alternative angle",
          `${config.name} is not presented as a clone of ${product.name}. It is a focused browser utility for users who want a smaller open-standards-powered workflow.`
        ),
        section(
          "Data handling",
          `The TextFaker page processes supported inputs locally in the browser. ${product.name} can still be the right choice when its broader product workflow is needed.`
        ),
        section(
          "Feature expectations",
          `${config.name} should be chosen for the exact task on the page, not for full replacement of every ${product.name} feature.`
        ),
        section(
          "Migration path",
          `Use ${config.name} for quick checks and generated files. Keep ${product.name} for teams, integrations, batch systems, or advanced product-specific workflows.`
        ),
      ],
      bestForOurTool:
        "Best for a quick browser-local task with labeled output and no larger suite setup.",
      bestForProprietaryTool: `Best when users need ${product.focus} inside ${product.name}.`,
      category: topicFor(config),
      comparisonRows: comparisonRows(config, product),
      detailImage: detailImage(
        `/tools/shared-${topicFor(config)}-open-source.webp`,
        `${primaryKeyword} visual comparison for ${config.name}`,
        primaryKeyword
      ),
      ourSummary: `${
        config.name
      } provides a focused browser-local route for ${config.description.toLowerCase()}`,
      primaryKeyword,
      proprietaryName: product.name,
      proprietarySummary: `${product.name} is a ${product.type} focused on ${product.focus}.`,
      proprietaryType: product.type,
      proprietaryUrl: product.url,
      researchNotes: [
        `${primaryKeyword} is the page keyword and must start the detail title and meta description.`,
        `${product.name} is proprietary or product-led for this comparison context unless its official site proves otherwise.`,
        "Do not imply TextFaker is fully open source; describe the page as browser-based, open-source-powered, or open-standards-powered where accurate.",
      ],
      shortDescription: `${primaryKeyword} for users who need ${config.name.toLowerCase()} style local utility work.`,
      slug: `${config.slug}-open-source-alternatives-to-${product.slug}`,
    };
  });
}

function comparisonRows(
  config: BrowserUtilityToolConfig,
  marketTool: MarketTool
) {
  return [
    row(
      "Primary job",
      config.name,
      marketTool.focus,
      "Choose the narrower tool when the task is already known."
    ),
    row(
      "Processing model",
      "Browser-local for supported inputs",
      "Product-specific workflow",
      "Local processing is simpler for sensitive one-off files."
    ),
    row(
      "Result style",
      "Copy-ready labels and generated downloads",
      "Suite-oriented output",
      "The best fit depends on whether users need one answer or a platform."
    ),
    row(
      "Setup",
      "Open the page and run the tool",
      "May involve account, upload, app, or larger UI",
      "Low setup matters for quick tasks."
    ),
    row(
      "Validation",
      "Deterministic checks and testable output",
      "Depends on product feature path",
      "Objective output is easier to automate."
    ),
    row(
      "Best use",
      "Single-purpose utility work",
      marketTool.type,
      "Neither tool needs to cover the other's whole surface."
    ),
  ];
}

function market(
  slug: string,
  name: string,
  url: string,
  type: string,
  focus: string
): MarketTool {
  return { focus, name, slug, type, url };
}

function row(
  aspect: string,
  ourValue: string,
  competitorValue: string,
  takeaway: string
) {
  return { aspect, competitorValue, ourValue, takeaway };
}

function section(title: string, paragraph: string) {
  return {
    bullets: [],
    paragraphs: [paragraph],
    title,
  };
}

function signal(label: string, ourValue: string, proprietaryValue: string) {
  return { label, ourValue, proprietaryValue };
}

function detailImage(src: string, alt: string, subject: string) {
  return {
    alt,
    height: 720,
    sourcePrompt: `Create a clean 16:9 editorial utility workflow image for ${subject}. Show concrete file cards, labeled result chips, and browser-local processing cues. Avoid logos, exact product UI, dark stock-photo styling, gradients, and people only typing at a laptop.`,
    src,
    width: 1280,
  };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const browserUtilityToolDefinitions: ToolDefinition[] =
  browserUtilityToolConfigs.map((config) => createToolDefinition(config));
