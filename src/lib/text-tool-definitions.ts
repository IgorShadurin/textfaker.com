import type {
  ToolComparison,
  ToolComparisonRow,
  ToolDefinition,
  ToolInfoSection,
  ToolOpenSourceAlternative,
  ToolReference,
} from "./tools";

type TextToolSeed = {
  slug: string;
  name: string;
  category: string;
  action: string;
  output: string;
  audience: string;
  unit: string;
  references: ToolReference[];
};

type Competitor = {
  slug: string;
  name: string;
  url: string;
  type: string;
  focus: string;
};

type ProprietaryProduct = {
  slug: string;
  name: string;
  url: string;
  type: string;
  focus: string;
};

const COMPARISON_COMPETITORS: Competitor[] = [
  {
    slug: "grammarly",
    name: "Grammarly",
    url: "https://www.grammarly.com/",
    type: "AI writing assistant",
    focus: "grammar, style, and revision suggestions",
  },
  {
    slug: "prowritingaid",
    name: "ProWritingAid",
    url: "https://www.prowritingaid.com/",
    type: "writing analysis suite",
    focus: "long-form editing reports and manuscript feedback",
  },
  {
    slug: "hemingway-editor",
    name: "Hemingway Editor",
    url: "https://hemingwayapp.com/",
    type: "readability editor",
    focus: "plain-language revision and readability highlights",
  },
  {
    slug: "readable",
    name: "Readable",
    url: "https://readable.com/",
    type: "readability platform",
    focus: "readability scoring, text checks, and site audits",
  },
  {
    slug: "languagetool",
    name: "LanguageTool",
    url: "https://languagetool.org/",
    type: "grammar and style checker",
    focus: "multilingual corrections and writing assistance",
  },
  {
    slug: "quillbot",
    name: "QuillBot",
    url: "https://quillbot.com/",
    type: "paraphrasing platform",
    focus: "rewriting, summarizing, and citation workflows",
  },
  {
    slug: "wordtune",
    name: "Wordtune",
    url: "https://www.wordtune.com/",
    type: "AI rewriting assistant",
    focus: "sentence rewriting and tone alternatives",
  },
  {
    slug: "writer",
    name: "Writer",
    url: "https://writer.com/",
    type: "enterprise AI writing platform",
    focus: "brand governance and team writing workflows",
  },
  {
    slug: "sapling",
    name: "Sapling",
    url: "https://sapling.ai/",
    type: "AI writing assistant",
    focus: "business messaging suggestions and autocomplete",
  },
  {
    slug: "textmetrics",
    name: "Textmetrics",
    url: "https://textmetrics.com/",
    type: "content optimization platform",
    focus: "SEO, readability, and inclusive writing guidance",
  },
];

const PROPRIETARY_PRODUCTS: ProprietaryProduct[] = [
  {
    slug: "grammarly",
    name: "Grammarly",
    url: "https://www.grammarly.com/",
    type: "AI writing assistant",
    focus: "grammar, tone, and rewrite suggestions",
  },
  {
    slug: "prowritingaid",
    name: "ProWritingAid",
    url: "https://www.prowritingaid.com/",
    type: "writing analysis suite",
    focus: "draft reports and style coaching",
  },
  {
    slug: "hemingway-editor-plus",
    name: "Hemingway Editor Plus",
    url: "https://hemingwayapp.com/plus",
    type: "AI readability editor",
    focus: "readability rewrites and editor assistance",
  },
  {
    slug: "readable",
    name: "Readable",
    url: "https://readable.com/",
    type: "readability platform",
    focus: "readability scoring and content analysis",
  },
  {
    slug: "quillbot",
    name: "QuillBot",
    url: "https://quillbot.com/",
    type: "AI paraphrasing platform",
    focus: "rewriting, summarizing, and citation tools",
  },
  {
    slug: "wordtune",
    name: "Wordtune",
    url: "https://www.wordtune.com/",
    type: "AI rewriting assistant",
    focus: "rewrite suggestions and tone changes",
  },
  {
    slug: "writer",
    name: "Writer",
    url: "https://writer.com/",
    type: "enterprise writing platform",
    focus: "brand rules and governed AI writing",
  },
  {
    slug: "jasper",
    name: "Jasper",
    url: "https://www.jasper.ai/",
    type: "AI content platform",
    focus: "marketing copy generation and campaign content",
  },
  {
    slug: "copy-ai",
    name: "Copy.ai",
    url: "https://www.copy.ai/",
    type: "AI content platform",
    focus: "go-to-market copy generation and automation",
  },
  {
    slug: "writesonic",
    name: "Writesonic",
    url: "https://writesonic.com/",
    type: "AI writing platform",
    focus: "marketing copy, articles, and chat workflows",
  },
];

