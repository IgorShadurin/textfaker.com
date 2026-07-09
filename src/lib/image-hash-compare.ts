export type ImageHashCompareAlgorithm = "ahash" | "dhash" | "phash";

export type ParsedImageHash = {
  bitLength: number;
  bitString: string;
  format: "binary" | "hex";
  normalized: string;
};

export type ImageHashCompareResult =
  | {
      ok: true;
      algorithm: ImageHashCompareAlgorithm;
      algorithmLabel: string;
      bitLength: number;
      distance: number;
      first: ParsedImageHash;
      guidance: string;
      percentDifferent: number;
      second: ParsedImageHash;
      similarityPercent: number;
      verdict: {
        label: string;
        tone: "exact" | "close" | "possible" | "review" | "different";
      };
    }
  | {
      ok: false;
      error: string;
    };

export const imageHashCompareAlgorithms: {
  description: string;
  label: string;
  value: ImageHashCompareAlgorithm;
}[] = [
  {
    description: "Average hash, usually simple and fast.",
    label: "aHash",
    value: "ahash",
  },
  {
    description: "Difference hash, based on neighboring brightness changes.",
    label: "dHash",
    value: "dhash",
  },
  {
    description: "Perceptual hash, usually DCT/frequency based.",
    label: "pHash",
    value: "phash",
  },
];

export function getImageHashCompareAlgorithmLabel(
  algorithm: ImageHashCompareAlgorithm
) {
  return (
    imageHashCompareAlgorithms.find((item) => item.value === algorithm)
      ?.label ?? "Image hash"
  );
}

export function compareImageHashes(input: {
  algorithm: ImageHashCompareAlgorithm;
  firstHash: string;
  secondHash: string;
}): ImageHashCompareResult {
  const first = parseImageHash(input.firstHash);
  const second = parseImageHash(input.secondHash);

  if (!first.ok) return { ok: false, error: `First hash: ${first.error}` };
  if (!second.ok) return { ok: false, error: `Second hash: ${second.error}` };

  if (first.hash.bitLength !== second.hash.bitLength) {
    return {
      ok: false,
      error:
        "Both hashes must use the same bit length. Compare 64-bit with 64-bit, 256-bit with 256-bit, and so on.",
    };
  }

  const distance = hammingDistanceBits(
    first.hash.bitString,
    second.hash.bitString
  );
  const percentDifferent = (distance / first.hash.bitLength) * 100;
  const similarityPercent = 100 - percentDifferent;

  return {
    ok: true,
    algorithm: input.algorithm,
    algorithmLabel: getImageHashCompareAlgorithmLabel(input.algorithm),
    bitLength: first.hash.bitLength,
    distance,
    first: first.hash,
    guidance: getImageHashCompareGuidance(
      input.algorithm,
      distance,
      first.hash.bitLength
    ),
    percentDifferent,
    second: second.hash,
    similarityPercent,
    verdict: getImageHashCompareVerdict(
      input.algorithm,
      distance,
      first.hash.bitLength
    ),
  };
}

export function createImageHashCompareCopyText(
  result: Extract<ImageHashCompareResult, { ok: true }>
) {
  return [
    `Algorithm: ${result.algorithmLabel}`,
    `First hash (${result.first.format}, ${result.bitLength}-bit): ${result.first.normalized}`,
    `Second hash (${result.second.format}, ${result.bitLength}-bit): ${result.second.normalized}`,
    `Hamming distance: ${result.distance} of ${result.bitLength} bits`,
    `Different bits: ${result.percentDifferent.toFixed(1)}%`,
    `Similarity score: ${result.similarityPercent.toFixed(1)}%`,
    `Verdict: ${result.verdict.label}`,
    `Guidance: ${result.guidance}`,
  ].join("\n");
}

