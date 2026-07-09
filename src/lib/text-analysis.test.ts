import assert from "node:assert/strict";
import test from "node:test";
import {
  averageSentenceLength,
  averageWordLength,
  buildTextAnalysisCopyText,
  characterEntropy,
  characterFrequency,
  checkBlocklist,
  checkCharacterLimit,
  checkSeoTitleLength,
  countText,
  duplicateAdjacentWords,
  estimateEnglishSyllables,
  getNormalizedWords,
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
} from "./text-analysis";

test("normalizes line endings and counts representative text metrics", () => {
  const text = "Hello world!\r\n\r\nHello again.\rLast line";
  const counts = countText(text);

  assert.equal(
    normalizeLineEndings(text),
    "Hello world!\n\nHello again.\nLast line"
  );
  assert.equal(counts.words, 6);
  assert.equal(counts.uniqueWords, 5);
  assert.equal(counts.sentences, 3);
  assert.equal(counts.paragraphs, 2);
  assert.equal(counts.lines, 4);
  assert.equal(counts.nonEmptyLines, 3);
});

test("counts code units code points graphemes and encoding bytes", () => {
  const counts = countText("a😀e\u0301");

  assert.equal(counts.characters, 5);
  assert.equal(counts.codePoints, 4);
  assert.equal(counts.graphemeClusters, 3);
  assert.equal(counts.utf8Bytes, 8);
  assert.equal(counts.utf16Bytes, 10);
  assert.equal(counts.utf32Bytes, 16);
});

test("builds word letter character and phrase frequencies", () => {
  assert.deepEqual(wordFrequency("Beta beta alpha").slice(0, 2), [
    { count: 2, value: "beta" },
    { count: 1, value: "alpha" },
  ]);
  assert.deepEqual(letterFrequency("A! a? b").slice(0, 2), [
    { count: 2, value: "a" },
    { count: 1, value: "b" },
  ]);
  assert.deepEqual(characterFrequency("Aa", { caseSensitive: true }), [
    { count: 1, value: "a" },
    { count: 1, value: "A" },
  ]);
  assert.deepEqual(phraseFrequency("red blue red blue red", 2), [
    { count: 2, value: "blue red" },
    { count: 2, value: "red blue" },
  ]);
});

test("calculates n-grams duplicate adjacent words and repeated n-grams", () => {
  assert.deepEqual(getNormalizedWords("Cat cat dog cat dog"), [
    "cat",
    "cat",
    "dog",
    "cat",
    "dog",
  ]);
  assert.deepEqual(duplicateAdjacentWords("This is is very very very clear."), [
    { count: 2, index: 1, word: "is" },
    { count: 3, index: 3, word: "very" },
  ]);
  assert.deepEqual(repeatedNgrams("cat dog cat dog cat", 2), [
    { count: 2, phrase: "cat dog", positions: [0, 2] },
    { count: 2, phrase: "dog cat", positions: [1, 3] },
  ]);
});

test("calculates averages reading time speaking time and syllables", () => {
  const text = "Simple sentence. Another simple test.";

  assert.equal(averageWordLength(text), 6.2);
  assert.equal(averageSentenceLength(text), 2.5);
  assert.deepEqual(readingTime("one two three four", 120), {
    minutes: 4 / 120,
    seconds: 2,
    wordsPerMinute: 120,
  });
  assert.deepEqual(speakingTime("one two three", 60), {
    minutes: 3 / 60,
    seconds: 3,
    wordsPerMinute: 60,
  });
  assert.equal(estimateEnglishSyllables("analysis"), 4);
  assert.equal(totalSyllables("simple analysis"), 6);
});

test("handles readability zero cases and returns finite scores", () => {
  assert.deepEqual(readabilityScores(""), {
    automatedReadabilityIndex: 0,
    colemanLiau: 0,
    fleschKincaidGrade: 0,
    fleschReadingEase: 0,
    gunningFog: 0,
    smog: 0,
  });

  const scores = readabilityScores(
    "The quick brown fox jumps over the lazy dog."
  );
  for (const value of Object.values(scores)) {
    assert.equal(Number.isFinite(value), true);
  }
  assert.ok(scores.fleschReadingEase > 0);
});

test("detects stopwords and blocklisted terms", () => {
  assert.equal(removeStopwords("The cat and the hat"), "cat hat");
  assert.deepEqual(
    checkBlocklist("Dang, this custom badword is badword.", ["badword"]),
    [{ count: 2, term: "badword" }]
  );
});

test("calculates character and word entropy", () => {
  assert.equal(characterEntropy("aaaa"), 0);
  assert.equal(characterEntropy("ab"), 1);
  assert.equal(wordEntropy("red blue red blue"), 1);
});

test("checks reusable character limits with grapheme counts", () => {
  assert.deepEqual(checkCharacterLimit("Social post", "😀😀😀", { max: 2 }), {
    count: 3,
    label: "Social post",
    limit: 2,
    max: 2,
    min: undefined,
    ok: false,
    remaining: -1,
    status: "too-long",
  });
  assert.equal(checkSeoTitleLength("Short").status, "too-short");
});

test("builds copy text for result sections", () => {
  assert.equal(
    buildTextAnalysisCopyText([
      { title: "Counts", rows: { Words: 4, Characters: 20 } },
      { title: "Readability", rows: { Grade: 5.2, Empty: null } },
    ]),
    "Counts\nWords: 4\nCharacters: 20\n\nReadability\nGrade: 5.2"
  );
});
