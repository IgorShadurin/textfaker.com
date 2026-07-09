export type FrequencyItem = {
  count: number;
  value: string;
};

export type TextCounts = {
  characters: number;
  codePoints: number;
  graphemeClusters: number;
  utf8Bytes: number;
  utf16Bytes: number;
  utf32Bytes: number;
  words: number;
  uniqueWords: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  nonEmptyLines: number;
};

export type ReadabilityScores = {
  automatedReadabilityIndex: number;
  colemanLiau: number;
  fleschKincaidGrade: number;
  fleschReadingEase: number;
  gunningFog: number;
  smog: number;
};

export type TextAnalysisTiming = {
  minutes: number;
  seconds: number;
  wordsPerMinute: number;
};

export type DuplicateAdjacentWord = {
  count: number;
  index: number;
  word: string;
};

export type RepeatedNgram = {
  count: number;
  phrase: string;
  positions: number[];
};

export type LimitCheck = {
  count: number;
  label: string;
  limit: number;
  max?: number;
  min?: number;
  ok: boolean;
  remaining: number;
  status: "ok" | "too-short" | "too-long";
};

export type BlocklistMatch = {
  count: number;
  term: string;
};

export const DEFAULT_READING_WPM = 225;
export const DEFAULT_SPEAKING_WPM = 150;

export const ENGLISH_STOPWORDS = new Set([
  "a",
  "about",
  "above",
  "after",
  "again",
  "against",
  "all",
  "am",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "because",
  "been",
  "before",
  "being",
  "below",
  "between",
  "both",
  "but",
  "by",
  "can",
  "did",
  "do",
  "does",
  "doing",
  "down",
  "each",
  "few",
  "for",
  "from",
  "further",
  "had",
  "has",
  "have",
  "having",
  "he",
  "her",
  "here",
  "hers",
  "herself",
  "him",
  "himself",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "itself",
  "just",
  "me",
  "more",
  "most",
  "my",
  "myself",
  "no",
  "nor",
  "not",
  "now",
  "of",
  "off",
  "on",
  "once",
  "only",
  "or",
  "other",
  "our",
  "ours",
  "ourselves",
  "out",
  "over",
  "own",
  "s",
  "same",
  "she",
  "should",
  "so",
  "some",
  "such",
  "t",
  "than",
  "that",
  "the",
  "their",
  "theirs",
  "them",
  "themselves",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "to",
  "too",
  "under",
  "until",
  "up",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "why",
  "will",
  "with",
  "you",
  "your",
  "yours",
  "yourself",
  "yourselves",
]);

export const DEFAULT_BLOCKLIST = new Set([
  "asshole",
  "bitch",
  "crap",
  "damn",
  "fuck",
  "hell",
  "shit",
]);

export function normalizeLineEndings(text: string) {
  return text.replace(/\r\n?/g, "\n");
}

export function getWords(text: string) {
  return (
    normalizeLineEndings(text).match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ??
    []
  );
}

export function getNormalizedWords(text: string) {
  return getWords(text).map((word) => word.toLocaleLowerCase("en-US"));
}

export function getSentences(text: string) {
  const normalized = normalizeLineEndings(text).trim();
  if (!normalized) return [];

  const matches = normalized.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [];
  return matches.map((sentence) => sentence.trim()).filter(Boolean);
}

export function getParagraphs(text: string) {
  const normalized = normalizeLineEndings(text).trim();
  if (!normalized) return [];
  return normalized
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function getLines(text: string) {
  const normalized = normalizeLineEndings(text);
  if (normalized.length === 0) return [];
  return normalized.split("\n");
}

export function countGraphemeClusters(text: string) {
  const normalized = normalizeLineEndings(text);
  const segmenterCtor = Intl.Segmenter;
  if (typeof segmenterCtor === "function") {
    const segmenter = new segmenterCtor(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(normalized)).length;
  }
  return Array.from(normalized).length;
}

export function countUtf8Bytes(text: string) {
  return new TextEncoder().encode(normalizeLineEndings(text)).length;
}

export function countUtf16Bytes(text: string) {
  return normalizeLineEndings(text).length * 2;
}

export function countUtf32Bytes(text: string) {
  return Array.from(normalizeLineEndings(text)).length * 4;
}

export function countText(text: string): TextCounts {
  const normalized = normalizeLineEndings(text);
  const words = getNormalizedWords(normalized);
  const lines = getLines(normalized);

  return {
    characters: normalized.length,
    codePoints: Array.from(normalized).length,
    graphemeClusters: countGraphemeClusters(normalized),
    utf8Bytes: countUtf8Bytes(normalized),
    utf16Bytes: countUtf16Bytes(normalized),
    utf32Bytes: countUtf32Bytes(normalized),
    words: words.length,
    uniqueWords: new Set(words).size,
    sentences: getSentences(normalized).length,
    paragraphs: getParagraphs(normalized).length,
    lines: lines.length,
    nonEmptyLines: lines.filter((line) => line.trim().length > 0).length,
  };
}

export function wordFrequency(text: string) {
  return frequencyFromItems(getNormalizedWords(text));
}

export function characterFrequency(
  text: string,
  options: { caseSensitive?: boolean } = {}
) {
  const characters = Array.from(normalizeLineEndings(text)).map((character) =>
    options.caseSensitive ? character : character.toLocaleLowerCase("en-US")
  );
  return frequencyFromItems(characters);
}

export function letterFrequency(
  text: string,
  options: { caseSensitive?: boolean } = {}
) {
  const letters = Array.from(normalizeLineEndings(text))
    .filter((character) => /\p{L}/u.test(character))
    .map((letter) =>
      options.caseSensitive ? letter : letter.toLocaleLowerCase("en-US")
    );
  return frequencyFromItems(letters);
}

export function phraseFrequency(text: string, n = 2) {
  return ngramFrequency(getNormalizedWords(text), n);
}

export function ngramFrequency(tokens: string[], n = 2) {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("n must be a positive integer");
  }

  const phrases: string[] = [];
  for (let index = 0; index <= tokens.length - n; index += 1) {
    phrases.push(tokens.slice(index, index + n).join(" "));
  }
  return frequencyFromItems(phrases);
}