const GENERAL_TEXT_REFERENCES: ToolReference[] = [
  {
    label: "Unicode Text Segmentation",
    url: "https://www.unicode.org/reports/tr29/",
    description:
      "Defines word, sentence, line, and grapheme boundary behavior used by standards-based text counters.",
  },
  {
    label: "MDN Intl.Segmenter",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter",
    description:
      "Documents the browser segmentation API used for locale-aware word and grapheme handling.",
  },
  {
    label: "WHATWG Encoding Standard",
    url: "https://encoding.spec.whatwg.org/",
    description:
      "Defines browser text encodings for byte-size and UTF output calculations.",
  },
];

const READABILITY_REFERENCES: ToolReference[] = [
  {
    label: "Plain Language Guidelines",
    url: "https://www.plainlanguage.gov/guidelines/",
    description:
      "Provides public guidance for clear structure, plain wording, and readable public-facing text.",
  },
  {
    label: "Flesch-Kincaid Readability Tests",
    url: "https://en.wikipedia.org/wiki/Flesch%E2%80%93Kincaid_readability_tests",
    description:
      "Summarizes common formulas for grade-level and reading-ease scoring.",
  },
  {
    label: "Unicode Text Segmentation",
    url: "https://www.unicode.org/reports/tr29/",
    description:
      "Supports defensible word and sentence boundary handling before readability formulas are applied.",
  },
];

const SEO_REFERENCES: ToolReference[] = [
  {
    label: "Google Search Snippet Documentation",
    url: "https://developers.google.com/search/docs/appearance/snippet",
    description:
      "Explains how search result snippets can be generated from page titles, descriptions, and page content.",
  },
  {
    label: "Google Title Link Documentation",
    url: "https://developers.google.com/search/docs/appearance/title-link",
    description:
      "Documents title-link behavior that makes title length checks useful during publishing.",
  },
  {
    label: "Open Graph Protocol",
    url: "https://ogp.me/",
    description:
      "Documents social metadata fields that often share space with title and description checks.",
  },
];

export const TEXT_TOOL_SLUGS = [
  "word-counter",
  "character-counter",
  "sentence-counter",
  "paragraph-line-counter",
  "reading-time-calculator",
  "speaking-time-calculator",
  "keyword-density-checker",
  "word-frequency-table",
  "phrase-ngram-frequency-table",
  "flesch-kincaid-readability-calculator",
  "multi-readability-suite",
  "syllable-counter",
  "stopword-detector-remover",
  "profanity-custom-blocklist-checker",
  "duplicate-word-finder",
  "duplicate-phrase-finder",
  "shannon-text-entropy-calculator",
  "utf-8-byte-counter",
  "unicode-grapheme-emoji-aware-counter",
  "text-size-by-encoding",
  "seo-meta-title-description-length-checker",
  "social-character-limit-checker",
  "longest-shortest-line-finder",
  "average-word-sentence-length-stats",
  "character-letter-frequency-counter",
] as const;

