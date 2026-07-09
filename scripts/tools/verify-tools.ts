import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  tools,
  type ToolComparison,
  type ToolDefinition,
  type ToolImage,
  type ToolOpenSourceAlternative,
} from "../../src/lib/tools";
import {
  validateVerificationManifest,
  verificationAllowedJurisdictions,
} from "../../src/lib/verification-checker";

type CliOptions = {
  baseUrl: string;
};

type Issue = {
  message: string;
  path: string;
};

type PageCheck = {
  expectedText: string;
  path: string;
};

const issues: Issue[] = [];

function usage(): never {
  console.error(
    [
      "Usage: npm run tools:verify [-- --base-url http://localhost:3002]",
      "",
      "Checks tool registry data, SEO structure, references, comparison data,",
      "open-source alternative data, generated image files, and optional live pages.",
    ].join("\n")
  );
  process.exit(0);
}

function parseArgs(argv: string[]): CliOptions {
  let baseUrl = "";

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--help" || arg === "-h") usage();

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      fail("cli", `Missing value for ${arg}.`);
      break;
    }
    index += 1;

    if (arg === "--base-url") {
      baseUrl = next.replace(/\/+$/, "");
    } else {
      fail("cli", `Unknown option: ${arg}.`);
    }
  }

  return { baseUrl };
}

function fail(issuePath: string, message: string) {
  issues.push({ message, path: issuePath });
}

function assertString(value: unknown, issuePath: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail(issuePath, "Expected a non-empty string.");
  }
}

function assertArrayLength(
  value: unknown,
  issuePath: string,
  min: number,
  max?: number
) {
  if (!Array.isArray(value)) {
    fail(issuePath, "Expected an array.");
    return;
  }

  if (value.length < min) {
    fail(issuePath, `Expected at least ${min} items; found ${value.length}.`);
  }

  if (max !== undefined && value.length > max) {
    fail(issuePath, `Expected at most ${max} items; found ${value.length}.`);
  }
}

function assertStartsWith(value: string, prefix: string, issuePath: string) {
  if (!value.startsWith(prefix)) {
    fail(issuePath, `Expected value to start with "${prefix}".`);
  }
}

function assertSlug(value: string, issuePath: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    fail(issuePath, "Expected a lowercase kebab-case slug.");
  }
}

function assertUrl(value: string, issuePath: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      fail(issuePath, "Expected an HTTP(S) URL.");
    }
  } catch {
    fail(issuePath, "Expected a valid URL.");
  }
}

function assertUnique(values: string[], issuePath: string) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      fail(issuePath, `Duplicate value: ${value}.`);
    }
    seen.add(value);
  }
}

function publicFilePath(src: string) {
  if (!src.startsWith("/")) {
    return "";
  }

  return path.resolve("public", src.replace(/^\/+/, ""));
}

async function verifyImage(
  image: ToolImage | undefined,
  issuePath: string,
  options: {
    altMustInclude?: string;
    aspect?: "square" | "video";
    required?: boolean;
  } = {}
) {
  if (!image) {
    if (options.required) {
      fail(issuePath, "Missing required image metadata.");
    }
    return;
  }

  assertString(image.src, `${issuePath}.src`);
  assertString(image.alt, `${issuePath}.alt`);
  assertString(image.sourcePrompt, `${issuePath}.sourcePrompt`);

  if (!image.src.endsWith(".webp")) {
    fail(`${issuePath}.src`, "Expected a WebP asset.");
  }

  if (options.altMustInclude) {
    const alt = image.alt.toLowerCase();
    const expected = options.altMustInclude.toLowerCase();
    if (!alt.includes(expected)) {
      fail(`${issuePath}.alt`, `Expected alt text to include "${expected}".`);
    }
  }

  const filePath = publicFilePath(image.src);
  if (!filePath) {
    fail(`${issuePath}.src`, "Expected a public-root relative path.");
    return;
  }

  try {
    await fs.access(filePath);
  } catch {
    fail(
      `${issuePath}.src`,
      `Missing file: ${path.relative(process.cwd(), filePath)}.`
    );
    return;
  }

  const metadata = await sharp(filePath).metadata();
  if (metadata.format !== "webp") {
    fail(`${issuePath}.src`, `Expected WebP format; found ${metadata.format}.`);
  }

  if (metadata.width !== image.width || metadata.height !== image.height) {
    fail(
      issuePath,
      `Image dimensions mismatch: registry ${image.width}x${image.height}, file ${metadata.width}x${metadata.height}.`
    );
  }

  if (options.aspect === "square" && image.width !== image.height) {
    fail(issuePath, "Expected a square preview image.");
  }

  if (options.aspect === "video" && image.width * 9 !== image.height * 16) {
    fail(issuePath, "Expected a 16:9 detail image.");
  }
}