export function averageWordLength(text: string) {
  const words = getWords(text);
  if (words.length === 0) return 0;
  return sum(words.map((word) => Array.from(word).length)) / words.length;
}

export function averageSentenceLength(text: string) {
  const sentenceCount = getSentences(text).length;
  if (sentenceCount === 0) return 0;
  return getWords(text).length / sentenceCount;
}

export function readingTime(
  text: string,
  wordsPerMinute = DEFAULT_READING_WPM
) {
  return calculateTime(getWords(text).length, wordsPerMinute);
}

export function speakingTime(
  text: string,
  wordsPerMinute = DEFAULT_SPEAKING_WPM
) {
  return calculateTime(getWords(text).length, wordsPerMinute);
}

export function estimateEnglishSyllables(word: string) {
  const normalized = word
    .toLocaleLowerCase("en-US")
    .replace(/^[^a-z]+|[^a-z]+$/g, "");
  if (!normalized) return 0;

  if (normalized.length <= 3) return 1;

  const withoutSilentE = normalized.replace(
    /(?:[^laeiouy]es|ed|[^laeiouy]e)$/u,
    ""
  );
  const groups = withoutSilentE.match(/[aeiouy]+/g);
  let count = groups?.length ?? 1;

  if (/\b(?:[^aeiouy]*le)$/u.test(normalized) && normalized.length > 2) {
    count += 1;
  }

  return Math.max(1, count);
}

export function totalSyllables(text: string) {
  return sum(getWords(text).map(estimateEnglishSyllables));
}

export function readabilityScores(text: string): ReadabilityScores {
  const words = getWords(text);
  const wordCount = words.length;
  const sentenceCount = getSentences(text).length;
  if (wordCount === 0 || sentenceCount === 0) {
    return {
      automatedReadabilityIndex: 0,
      colemanLiau: 0,
      fleschKincaidGrade: 0,
      fleschReadingEase: 0,
      gunningFog: 0,
      smog: 0,
    };
  }

  const syllableCounts = words.map(estimateEnglishSyllables);
  const syllables = sum(syllableCounts);
  const complexWords = syllableCounts.filter((count) => count >= 3).length;
  const letters = Array.from(normalizeLineEndings(text)).filter((character) =>
    /[\p{L}\p{N}]/u.test(character)
  ).length;
  const averageSentenceWords = wordCount / sentenceCount;
  const averageWordSyllables = syllables / wordCount;
  const lettersPer100Words = (letters / wordCount) * 100;
  const sentencesPer100Words = (sentenceCount / wordCount) * 100;

  return {
    automatedReadabilityIndex: cleanNumber(
      4.71 * (letters / wordCount) + 0.5 * averageSentenceWords - 21.43
    ),
    colemanLiau: cleanNumber(
      0.0588 * lettersPer100Words - 0.296 * sentencesPer100Words - 15.8
    ),
    fleschKincaidGrade: cleanNumber(
      0.39 * averageSentenceWords + 11.8 * averageWordSyllables - 15.59
    ),
    fleschReadingEase: cleanNumber(
      206.835 - 1.015 * averageSentenceWords - 84.6 * averageWordSyllables
    ),
    gunningFog: cleanNumber(
      0.4 * (averageSentenceWords + 100 * (complexWords / wordCount))
    ),
    smog: cleanNumber(
      1.043 * Math.sqrt(complexWords * (30 / sentenceCount)) + 3.1291
    ),
  };
}

export function shannonEntropy(items: string[]) {
  if (items.length === 0) return 0;
  const frequencies = frequencyFromItems(items);
  return frequencies.reduce((entropy, item) => {
    const probability = item.count / items.length;
    return entropy - probability * Math.log2(probability);
  }, 0);
}