const TEXT_TOOL_SEEDS: TextToolSeed[] = [
  {
    slug: "word-counter",
    name: "Word Counter",
    category: "Text counting",
    action: "counts words with boundary-aware segmentation",
    output: "word totals and related document length signals",
    audience: "editors, students, translators, and content teams",
    unit: "word",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "character-counter",
    name: "Character Counter",
    category: "Text counting",
    action: "counts characters with space-aware and trimmed views",
    output: "character totals for drafts, fields, and message limits",
    audience: "writers, product teams, and support teams",
    unit: "character",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "sentence-counter",
    name: "Sentence Counter",
    category: "Text counting",
    action: "counts sentence boundaries in pasted text",
    output: "sentence totals for readability and structure checks",
    audience: "copy editors, teachers, and documentation writers",
    unit: "sentence",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "paragraph-line-counter",
    name: "Paragraph and Line Counter",
    category: "Text structure",
    action: "counts paragraphs, blank lines, and visible line breaks",
    output: "paragraph and line totals for structured drafts",
    audience: "editors, legal reviewers, and support teams",
    unit: "paragraph",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "reading-time-calculator",
    name: "Reading Time Calculator",
    category: "Readability timing",
    action: "estimates reading duration from word count and pace",
    output: "reading-time estimates for articles and scripts",
    audience: "publishers, educators, and newsletter teams",
    unit: "reading minute",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "speaking-time-calculator",
    name: "Speaking Time Calculator",
    category: "Readability timing",
    action: "estimates spoken delivery time from words and pace",
    output: "speaking-time estimates for talks and voice scripts",
    audience: "presenters, podcasters, and video producers",
    unit: "speaking minute",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "keyword-density-checker",
    name: "Keyword Density Checker",
    category: "SEO text analysis",
    action: "calculates keyword use against total word count",
    output: "density percentages and keyword occurrence counts",
    audience: "SEO editors, content strategists, and marketers",
    unit: "keyword",
    references: SEO_REFERENCES,
  },
  {
    slug: "word-frequency-table",
    name: "Word Frequency Table",
    category: "Text frequency analysis",
    action: "groups repeated words into a sortable frequency table",
    output: "word counts, ranks, and repetition signals",
    audience: "researchers, editors, and localization teams",
    unit: "word",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "phrase-ngram-frequency-table",
    name: "Phrase N-Gram Frequency Table",
    category: "Text frequency analysis",
    action: "counts repeated phrases across configurable n-gram sizes",
    output: "phrase frequency tables and repetition patterns",
    audience: "SEO editors, researchers, and content auditors",
    unit: "phrase",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "flesch-kincaid-readability-calculator",
    name: "Flesch-Kincaid Readability Calculator",
    category: "Readability scoring",
    action:
      "calculates Flesch-Kincaid scores from words, sentences, and syllables",
    output: "reading ease and grade-level readability scores",
    audience: "teachers, editors, and public-sector writers",
    unit: "readability score",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "multi-readability-suite",
    name: "Multi-Readability Suite",
    category: "Readability scoring",
    action: "compares several readability formulas in one report",
    output: "multiple readability scores and interpretation notes",
    audience: "editors, compliance teams, and documentation teams",
    unit: "readability score",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "syllable-counter",
    name: "Syllable Counter",
    category: "Readability scoring",
    action: "estimates syllables for words and passages",
    output: "syllable totals for readability and verse checks",
    audience: "teachers, poets, editors, and language learners",
    unit: "syllable",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "stopword-detector-remover",
    name: "Stopword Detector and Remover",
    category: "Text cleanup",
    action: "detects common stopwords and can remove them from text",
    output: "stopword counts and filtered text",
    audience: "analysts, SEO editors, and NLP prototypers",
    unit: "stopword",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "profanity-custom-blocklist-checker",
    name: "Profanity and Custom Blocklist Checker",
    category: "Text moderation",
    action: "checks text against profanity terms and custom blocked phrases",
    output: "blocklist hits and moderation review signals",
    audience: "community teams, support teams, and product reviewers",
    unit: "blocked term",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "duplicate-word-finder",
    name: "Duplicate Word Finder",
    category: "Text cleanup",
    action: "finds adjacent or repeated duplicate words",
    output: "duplicate word hits for proofreading cleanup",
    audience: "editors, students, and documentation writers",
    unit: "duplicate word",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "duplicate-phrase-finder",
    name: "Duplicate Phrase Finder",
    category: "Text cleanup",
    action: "finds repeated phrases and recurring wording",
    output: "duplicate phrase hits and repetition clusters",
    audience: "editors, marketers, and manuscript reviewers",
    unit: "duplicate phrase",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "shannon-text-entropy-calculator",
    name: "Shannon Text Entropy Calculator",
    category: "Text statistics",
    action: "calculates Shannon entropy from character or token distribution",
    output: "entropy scores and distribution summaries",
    audience: "engineers, researchers, and security reviewers",
    unit: "entropy score",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "utf-8-byte-counter",
    name: "UTF-8 Byte Counter",
    category: "Encoding analysis",
    action: "counts bytes after UTF-8 encoding",
    output: "byte totals for storage, APIs, and field limits",
    audience: "developers, localization teams, and database admins",
    unit: "byte",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "unicode-grapheme-emoji-aware-counter",
    name: "Unicode Grapheme and Emoji-Aware Counter",
    category: "Unicode analysis",
    action: "counts user-perceived characters with emoji-aware segmentation",
    output: "grapheme counts for emoji, accents, and combined characters",
    audience: "developers, product teams, and localization teams",
    unit: "grapheme",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "text-size-by-encoding",
    name: "Text Size by Encoding",
    category: "Encoding analysis",
    action: "compares text size across common encodings",
    output: "encoding-specific byte totals and size differences",
    audience: "developers, localization teams, and data engineers",
    unit: "encoded byte",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "seo-meta-title-description-length-checker",
    name: "SEO Meta Title and Description Length Checker",
    category: "SEO text analysis",
    action: "checks title and description lengths for search snippets",
    output: "SEO metadata length warnings and preview-ready counts",
    audience: "SEO editors, marketers, and site owners",
    unit: "metadata character",
    references: SEO_REFERENCES,
  },
  {
    slug: "social-character-limit-checker",
    name: "Social Character Limit Checker",
    category: "Publishing limits",
    action: "checks draft length against social platform limits",
    output: "remaining character counts and platform-fit warnings",
    audience: "social media managers, marketers, and support teams",
    unit: "social character",
    references: SEO_REFERENCES,
  },
  {
    slug: "longest-shortest-line-finder",
    name: "Longest and Shortest Line Finder",
    category: "Text structure",
    action: "finds the longest and shortest lines in multiline text",
    output: "line length extremes for logs, poems, and formatted content",
    audience: "developers, editors, and data reviewers",
    unit: "line",
    references: GENERAL_TEXT_REFERENCES,
  },
  {
    slug: "average-word-sentence-length-stats",
    name: "Average Word and Sentence Length Stats",
    category: "Readability statistics",
    action: "calculates average word length and sentence length",
    output: "average length statistics for clarity review",
    audience: "editors, teachers, and content designers",
    unit: "average length",
    references: READABILITY_REFERENCES,
  },
  {
    slug: "character-letter-frequency-counter",
    name: "Character and Letter Frequency Counter",
    category: "Text frequency analysis",
    action: "counts letters and characters by frequency",
    output: "character frequency tables and letter distribution",
    audience: "researchers, puzzle makers, and language analysts",
    unit: "letter",
    references: GENERAL_TEXT_REFERENCES,
  },
];

