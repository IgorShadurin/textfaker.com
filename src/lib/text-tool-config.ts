import {
  averageSentenceLength,
  averageWordLength,
  buildTextAnalysisCopyText,
  characterEntropy,
  characterFrequency,
  checkBlocklist,
  checkSeoDescriptionLength,
  checkSeoTitleLength,
  checkSocialCharacterLimit,
  countText,
  detectStopwords,
  duplicateAdjacentWords,
  getLines,
  getNormalizedWords,
  getWords,
  letterFrequency,
  normalizeLineEndings,
  phraseFrequency,
  readabilityScores,
  readingTime,
  removeStopwords,
  repeatedNgrams,
  speakingTime,
  totalSyllables,
  wordEntropy,
  wordFrequency,
  type FrequencyItem,
} from "@/lib/text-analysis";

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

export type TextToolSlug = (typeof TEXT_TOOL_SLUGS)[number];

export type TextToolOptionKind = "wpm" | "keyword" | "ngramSize" | "blocklist";

export type TextToolOptions = {
  blocklist: string;
  keyword: string;
  ngramSize: number;
  wpm: number;
};

export type TextToolOptionConfig = {
  defaultValue: number | string;
  helper?: string;
  kind: TextToolOptionKind;
  label: string;
  max?: number;
  min?: number;
  placeholder?: string;
};

export type TextToolResultSection = {
  rows: Record<string, string | number | boolean | null | undefined>;
  title: string;
};

export type TextToolResultTable = {
  headers: string[];
  rows: string[][];
  title: string;
};

export type TextToolResultTextBlock = {
  text: string;
  title: string;
};

export type TextToolAnalysisResult = {
  copyText: string;
  isLarge: boolean;
  sections: TextToolResultSection[];
  summaryLabel: string;
  summaryValue: string;
  tables?: TextToolResultTable[];
  textBlocks?: TextToolResultTextBlock[];
};

export type TextToolConfig = {
  analyze: (text: string, options: TextToolOptions) => TextToolAnalysisResult;
  description: string;
  name: string;
  options?: TextToolOptionConfig[];
  placeholder: string;
  slug: TextToolSlug;
};

const shortTextPlaceholder =
  "Paste text here, or choose a local text file below.";

const longTextPlaceholder =
  "Paste an article, post, script, document, or metadata text here.";