function verifyNoInlineUrls(value: unknown, issuePath: string) {
  if (typeof value === "string") {
    if (/https?:\/\//i.test(value)) {
      fail(
        issuePath,
        "Inline URLs are not allowed outside dedicated URL fields."
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      verifyNoInlineUrls(item, `${issuePath}[${index}]`)
    );
    return;
  }

  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (
        key === "competitorUrl" ||
        key === "proprietaryUrl" ||
        key === "url" ||
        key === "src"
      ) {
        continue;
      }
      verifyNoInlineUrls(nested, `${issuePath}.${key}`);
    }
  }
}

async function verifyTool(tool: ToolDefinition, index: number) {
  const base = `tools[${index}](${tool.slug})`;

  assertString(tool.slug, `${base}.slug`);
  assertSlug(tool.slug, `${base}.slug`);
  assertString(tool.name, `${base}.name`);
  assertString(tool.title, `${base}.title`);
  assertStartsWith(tool.title, tool.name, `${base}.title`);
  if (/textfaker\.com|textfaker/i.test(tool.title)) {
    fail(`${base}.title`, "Tool title should not include site branding.");
  }
  assertString(tool.description, `${base}.description`);
  assertStartsWith(tool.description, tool.name, `${base}.description`);
  assertArrayLength(tool.keywords, `${base}.keywords`, 4);
  assertString(tool.cardDescription, `${base}.cardDescription`);
  assertArrayLength(tool.intro, `${base}.intro`, 2, 2);
  if (Array.isArray(tool.intro)) {
    assertStartsWith(tool.intro[0] ?? "", tool.name, `${base}.intro[0]`);
  }

  assertString(tool.helperTitle, `${base}.helperTitle`);
  assertArrayLength(tool.helperSections, `${base}.helperSections`, 3);
  tool.helperSections.forEach((section, sectionIndex) => {
    const sectionPath = `${base}.helperSections[${sectionIndex}]`;
    assertString(section.title, `${sectionPath}.title`);
    assertArrayLength(section.paragraphs, `${sectionPath}.paragraphs`, 1);
  });

  assertArrayLength(tool.references, `${base}.references`, 3);
  assertUnique(
    tool.references.map((reference) => reference.url),
    `${base}.references.url`
  );
  tool.references.forEach((reference, referenceIndex) => {
    const referencePath = `${base}.references[${referenceIndex}]`;
    assertString(reference.label, `${referencePath}.label`);
    assertString(reference.description, `${referencePath}.description`);
    assertUrl(reference.url, `${referencePath}.url`);
  });

  verifyToolVerification(tool, base);

  await verifyImage(tool.previewImage, `${base}.previewImage`, {
    altMustInclude: tool.name,
    aspect: "square",
    required: true,
  });
  await verifyImage(tool.sampleResultImage, `${base}.sampleResultImage`, {
    altMustInclude: tool.name,
    aspect: "video",
  });

  await verifyComparisons(tool, base);
  await verifyOpenSourceAlternatives(tool, base);
  verifyNoInlineUrls(
    {
      cardDescription: tool.cardDescription,
      description: tool.description,
      helperSections: tool.helperSections,
      intro: tool.intro,
      keywords: tool.keywords,
      title: tool.title,
    },
    base
  );
}