function buildPreviewImage(tool: TextToolSeed) {
  return {
    src: `/tools/${tool.slug}-preview.webp`,
    alt: `${tool.name} browser interface preview with text metrics and result panels`,
    width: 900,
    height: 900,
    sourcePrompt: `${tool.name} preview image showing a browser-based text analysis workspace with pasted copy, ${tool.output}, neutral editorial UI, and precise metric cards`,
  };
}

function buildDetailImage(
  tool: TextToolSeed,
  kind: "comparisons" | "open-source-alternatives",
  slug: string,
  alt: string
) {
  return {
    src: `/tools/${tool.slug}/${kind}/${slug}.webp`,
    alt,
    width: 1200,
    height: 675,
    sourcePrompt: `${tool.name} detail image for ${kind} showing side-by-side text analysis results, browser-based workflow cues, metric cards, and neutral documentation styling`,
  };
}

function buildRows(
  tool: TextToolSeed,
  otherName: string,
  otherFocus: string,
  otherLabel: "competitor" | "proprietary"
): ToolComparisonRow[] {
  const otherValueKey =
    otherLabel === "competitor" ? "competitorValue" : "competitorValue";

  return [
    {
      aspect: "Primary job",
      ourValue: `${tool.name} is dedicated to ${tool.action}.`,
      [otherValueKey]: `${otherName} focuses on ${otherFocus}.`,
      takeaway: `Choose ${tool.name} when the ${tool.unit} result is the main task.`,
    },
    {
      aspect: "Workflow depth",
      ourValue:
        "Single-purpose input, instant calculation, and copy-ready results.",
      [otherValueKey]:
        "Broader writing workflows often include rewriting, document history, or team settings.",
      takeaway: "A focused calculator is faster for a quick measurement pass.",
    },
    {
      aspect: "Browser model",
      ourValue:
        "Browser-based and standards-based, with no claim that the service itself is open source.",
      [otherValueKey]:
        "Usually delivered as a hosted writing product, extension, editor, or account-based suite.",
      takeaway:
        "The simpler model fits lightweight checks before a separate writing review.",
    },
    {
      aspect: "Result format",
      ourValue: `Emphasizes ${tool.output}.`,
      [otherValueKey]:
        "Emphasizes writing suggestions, content optimization, or managed editor feedback.",
      takeaway:
        "Metric-first output is easier to audit and compare between drafts.",
    },
    {
      aspect: "Best fit",
      ourValue: `Useful for ${tool.audience}.`,
      [otherValueKey]:
        "Useful when a team wants a broader assistant around drafting and revision.",
      takeaway:
        "The tools can complement each other rather than replace every workflow.",
    },
    {
      aspect: "Decision point",
      ourValue:
        "Best for quick checks where transparency and repeatable counts matter.",
      [otherValueKey]:
        "Best for full writing assistance, managed guidance, or AI-supported editing.",
      takeaway: `Use ${tool.name} for the measurement step and ${otherName} when broader writing support is needed.`,
    },
  ];
}