function parseImageHash(value: string):
  | {
      ok: true;
      hash: ParsedImageHash;
    }
  | {
      ok: false;
      error: string;
    } {
  const compact = value.trim().replace(/[\s:_-]+/g, "");

  if (!compact) {
    return { ok: false, error: "Enter a hash value." };
  }

  if (/^0b[01]+$/i.test(compact)) {
    return normalizeBinaryHash(compact.slice(2));
  }

  if (/^[01]{32,}$/.test(compact) && compact.length % 8 === 0) {
    return normalizeBinaryHash(compact);
  }

  const hex = compact.replace(/^0x/i, "").toUpperCase();

  if (!/^[0-9A-F]+$/.test(hex)) {
    return {
      ok: false,
      error:
        "Use hexadecimal characters 0-9 and A-F, or a binary value prefixed with 0b.",
    };
  }

  return {
    ok: true,
    hash: {
      bitLength: hex.length * 4,
      bitString: hexToBits(hex),
      format: "hex",
      normalized: hex,
    },
  };
}

function normalizeBinaryHash(bitString: string):
  | {
      ok: true;
      hash: ParsedImageHash;
    }
  | {
      ok: false;
      error: string;
    } {
  if (!/^[01]+$/.test(bitString)) {
    return { ok: false, error: "Binary hashes can contain only 0 and 1." };
  }

  return {
    ok: true,
    hash: {
      bitLength: bitString.length,
      bitString,
      format: "binary",
      normalized: bitString,
    },
  };
}

function hexToBits(hex: string) {
  return hex
    .split("")
    .map((char) => Number.parseInt(char, 16).toString(2).padStart(4, "0"))
    .join("");
}

function hammingDistanceBits(first: string, second: string) {
  let distance = 0;

  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) {
      distance += 1;
    }
  }

  return distance;
}

function getImageHashCompareVerdict(
  algorithm: ImageHashCompareAlgorithm,
  distance: number,
  bitLength: number
): Extract<ImageHashCompareResult, { ok: true }>["verdict"] {
  const normalized = distance / bitLength;

  if (distance === 0) {
    return { label: "Exact hash match", tone: "exact" };
  }

  if (bitLength === 64) {
    if (distance <= 5) {
      return { label: "Very close hash match", tone: "close" };
    }

    if (distance <= 10) {
      return {
        label:
          algorithm === "ahash"
            ? "Possible visual match"
            : "Likely visual match",
        tone: "possible",
      };
    }

    if (algorithm === "phash" && distance <= 22) {
      return { label: "Review as possible same source", tone: "review" };
    }

    if (distance <= 16) {
      return { label: "Weak match, review visually", tone: "review" };
    }
  }

  if (normalized <= 0.15) {
    return { label: "Close for this hash length", tone: "close" };
  }

  if (normalized <= 0.35) {
    return { label: "Possible relation, manual review needed", tone: "review" };
  }

  return { label: "Likely different images", tone: "different" };
}

function getImageHashCompareGuidance(
  algorithm: ImageHashCompareAlgorithm,
  distance: number,
  bitLength: number
) {
  if (distance === 0) {
    return "The two hash strings are identical for the selected algorithm and bit length.";
  }

  if (bitLength === 64 && distance <= 5) {
    return `${getImageHashCompareAlgorithmLabel(
      algorithm
    )} distance is very low for a 64-bit hash. Treat the images as likely near-duplicates, then confirm visually.`;
  }

  if (algorithm === "phash" && bitLength === 64 && distance <= 22) {
    return "This pHash distance is in a review range often discussed for same-source images, but thresholds depend on the implementation, preprocessing, and dataset.";
  }

  if (algorithm === "ahash") {
    return "aHash is simple and fast, so low distances are useful for screening, but brightness shifts and simple images can create misleading matches.";
  }

  if (algorithm === "dhash") {
    return "dHash compares neighboring brightness changes, so it can work well for quick duplicate checks but may react strongly to crops, rotations, and mirrored images.";
  }

  return "Use this as a screening result, not a proof. Compare hashes generated by the same algorithm, hash size, color handling, and preprocessing pipeline.";
}