export const textToolConfigs = [
  defineTool("word-counter", "Word Counter", shortTextPlaceholder, (text) => {
    const counts = countText(text);
    return smallResult("Words", counts.words, [
      rows("Word count", {
        Words: counts.words,
        "Unique words": counts.uniqueWords,
        Sentences: counts.sentences,
        Paragraphs: counts.paragraphs,
      }),
    ]);
  }),
  defineTool(
    "character-counter",
    "Character Counter",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return smallResult("Characters", counts.characters, [
        rows("Character counts", {
          Characters: counts.characters,
          "Code points": counts.codePoints,
          "Grapheme clusters": counts.graphemeClusters,
          "UTF-8 bytes": counts.utf8Bytes,
        }),
      ]);
    }
  ),
  defineTool(
    "sentence-counter",
    "Sentence Counter",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return smallResult("Sentences", counts.sentences, [
        rows("Sentence count", {
          Sentences: counts.sentences,
          Words: counts.words,
          "Average words per sentence": formatNumber(
            averageSentenceLength(text)
          ),
        }),
      ]);
    }
  ),
  defineTool(
    "paragraph-line-counter",
    "Paragraph and Line Counter",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return smallResult("Paragraphs", counts.paragraphs, [
        rows("Paragraph and line counts", {
          Paragraphs: counts.paragraphs,
          Lines: counts.lines,
          "Non-empty lines": counts.nonEmptyLines,
        }),
      ]);
    }
  ),
  defineTool(
    "reading-time-calculator",
    "Reading Time Calculator",
    longTextPlaceholder,
    (text, options) => {
      const timing = readingTime(text, options.wpm);
      return smallResult("Reading time", formatDuration(timing.seconds), [
        rows("Reading time", {
          "Estimated time": formatDuration(timing.seconds),
          Seconds: timing.seconds,
          "Words per minute": timing.wordsPerMinute,
          Words: countText(text).words,
        }),
      ]);
    },
    [
      {
        defaultValue: 225,
        helper: "Typical silent reading is often around 200-250 WPM.",
        kind: "wpm",
        label: "Reading WPM",
        max: 800,
        min: 50,
      },
    ]
  ),
  defineTool(
    "speaking-time-calculator",
    "Speaking Time Calculator",
    longTextPlaceholder,
    (text, options) => {
      const timing = speakingTime(text, options.wpm);
      return smallResult("Speaking time", formatDuration(timing.seconds), [
        rows("Speaking time", {
          "Estimated time": formatDuration(timing.seconds),
          Seconds: timing.seconds,
          "Words per minute": timing.wordsPerMinute,
          Words: countText(text).words,
        }),
      ]);
    },
    [
      {
        defaultValue: 150,
        helper: "Presentation speech is commonly around 130-170 WPM.",
        kind: "wpm",
        label: "Speaking WPM",
        max: 500,
        min: 50,
      },
    ]
  ),
  defineTool(
    "keyword-density-checker",
    "Keyword Density Checker",
    longTextPlaceholder,
    (text, options) => {
      const keyword = normalizeKeyword(options.keyword);
      if (!keyword) throw new Error("Enter a keyword or phrase to check.");
      const words = getNormalizedWords(text);
      const keywordWords = keyword.split(" ");
      const opportunities =
        keywordWords.length === 1
          ? words.length
          : Math.max(0, words.length - keywordWords.length + 1);
      const matches = countPhraseMatches(words, keywordWords);
      const density = opportunities > 0 ? (matches / opportunities) * 100 : 0;
      return smallResult("Density", `${formatNumber(density)}%`, [
        rows("Keyword density", {
          Keyword: keyword,
          Matches: matches,
          "Density percent": `${formatNumber(density)}%`,
          Words: words.length,
        }),
      ]);
    },
    [
      {
        defaultValue: "",
        kind: "keyword",
        label: "Keyword",
        placeholder: "example keyword",
      },
    ]
  ),
  defineTool(
    "word-frequency-table",
    "Word Frequency Table",
    longTextPlaceholder,
    (text) =>
      tableResult(
        "Word frequency ready",
        [
          rows("Word frequency summary", {
            Words: countText(text).words,
            "Unique words": countText(text).uniqueWords,
          }),
        ],
        [frequencyTable("Top words", wordFrequency(text))]
      )
  ),
  defineTool(
    "phrase-ngram-frequency-table",
    "Phrase N-Gram Frequency Table",
    longTextPlaceholder,
    (text, options) => {
      const size = normalizeInteger(options.ngramSize, 2, 1, 6);
      return tableResult(
        "N-gram frequency ready",
        [
          rows("Phrase frequency summary", {
            "N-gram size": size,
            Words: countText(text).words,
          }),
        ],
        [frequencyTable("Top phrases", phraseFrequency(text, size))]
      );
    },
    [
      {
        defaultValue: 2,
        kind: "ngramSize",
        label: "N-gram size",
        max: 6,
        min: 1,
      },
    ]
  ),
  defineTool(
    "flesch-kincaid-readability-calculator",
    "Flesch-Kincaid Readability Calculator",
    longTextPlaceholder,
    (text) => {
      const scores = readabilityScores(text);
      return smallResult(
        "Flesch-Kincaid grade",
        formatNumber(scores.fleschKincaidGrade),
        [
          rows("Flesch-Kincaid readability", {
            "Flesch-Kincaid grade": formatNumber(scores.fleschKincaidGrade),
            "Flesch Reading Ease": formatNumber(scores.fleschReadingEase),
            Words: countText(text).words,
            Sentences: countText(text).sentences,
          }),
        ]
      );
    }
  ),
  defineTool(
    "multi-readability-suite",
    "Multi-Readability Suite",
    longTextPlaceholder,
    (text) => {
      const scores = readabilityScores(text);
      return tableResult(
        "Readability suite ready",
        [
          rows("Readability summary", {
            Words: countText(text).words,
            Sentences: countText(text).sentences,
            Syllables: totalSyllables(text),
          }),
        ],
        [
          {
            headers: ["Score", "Value"],
            rows: [
              ["Flesch-Kincaid grade", formatNumber(scores.fleschKincaidGrade)],
              ["Flesch Reading Ease", formatNumber(scores.fleschReadingEase)],
              ["Gunning Fog", formatNumber(scores.gunningFog)],
              ["SMOG", formatNumber(scores.smog)],
              ["Coleman-Liau", formatNumber(scores.colemanLiau)],
              [
                "Automated Readability Index",
                formatNumber(scores.automatedReadabilityIndex),
              ],
            ],
            title: "Readability scores",
          },
        ]
      );
    }
  ),
  defineTool(
    "syllable-counter",
    "Syllable Counter",
    longTextPlaceholder,
    (text) =>
      smallResult("Syllables", totalSyllables(text), [
        rows("Syllable count", {
          Syllables: totalSyllables(text),
          Words: countText(text).words,
          "Average syllables per word": formatNumber(
            totalSyllables(text) / Math.max(1, countText(text).words)
          ),
        }),
      ])
  ),
  defineTool(
    "stopword-detector-remover",
    "Stopword Detector and Remover",
    longTextPlaceholder,
    (text) => {
      const stopwords = detectStopwords(text);
      return tableResult(
        "Stopword results ready",
        [
          rows("Stopword summary", {
            "Stopword matches": sumCounts(stopwords),
            "Unique stopwords": stopwords.length,
            Words: countText(text).words,
          }),
        ],
        [frequencyTable("Detected stopwords", stopwords)],
        [
          {
            text: removeStopwords(text),
            title: "Text with stopwords removed",
          },
        ]
      );
    }
  ),
  defineTool(
    "profanity-custom-blocklist-checker",
    "Profanity and Custom Blocklist Checker",
    longTextPlaceholder,
    (text, options) => {
      const terms = options.blocklist
        .split(/[\n,]+/u)
        .map((term) => term.trim())
        .filter(Boolean);
      const matches = checkBlocklist(text, terms);
      return tableResult(
        "Blocklist check ready",
        [
          rows("Blocklist summary", {
            Matches: sumCounts(
              matches.map((match) => ({
                count: match.count,
                value: match.term,
              }))
            ),
            "Unique matched terms": matches.length,
            "Custom terms": terms.length,
          }),
        ],
        [
          {
            headers: ["Term", "Count"],
            rows: matches.map((match) => [match.term, String(match.count)]),
            title: "Matched terms",
          },
        ]
      );
    },
    [
      {
        defaultValue: "",
        helper: "Comma or line separated custom terms.",
        kind: "blocklist",
        label: "Custom blocklist",
        placeholder: "brand term, restricted phrase",
      },
    ]
  ),
  defineTool(
    "duplicate-word-finder",
    "Duplicate Word Finder",
    longTextPlaceholder,
    (text) => {
      const duplicates = duplicateAdjacentWords(text);
      return tableResult(
        "Duplicate words ready",
        [
          rows("Duplicate word summary", {
            "Duplicate runs": duplicates.length,
            "Repeated word instances": sumCounts(
              duplicates.map((item) => ({
                count: item.count,
                value: item.word,
              }))
            ),
          }),
        ],
        [
          {
            headers: ["Word", "Count", "Word index"],
            rows: duplicates.map((item) => [
              item.word,
              String(item.count),
              String(item.index),
            ]),
            title: "Adjacent duplicate words",
          },
        ]
      );
    }
  ),
  defineTool(
    "duplicate-phrase-finder",
    "Duplicate Phrase Finder",
    longTextPlaceholder,
    (text, options) => {
      const size = normalizeInteger(options.ngramSize, 2, 2, 8);
      const duplicates = repeatedNgrams(text, size);
      return tableResult(
        "Duplicate phrases ready",
        [
          rows("Duplicate phrase summary", {
            "Phrase size": size,
            "Repeated phrases": duplicates.length,
          }),
        ],
        [
          {
            headers: ["Phrase", "Count", "Word positions"],
            rows: duplicates.map((item) => [
              item.phrase,
              String(item.count),
              item.positions.join(", "),
            ]),
            title: "Repeated phrases",
          },
        ]
      );
    },
    [
      {
        defaultValue: 2,
        kind: "ngramSize",
        label: "Phrase size",
        max: 8,
        min: 2,
      },
    ]
  ),
  defineTool(
    "shannon-text-entropy-calculator",
    "Shannon Text Entropy Calculator",
    longTextPlaceholder,
    (text) =>
      smallResult("Character entropy", formatNumber(characterEntropy(text)), [
        rows("Shannon entropy", {
          "Character entropy": formatNumber(characterEntropy(text)),
          "Word entropy": formatNumber(wordEntropy(text)),
          Characters: countText(text).characters,
          Words: countText(text).words,
        }),
      ])
  ),
  defineTool(
    "utf-8-byte-counter",
    "UTF-8 Byte Counter",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return smallResult("UTF-8 bytes", counts.utf8Bytes, [
        rows("UTF-8 byte count", {
          "UTF-8 bytes": counts.utf8Bytes,
          Characters: counts.characters,
          "Code points": counts.codePoints,
        }),
      ]);
    }
  ),
  defineTool(
    "unicode-grapheme-emoji-aware-counter",
    "Unicode Grapheme and Emoji-Aware Counter",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return smallResult("Grapheme clusters", counts.graphemeClusters, [
        rows("Unicode counts", {
          "Grapheme clusters": counts.graphemeClusters,
          "Code points": counts.codePoints,
          "UTF-16 code units": counts.characters,
          "UTF-8 bytes": counts.utf8Bytes,
        }),
      ]);
    }
  ),
  defineTool(
    "text-size-by-encoding",
    "Text Size by Encoding",
    shortTextPlaceholder,
    (text) => {
      const counts = countText(text);
      return tableResult(
        "Encoding sizes ready",
        [
          rows("Encoding size summary", {
            Characters: counts.characters,
            "Code points": counts.codePoints,
          }),
        ],
        [
          {
            headers: ["Encoding", "Bytes"],
            rows: [
              ["UTF-8", String(counts.utf8Bytes)],
              ["UTF-16", String(counts.utf16Bytes)],
              ["UTF-32", String(counts.utf32Bytes)],
            ],
            title: "Text size by encoding",
          },
        ]
      );
    }
  ),
  defineTool(
    "seo-meta-title-description-length-checker",
    "SEO Meta Title and Description Length Checker",
    "Paste the title on the first line and the meta description on the remaining lines.",
    (text) => {
      const [title = "", ...descriptionLines] = normalizeLineEndings(text)
        .split("\n")
        .map((line) => line.trim());
      const description = descriptionLines.join(" ").trim();
      const titleCheck = checkSeoTitleLength(title);
      const descriptionCheck = checkSeoDescriptionLength(description);
      return tableResult(
        "SEO length check ready",
        [
          rows("SEO length summary", {
            "Title status": formatLimitStatus(titleCheck.status),
            "Description status": formatLimitStatus(descriptionCheck.status),
          }),
        ],
        [
          {
            headers: ["Field", "Characters", "Target", "Status"],
            rows: [
              [
                titleCheck.label,
                String(titleCheck.count),
                "30-60",
                formatLimitStatus(titleCheck.status),
              ],
              [
                descriptionCheck.label,
                String(descriptionCheck.count),
                "120-160",
                formatLimitStatus(descriptionCheck.status),
              ],
            ],
            title: "SEO fields",
          },
        ]
      );
    }
  ),
  defineTool(
    "social-character-limit-checker",
    "Social Character Limit Checker",
    shortTextPlaceholder,
    (text) => {
      const checks = [
        checkSocialCharacterLimit("X post", text, 280),
        checkSocialCharacterLimit("LinkedIn post", text, 3000),
        checkSocialCharacterLimit("Instagram caption", text, 2200),
        checkSocialCharacterLimit("Facebook post", text, 63206),
      ];
      return tableResult(
        "Social limits ready",
        [
          rows("Social limit summary", {
            Characters: countText(text).graphemeClusters,
            "Passing limits": checks.filter((check) => check.ok).length,
          }),
        ],
        [
          {
            headers: ["Platform", "Characters", "Limit", "Remaining", "Status"],
            rows: checks.map((check) => [
              check.label,
              String(check.count),
              String(check.limit),
              String(check.remaining),
              formatLimitStatus(check.status),
            ]),
            title: "Social character limits",
          },
        ]
      );
    }
  ),
  defineTool(
    "longest-shortest-line-finder",
    "Longest and Shortest Line Finder",
    shortTextPlaceholder,
    (text) => {
      const lines = getLines(text).map((line, index) => ({
        index: index + 1,
        length: Array.from(line).length,
        text: line,
      }));
      const nonEmptyLines = lines.filter((line) => line.text.trim());
      const candidates = nonEmptyLines.length > 0 ? nonEmptyLines : lines;
      const longest = [...candidates].sort(
        (left, right) => right.length - left.length
      )[0];
      const shortest = [...candidates].sort(
        (left, right) => left.length - right.length
      )[0];
      return tableResult(
        "Line results ready",
        [
          rows("Line summary", {
            Lines: lines.length,
            "Longest line": longest?.index,
            "Longest length": longest?.length,
            "Shortest line": shortest?.index,
            "Shortest length": shortest?.length,
          }),
        ],
        [
          {
            headers: ["Type", "Line", "Characters", "Text"],
            rows: [
              [
                "Longest",
                String(longest?.index ?? ""),
                String(longest?.length ?? 0),
                longest?.text ?? "",
              ],
              [
                "Shortest",
                String(shortest?.index ?? ""),
                String(shortest?.length ?? 0),
                shortest?.text ?? "",
              ],
            ],
            title: "Longest and shortest lines",
          },
        ]
      );
    }
  ),
  defineTool(
    "average-word-sentence-length-stats",
    "Average Word and Sentence Length Stats",
    longTextPlaceholder,
    (text) =>
      smallResult(
        "Average word length",
        formatNumber(averageWordLength(text)),
        [
          rows("Average length stats", {
            "Average word length": formatNumber(averageWordLength(text)),
            "Average sentence length": formatNumber(
              averageSentenceLength(text)
            ),
            Words: countText(text).words,
            Sentences: countText(text).sentences,
          }),
        ]
      )
  ),
  defineTool(
    "character-letter-frequency-counter",
    "Character and Letter Frequency Counter",
    longTextPlaceholder,
    (text) =>
      tableResult(
        "Frequency results ready",
        [
          rows("Frequency summary", {
            Characters: countText(text).characters,
            Letters: letterFrequency(text).reduce(
              (total, item) => total + item.count,
              0
            ),
          }),
        ],
        [
          frequencyTable("Top characters", characterFrequency(text)),
          frequencyTable("Top letters", letterFrequency(text)),
        ]
      )
  ),
] satisfies TextToolConfig[];