function buildAnalysisSections(
  tool: TextToolSeed,
  otherName: string,
  otherFocus: string
): ToolComparison["analysisSections"] {
  return [
    {
      title: "Measurement Scope",
      paragraphs: [
        `${tool.name} keeps the workflow centered on ${tool.output}. ${otherName} has a broader product surface around ${otherFocus}, so it can be better after the raw measurement is already understood.`,
      ],
    },
    {
      title: "Workflow Fit",
      paragraphs: [
        `The focused tool is useful when ${tool.audience} need a fast result without opening a full writing workspace. That makes it practical for spot checks, QA notes, and repeatable editorial reviews.`,
      ],
    },
    {
      title: "Transparency",
      paragraphs: [
        `A standards-based browser calculation makes the ${tool.unit} result easy to explain. Broader writing tools may combine scoring, suggestions, and generated revisions that are valuable but less isolated.`,
      ],
    },
    {
      title: "Buying Signal",
      paragraphs: [
        `If the immediate question is whether text meets a numeric or structural target, ${tool.name} is the more direct fit. If the next question is how to rewrite the content, ${otherName} may be useful later in the process.`,
      ],
    },
  ];
}

function buildResearchNotes(tool: TextToolSeed, otherName: string) {
  return [
    `${tool.name} is modeled as a browser-based utility for ${tool.output}.`,
    `${otherName} is treated as a writing product with a broader editing or content workflow.`,
    "The comparison avoids source-code claims and focuses on observable workflow, scope, and fit.",
  ];
}