export function characterEntropy(text: string) {
  return shannonEntropy(Array.from(normalizeLineEndings(text)));
}

export function wordEntropy(text: string) {
  return shannonEntropy(getNormalizedWords(text));
}

export function duplicateAdjacentWords(text: string): DuplicateAdjacentWord[] {
  const words = getNormalizedWords(text);
  const duplicates: DuplicateAdjacentWord[] = [];

  for (let index = 1; index < words.length; index += 1) {
    if (words[index] !== words[index - 1]) continue;

    const previous = duplicates[duplicates.length - 1];
    if (
      previous &&
      previous.word === words[index] &&
      previous.index + previous.count === index
    ) {
      previous.count += 1;
    } else {
      duplicates.push({ count: 2, index: index - 1, word: words[index] ?? "" });
    }
  }

  return duplicates;
}

export function repeatedNgrams(text: string, n = 2): RepeatedNgram[] {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("n must be a positive integer");
  }

  const words = getNormalizedWords(text);
  const seen = new Map<string, number[]>();
  for (let index = 0; index <= words.length - n; index += 1) {
    const phrase = words.slice(index, index + n).join(" ");
    seen.set(phrase, [...(seen.get(phrase) ?? []), index]);
  }

  return Array.from(seen.entries())
    .filter(([, positions]) => positions.length > 1)
    .map(([phrase, positions]) => ({
      count: positions.length,
      phrase,
      positions,
    }))
    .sort(
      (left, right) =>
        right.count - left.count || left.phrase.localeCompare(right.phrase)
    );
}

export function detectStopwords(
  text: string,
  stopwords: Set<string> = ENGLISH_STOPWORDS
) {
  return frequencyFromItems(
    getNormalizedWords(text).filter((word) => stopwords.has(word))
  );
}

export function removeStopwords(
  text: string,
  stopwords: Set<string> = ENGLISH_STOPWORDS
) {
  return getWords(text)
    .filter((word) => !stopwords.has(word.toLocaleLowerCase("en-US")))
    .join(" ");
}

export function checkBlocklist(
  text: string,
  customTerms: string[] = [],
  defaults: Set<string> = DEFAULT_BLOCKLIST
): BlocklistMatch[] {
  const terms = new Set([
    ...defaults,
    ...customTerms
      .map((term) => term.toLocaleLowerCase("en-US").trim())
      .filter(Boolean),
  ]);
  const frequencies = wordFrequency(text);
  return frequencies
    .filter((item) => terms.has(item.value))
    .map((item) => ({ count: item.count, term: item.value }));
}

export function checkCharacterLimit(
  label: string,
  text: string,
  options: { max?: number; min?: number }
): LimitCheck {
  const count = countGraphemeClusters(text);
  const max = options.max;
  const min = options.min;
  const tooShort = typeof min === "number" && count < min;
  const tooLong = typeof max === "number" && count > max;
  const limit = max ?? min ?? 0;

  return {
    count,
    label,
    limit,
    max,
    min,
    ok: !tooShort && !tooLong,
    remaining: typeof max === "number" ? max - count : 0,
    status: tooShort ? "too-short" : tooLong ? "too-long" : "ok",
  };
}

export function checkSeoTitleLength(title: string) {
  return checkCharacterLimit("SEO title", title, { max: 60, min: 30 });
}

export function checkSeoDescriptionLength(description: string) {
  return checkCharacterLimit("SEO description", description, {
    max: 160,
    min: 120,
  });
}

export function checkSocialCharacterLimit(
  label: string,
  text: string,
  max: number
) {
  return checkCharacterLimit(label, text, { max });
}

export function buildResultSectionCopyText(
  title: string,
  rows: Record<string, string | number | boolean | null | undefined>
) {
  const lines = [title];
  for (const [label, value] of Object.entries(rows)) {
    if (value === undefined || value === null) continue;
    lines.push(`${label}: ${value}`);
  }
  return lines.join("\n");
}

export function buildTextAnalysisCopyText(
  sections: {
    rows: Record<string, string | number | boolean | null | undefined>;
    title: string;
  }[]
) {
  return sections
    .map((section) => buildResultSectionCopyText(section.title, section.rows))
    .join("\n\n");
}

function calculateTime(
  wordCount: number,
  wordsPerMinute: number
): TextAnalysisTiming {
  const safeWpm = wordsPerMinute > 0 ? wordsPerMinute : DEFAULT_READING_WPM;
  const minutes = wordCount / safeWpm;
  return {
    minutes,
    seconds: Math.ceil(minutes * 60),
    wordsPerMinute: safeWpm,
  };
}

function frequencyFromItems(items: string[]): FrequencyItem[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([value, count]) => ({ count, value }))
    .sort(
      (left, right) =>
        right.count - left.count || left.value.localeCompare(right.value)
    );
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function cleanNumber(value: number) {
  if (!Number.isFinite(value)) return 0;
  return value;
}