export function getTextToolConfig(slug: string) {
  return textToolConfigs.find((config) => config.slug === slug) ?? null;
}

export function isTextToolSlug(slug: string): slug is TextToolSlug {
  return TEXT_TOOL_SLUGS.includes(slug as TextToolSlug);
}

function defineTool(
  slug: TextToolSlug,
  name: string,
  placeholder: string,
  analyze: TextToolConfig["analyze"],
  options?: TextToolOptionConfig[]
): TextToolConfig {
  return {
    analyze,
    description: `${name} runs locally in your browser and returns copy-ready text analysis.`,
    name,
    options,
    placeholder,
    slug,
  };
}

function smallResult(
  summaryLabel: string,
  summaryValue: string | number,
  sections: TextToolResultSection[]
): TextToolAnalysisResult {
  return {
    copyText: buildTextAnalysisCopyText(sections),
    isLarge: false,
    sections,
    summaryLabel,
    summaryValue: String(summaryValue),
  };
}

function tableResult(
  summaryValue: string,
  sections: TextToolResultSection[],
  tables: TextToolResultTable[],
  textBlocks: TextToolResultTextBlock[] = []
): TextToolAnalysisResult {
  const copySections = [
    ...sections,
    ...tables.map((table) =>
      rows(
        table.title,
        Object.fromEntries(
          table.rows.map((row, index) => [
            row[0] || `Row ${index + 1}`,
            row.slice(1).join(" | "),
          ])
        )
      )
    ),
    ...textBlocks.map((block) => rows(block.title, { Text: block.text })),
  ];

  return {
    copyText: buildTextAnalysisCopyText(copySections),
    isLarge: true,
    sections,
    summaryLabel: "Result",
    summaryValue,
    tables,
    textBlocks,
  };
}