function verifyToolVerification(tool: ToolDefinition, base: string) {
  const verification = tool.verification;
  if (!verification) return;

  assertArrayLength(
    verification.demandProofs,
    `${base}.verification.demandProofs`,
    2
  );
  assertUnique(verification.demandProofs, `${base}.verification.demandProofs`);
  verification.demandProofs.forEach((url, index) => {
    assertUrl(url, `${base}.verification.demandProofs[${index}]`);
  });

  if (verification.sourcePolicy === "official-required") {
    assertArrayLength(
      verification.requirementSources,
      `${base}.verification.requirementSources`,
      1
    );
  }
  verification.requirementSources.forEach((reference, index) => {
    const issuePath = `${base}.verification.requirementSources[${index}]`;
    assertString(reference.label, `${issuePath}.label`);
    assertString(reference.description, `${issuePath}.description`);
    assertUrl(reference.url, `${issuePath}.url`);
  });

  const pageReferenceUrls = new Set(
    tool.references.map((reference) => reference.url)
  );
  for (const reference of verification.requirementSources) {
    if (!pageReferenceUrls.has(reference.url)) {
      fail(
        `${base}.verification.requirementSources`,
        `Requirement source is missing from visible page references: ${reference.url}.`
      );
    }
  }

  const allowed = new Set<string>(verificationAllowedJurisdictions);
  verification.allowedJurisdictions.forEach((jurisdiction, index) => {
    if (!allowed.has(jurisdiction)) {
      fail(
        `${base}.verification.allowedJurisdictions[${index}]`,
        `Jurisdiction is outside the approved allowlist: ${jurisdiction}.`
      );
    }
  });

  if (verification.requiresCaution) {
    assertString(verification.cautionText, `${base}.verification.cautionText`);
    if (!verification.cautionText?.toLowerCase().includes("official")) {
      fail(
        `${base}.verification.cautionText`,
        "Caution text must tell users to verify current requirements on an official source."
      );
    }
  }

  if (
    !Number.isInteger(verification.variantsCount) ||
    verification.variantsCount < 0
  ) {
    fail(
      `${base}.verification.variantsCount`,
      "Expected a non-negative integer variants count."
    );
  }
}

async function verifyComparisons(tool: ToolDefinition, base: string) {
  if (tool.comparisons.length > 0) {
    assertArrayLength(tool.comparisons, `${base}.comparisons`, 10);
  }
  assertUnique(
    tool.comparisons.map((comparison) => comparison.slug),
    `${base}.comparisons.slug`
  );
  assertUnique(
    tool.comparisons.map((comparison) => comparison.competitorUrl),
    `${base}.comparisons.competitorUrl`
  );

  for (let index = 0; index < tool.comparisons.length; index += 1) {
    await verifyComparison(
      tool,
      tool.comparisons[index]!,
      `${base}.comparisons[${index}]`
    );
  }
}

async function verifyComparison(
  tool: ToolDefinition,
  comparison: ToolComparison,
  issuePath: string
) {
  if (!comparison.slug.startsWith(`${tool.slug}-vs-`)) {
    fail(`${issuePath}.slug`, `Expected slug to start with ${tool.slug}-vs-.`);
  }
  assertSlug(comparison.slug, `${issuePath}.slug`);
  assertUrl(comparison.competitorUrl, `${issuePath}.competitorUrl`);
  assertString(comparison.category, `${issuePath}.category`);
  assertString(comparison.competitorType, `${issuePath}.competitorType`);
  assertString(comparison.shortDescription, `${issuePath}.shortDescription`);
  assertString(comparison.ourSummary, `${issuePath}.ourSummary`);
  assertString(comparison.competitorSummary, `${issuePath}.competitorSummary`);
  assertString(comparison.conclusion, `${issuePath}.conclusion`);
  assertArrayLength(comparison.ourBestFor, `${issuePath}.ourBestFor`, 3);
  assertArrayLength(
    comparison.competitorBestFor,
    `${issuePath}.competitorBestFor`,
    3
  );
  verifyRows(comparison.comparisonRows, `${issuePath}.comparisonRows`);
  verifySections(comparison.analysisSections, `${issuePath}.analysisSections`);
  assertArrayLength(comparison.researchNotes, `${issuePath}.researchNotes`, 3);
  await verifyImage(comparison.detailImage, `${issuePath}.detailImage`, {
    altMustInclude: tool.name,
    aspect: "video",
    required: true,
  });
  verifyNoInlineUrls(comparison, issuePath);
}