function buildComparison(
  tool: TextToolSeed,
  competitor: Competitor
): ToolComparison {
  const slug = `${tool.slug}-vs-${competitor.slug}`;

  return {
    slug,
    competitorName: competitor.name,
    competitorUrl: competitor.url,
    category: tool.category,
    competitorType: competitor.type,
    shortDescription: `${tool.name} vs ${competitor.name} for choosing between focused text metrics and broader writing assistance.`,
    ourSummary: `${tool.name} ${tool.action} and returns ${tool.output}.`,
    competitorSummary: `${competitor.name} focuses on ${competitor.focus}.`,
    conclusion: `${tool.name} is the direct choice for ${tool.output}; ${competitor.name} is better when broader writing assistance is part of the job.`,
    ourBestFor: [
      `Checking ${tool.unit} results quickly`,
      "Reviewing pasted text without a full writing suite",
      "Documenting repeatable editorial measurements",
    ],
    competitorBestFor: [
      "Receiving writing suggestions",
      "Managing a broader draft workflow",
      "Using product features beyond raw text metrics",
    ],
    comparisonRows: buildRows(
      tool,
      competitor.name,
      competitor.focus,
      "competitor"
    ),
    analysisSections: buildAnalysisSections(
      tool,
      competitor.name,
      competitor.focus
    ),
    researchNotes: buildResearchNotes(tool, competitor.name),
    detailImage: buildDetailImage(
      tool,
      "comparisons",
      slug,
      `${tool.name} vs ${competitor.name} comparison detail image`
    ),
  };
}

function buildAlternativeSignals(
  tool: TextToolSeed,
  product: ProprietaryProduct
): ToolOpenSourceAlternative["alternativeSignals"] {
  return [
    {
      label: "Access model",
      ourValue:
        "Browser-based utility with open-source-powered text handling patterns.",
      proprietaryValue: `${product.name} is a hosted proprietary product.`,
    },
    {
      label: "Core output",
      ourValue: tool.output,
      proprietaryValue: product.focus,
    },
    {
      label: "Workflow shape",
      ourValue: "Focused measurement and review.",
      proprietaryValue: "Broader writing, generation, or editing workflow.",
    },
    {
      label: "Implementation claim",
      ourValue:
        "Standards-based browser experience, not presented as open source.",
      proprietaryValue: "Commercial product with vendor-managed features.",
    },
  ];
}

function buildAlternativeSections(
  tool: TextToolSeed,
  product: ProprietaryProduct
): ToolOpenSourceAlternative["analysisSections"] {
  return [
    {
      title: "Alternative Framing",
      paragraphs: [
        `${tool.name} is positioned as a browser-based, standards-based alternative for users who need ${tool.output}. It does not claim that TextFaker itself is open source.`,
      ],
    },
    {
      title: "Where It Replaces",
      paragraphs: [
        `For a quick ${tool.unit} check, the focused utility can replace opening ${product.name}. It is especially useful when the task is measurement rather than rewriting or generating copy.`,
      ],
    },
    {
      title: "Where It Does Not Replace",
      paragraphs: [
        `${product.name} remains a better match when teams need ${product.focus}, account workflows, integrations, or managed writing guidance.`,
      ],
    },
    {
      title: "Practical Stack",
      paragraphs: [
        `A practical workflow is to use ${tool.name} for the transparent metric pass, then use a broader writing product only when the draft needs revision support after the numbers are known.`,
      ],
    },
  ];
}