function rows(
  title: string,
  sectionRows: TextToolResultSection["rows"]
): TextToolResultSection {
  return {
    rows: sectionRows,
    title,
  };
}

function frequencyTable(
  title: string,
  items: FrequencyItem[]
): TextToolResultTable {
  return {
    headers: ["Value", "Count"],
    rows: items
      .slice(0, 50)
      .map((item) => [printVisibleValue(item.value), String(item.count)]),
    title,
  };
}

function printVisibleValue(value: string) {
  if (value === " ") return "Space";
  if (value === "\n") return "Line break";
  if (value === "\t") return "Tab";
  return value;
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return remainder > 0 ? `${minutes} min ${remainder} sec` : `${minutes} min`;
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value);
}

function normalizeInteger(
  value: number,
  fallback: number,
  min: number,
  max: number
) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeKeyword(keyword: string) {
  return getNormalizedWords(keyword).join(" ");
}

function countPhraseMatches(words: string[], phrase: string[]) {
  if (phrase.length === 0 || words.length === 0) return 0;
  let count = 0;
  for (let index = 0; index <= words.length - phrase.length; index += 1) {
    if (phrase.every((word, offset) => words[index + offset] === word)) {
      count += 1;
    }
  }
  return count;
}

function sumCounts(items: { count: number }[]) {
  return items.reduce((total, item) => total + item.count, 0);
}

function formatLimitStatus(status: string) {
  if (status === "ok") return "OK";
  if (status === "too-short") return "Too short";
  if (status === "too-long") return "Too long";
  return status;
}