async function verifyOpenSourceAlternatives(
  tool: ToolDefinition,
  base: string
) {
  if (tool.openSourceAlternatives.length > 0) {
    assertArrayLength(
      tool.openSourceAlternatives,
      `${base}.openSourceAlternatives`,
      10
    );
  }
  assertUnique(
    tool.openSourceAlternatives.map((alternative) => alternative.slug),
    `${base}.openSourceAlternatives.slug`
  );
  assertUnique(
    tool.openSourceAlternatives.map(
      (alternative) => alternative.proprietaryUrl
    ),
    `${base}.openSourceAlternatives.proprietaryUrl`
  );

  for (let index = 0; index < tool.openSourceAlternatives.length; index += 1) {
    await verifyOpenSourceAlternative(
      tool,
      tool.openSourceAlternatives[index]!,
      `${base}.openSourceAlternatives[${index}]`
    );
  }
}

async function verifyOpenSourceAlternative(
  tool: ToolDefinition,
  alternative: ToolOpenSourceAlternative,
  issuePath: string
) {
  if (
    !alternative.slug.startsWith(`${tool.slug}-open-source-alternatives-to-`)
  ) {
    fail(
      `${issuePath}.slug`,
      `Expected slug to start with ${tool.slug}-open-source-alternatives-to-.`
    );
  }
  assertSlug(alternative.slug, `${issuePath}.slug`);
  assertUrl(alternative.proprietaryUrl, `${issuePath}.proprietaryUrl`);
  assertString(alternative.category, `${issuePath}.category`);
  assertString(alternative.proprietaryType, `${issuePath}.proprietaryType`);
  assertString(alternative.shortDescription, `${issuePath}.shortDescription`);
  assertString(alternative.ourSummary, `${issuePath}.ourSummary`);
  assertString(
    alternative.proprietarySummary,
    `${issuePath}.proprietarySummary`
  );
  assertString(alternative.bestForOurTool, `${issuePath}.bestForOurTool`);
  assertString(
    alternative.bestForProprietaryTool,
    `${issuePath}.bestForProprietaryTool`
  );

  const expectedKeyword = `Open Source Alternatives to ${alternative.proprietaryName}`;
  if (alternative.primaryKeyword !== expectedKeyword) {
    fail(
      `${issuePath}.primaryKeyword`,
      `Expected exactly "${expectedKeyword}".`
    );
  }

  assertArrayLength(
    alternative.alternativeSignals,
    `${issuePath}.alternativeSignals`,
    4,
    6
  );
  verifyRows(alternative.comparisonRows, `${issuePath}.comparisonRows`);
  verifySections(alternative.analysisSections, `${issuePath}.analysisSections`);
  assertArrayLength(alternative.researchNotes, `${issuePath}.researchNotes`, 3);
  await verifyImage(alternative.detailImage, `${issuePath}.detailImage`, {
    altMustInclude: alternative.primaryKeyword,
    aspect: "video",
    required: true,
  });
  verifyNoInlineUrls(alternative, issuePath);
}