function buildOpenSourceAlternative(
  tool: TextToolSeed,
  product: ProprietaryProduct
): ToolOpenSourceAlternative {
  const slug = `${tool.slug}-open-source-alternatives-to-${product.slug}`;
  const primaryKeyword = `Open Source Alternatives to ${product.name}`;

  return {
    slug,
    primaryKeyword,
    proprietaryName: product.name,
    proprietaryUrl: product.url,
    category: tool.category,
    proprietaryType: product.type,
    shortDescription: `${primaryKeyword} for users who need ${tool.output} without starting in a full proprietary writing platform.`,
    ourSummary: `${tool.name} is browser-based and open-source-powered for focused ${tool.unit} analysis.`,
    proprietarySummary: `${product.name} is a proprietary product focused on ${product.focus}.`,
    bestForOurTool: `Fast ${tool.output} checks by ${tool.audience}.`,
    bestForProprietaryTool: `Managed writing workflows that need ${product.focus}.`,
    researchNotes: [
      `${product.name} is listed as a proprietary writing or content product.`,
      `${tool.name} is described as browser-based and standards-based rather than open source.`,
      "The alternative framing separates focused measurement from full writing assistance.",
    ],
    alternativeSignals: buildAlternativeSignals(tool, product),
    comparisonRows: buildRows(tool, product.name, product.focus, "proprietary"),
    analysisSections: buildAlternativeSections(tool, product),
    detailImage: buildDetailImage(
      tool,
      "open-source-alternatives",
      slug,
      `${primaryKeyword} detail image for ${tool.name}`
    ),
  };
}

function buildHelperSections(tool: TextToolSeed): ToolInfoSection[] {
  return [
    {
      title: `How ${tool.name} Works`,
      paragraphs: [
        `${tool.name} accepts pasted text, ${tool.action}, and presents ${tool.output} in a compact browser workflow.`,
      ],
      bullets: [
        `Review ${tool.unit} totals before publishing or sending.`,
        "Compare drafts using the same measurement rules.",
        "Keep the calculation separate from rewriting decisions.",
      ],
    },
    {
      title: "When To Use It",
      paragraphs: [
        `Use the tool when ${tool.audience} need a quick, repeatable check before moving text into an editor, CMS, social composer, or review queue.`,
      ],
    },
    {
      title: "What To Check Next",
      paragraphs: [
        `After the ${tool.unit} result is known, compare the draft against the relevant limit, style rule, or readability target. The metric is a decision aid, not a replacement for editorial judgment.`,
      ],
    },
  ];
}

function buildKeywords(tool: TextToolSeed) {
  return [
    tool.name.toLowerCase(),
    tool.slug,
    `${tool.unit} checker`,
    `${tool.category.toLowerCase()} tool`,
    "browser text analysis",
    "text metrics",
  ];
}

function buildToolDefinition(tool: TextToolSeed): ToolDefinition {
  return {
    slug: tool.slug,
    name: tool.name,
    title: `${tool.name} - Browser Text Metrics Tool`,
    description: `${tool.name} ${tool.action} and returns ${tool.output} for ${tool.audience}.`,
    keywords: buildKeywords(tool),
    cardDescription: `Check ${tool.output} with a focused browser-based text utility.`,
    intro: [
      `${tool.name} is a focused browser tool for ${tool.audience} that ${tool.action} without opening a full writing suite.`,
      `Paste text, review ${tool.output}, and use the result as a repeatable checkpoint before editing, publishing, or sharing.`,
    ],
    previewImage: buildPreviewImage(tool),
    helperTitle: `${tool.name} Guide`,
    helperSections: buildHelperSections(tool),
    references: tool.references,
    comparisons: COMPARISON_COMPETITORS.map((competitor) =>
      buildComparison(tool, competitor)
    ),
    openSourceAlternatives: PROPRIETARY_PRODUCTS.map((product) =>
      buildOpenSourceAlternative(tool, product)
    ),
  };
}

export const textToolDefinitions = TEXT_TOOL_SEEDS.map(
  buildToolDefinition
) satisfies ToolDefinition[];