function verifyRows(rows: unknown, issuePath: string) {
  assertArrayLength(rows, issuePath, 6);
  if (!Array.isArray(rows)) return;

  assertUnique(
    rows.map((row) => String(row?.aspect ?? "")),
    `${issuePath}.aspect`
  );
  rows.forEach((row, index) => {
    const rowPath = `${issuePath}[${index}]`;
    assertString(row?.aspect, `${rowPath}.aspect`);
    assertString(row?.ourValue, `${rowPath}.ourValue`);
    assertString(row?.competitorValue, `${rowPath}.competitorValue`);
    assertString(row?.takeaway, `${rowPath}.takeaway`);
  });
}

function verifySections(sections: unknown, issuePath: string) {
  assertArrayLength(sections, issuePath, 4, 6);
  if (!Array.isArray(sections)) return;

  assertUnique(
    sections.map((section) => String(section?.title ?? "")),
    `${issuePath}.title`
  );
  sections.forEach((section, index) => {
    const sectionPath = `${issuePath}[${index}]`;
    assertString(section?.title, `${sectionPath}.title`);
    assertArrayLength(section?.paragraphs, `${sectionPath}.paragraphs`, 1);
  });
}

function buildPageChecks(): PageCheck[] {
  return [
    { expectedText: "Tools", path: "/tools" },
    ...tools.flatMap((tool) => {
      const paths: PageCheck[] = [
        { expectedText: tool.name, path: `/tools/${tool.slug}` },
      ];

      if (tool.comparisons.length > 0) {
        paths.push({
          expectedText: `${tool.name} Comparisons`,
          path: `/tools/${tool.slug}/comparison`,
        });
        paths.push(
          ...tool.comparisons.map((comparison) => ({
            expectedText: `${tool.name} vs ${comparison.competitorName}`,
            path: `/tools/${tool.slug}/comparison/${comparison.slug}`,
          }))
        );
      }

      if (tool.openSourceAlternatives.length > 0) {
        paths.push({
          expectedText: `${tool.name} Open Source Alternatives`,
          path: `/tools/${tool.slug}/open-source-alternatives`,
        });
        paths.push(
          ...tool.openSourceAlternatives.map((alternative) => ({
            expectedText: alternative.primaryKeyword,
            path: `/tools/${tool.slug}/open-source-alternatives/${alternative.slug}`,
          }))
        );
      }

      return paths;
    }),
  ];
}

async function verifyLivePages(baseUrl: string) {
  if (!baseUrl) return;

  for (const page of buildPageChecks()) {
    const url = `${baseUrl}${page.path}`;
    let response: Response;
    try {
      response = await fetch(url);
    } catch (error) {
      fail(
        page.path,
        `Fetch failed: ${
          error instanceof Error ? error.message : String(error)
        }.`
      );
      continue;
    }

    if (response.status !== 200) {
      fail(page.path, `Expected HTTP 200; found ${response.status}.`);
      continue;
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      fail(page.path, `Expected text/html; found ${contentType || "unknown"}.`);
      continue;
    }

    const html = await response.text();
    if (!html.includes(page.expectedText)) {
      fail(page.path, `Expected page HTML to include "${page.expectedText}".`);
    }
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  for (const issue of validateVerificationManifest()) {
    fail(`verificationManifest.${issue.path}`, issue.message);
  }

  assertArrayLength(tools, "tools", 1);
  assertUnique(
    tools.map((tool) => tool.slug),
    "tools.slug"
  );
  assertUnique(
    tools.map((tool) => tool.name.toLowerCase()),
    "tools.name"
  );

  for (const [index, tool] of tools.entries()) {
    await verifyTool(tool, index);
  }

  await verifyLivePages(options.baseUrl);

  if (issues.length > 0) {
    console.error(`Tool verification failed with ${issues.length} issue(s):`);
    for (const issue of issues) {
      console.error(`- ${issue.path}: ${issue.message}`);
    }
    process.exit(1);
  }

  const liveSuffix = options.baseUrl
    ? ` and ${buildPageChecks().length} live pages`
    : "";
  console.log(
    `Tool verification passed for ${tools.length} tool(s)${liveSuffix}.`
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
