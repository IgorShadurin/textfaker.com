import fs from "node:fs/promises";
import path from "node:path";
import { tools } from "../../src/lib/tools";
import { verificationAllowedJurisdictions } from "../../src/lib/verification-checker";

export type ResearchSource = {
  label: string;
  notes: string;
  url: string;
};

export type ToolPageArtifact = {
  allowedCountries: string[];
  cardDescription: string;
  cautionText: string;
  demandProofs: string[];
  description: string;
  helperSections: Array<{
    bullets?: string[];
    paragraphs: string[];
    title: string;
  }>;
  helperTitle: string;
  implementationNotes: string[];
  intro: [string, string];
  keywords: string[];
  requirementSources: Array<{
    description: string;
    label: string;
    url: string;
  }>;
  requiresCaution: boolean;
  references: Array<{
    description: string;
    label: string;
    url: string;
  }>;
  researchNotes: string[];
  slug: string;
  sourcePolicy: "general" | "official-preferred" | "official-required";
  sources: ResearchSource[];
  title: string;
  toolName: string;
};

export type ComparisonRow = {
  aspect: string;
  competitorValue: string;
  ourValue: string;
  takeaway: string;
};

export type ContentSection = {
  bullets?: string[];
  paragraphs: string[];
  title: string;
};

export type ToolComparisonArtifactEntry = {
  analysisSections: ContentSection[];
  category: string;
  competitorBestFor: string[];
  competitorName: string;
  competitorSummary: string;
  competitorType: string;
  competitorUrl: string;
  comparisonRows: ComparisonRow[];
  conclusion: string;
  ourBestFor: string[];
  ourSummary: string;
  researchNotes: string[];
  shortDescription: string;
  slug: string;
};

export type ComparisonsArtifact = {
  comparisons: ToolComparisonArtifactEntry[];
  researchSummary: string;
  slug: string;
  sources: ResearchSource[];
  toolName: string;
};

export type AlternativeSignal = {
  label: string;
  ourValue: string;
  proprietaryValue: string;
};

export type ToolOpenSourceAlternativeArtifactEntry = {
  alternativeSignals: AlternativeSignal[];
  analysisSections: ContentSection[];
  bestForOurTool: string;
  bestForProprietaryTool: string;
  category: string;
  comparisonRows: ComparisonRow[];
  primaryKeyword: string;
  proprietaryName: string;
  proprietarySummary: string;
  proprietaryType: string;
  proprietaryUrl: string;
  researchNotes: string[];
  shortDescription: string;
  slug: string;
  ourSummary: string;
};

export type OpenSourceAlternativesArtifact = {
  openSourceAlternatives: ToolOpenSourceAlternativeArtifactEntry[];
  researchSummary: string;
  slug: string;
  sources: ResearchSource[];
  toolName: string;
};

export type PreviewImageArtifact = {
  generationPrompt: string;
  humanUseScenario: string;
  optimizationRequirements: string[];
  previewImage: {
    alt: string;
    height: number;
    sourcePrompt: string;
    src: string;
    width: number;
  };
  seoNotes: string[];
  slug: string;
  sources: ResearchSource[];
  toolName: string;
};

export type ResearchArtifacts = {
  comparisons: ComparisonsArtifact;
  openSourceAlternatives: OpenSourceAlternativesArtifact;
  previewImage: PreviewImageArtifact;
  toolPage: ToolPageArtifact;
};

export type ExistingToolMatch = {
  name: string;
  overlap: number;
  reason: string;
  slug: string;
};

export type ExistingToolStatus = {
  duplicates: ExistingToolMatch[];
  similarTools: ExistingToolMatch[];
};

export type MergedToolResearch = {
  artifactFiles: Record<string, string>;
  duplicateCheck: ExistingToolStatus;
  generatedAt: string;
  implementationNotes: string[];
  schemaVersion: 1;
  slug: string;
  toolDefinitionDraft: {
    allowedCountries: string[];
    cardDescription: string;
    cautionText: string;
    comparisons: ToolComparisonArtifactEntry[];
    demandProofs: string[];
    description: string;
    helperSections: ToolPageArtifact["helperSections"];
    helperTitle: string;
    intro: [string, string];
    keywords: string[];
    openSourceAlternatives: ToolOpenSourceAlternativeArtifactEntry[];
    previewImage: PreviewImageArtifact["previewImage"];
    references: ToolPageArtifact["references"];
    requirementSources: ToolPageArtifact["requirementSources"];
    requiresCaution: boolean;
    sourcePolicy: ToolPageArtifact["sourcePolicy"];
    slug: string;
    title: string;
    name: string;
  };
  toolName: string;
};

export type ValidationIssue = {
  message: string;
  path: string;
};

export type ValidationReport = {
  artifactDir: string;
  checkedAt: string;
  issueCount: number;
  issues: ValidationIssue[];
  ok: boolean;
};

export const WORKFLOW_DIR = ".tools-workflow";
export const CODEX_MODEL = "gpt-5.5";

export const ARTIFACT_FILES = {
  comparisons: "02-comparisons.json",
  openSourceAlternatives: "03-open-source-alternatives.json",
  previewImage: "04-preview-image.json",
  toolPage: "01-tool-page.json",
} as const;

export const SCHEMA_FILES = {
  comparisons: "scripts/tools/schemas/comparisons.schema.json",
  openSourceAlternatives:
    "scripts/tools/schemas/open-source-alternatives.schema.json",
  previewImage: "scripts/tools/schemas/preview-image.schema.json",
  toolPage: "scripts/tools/schemas/tool-page.schema.json",
} as const;

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "from",
  "in",
  "of",
  "on",
  "the",
  "to",
  "tool",
  "tools",
  "with",
]);

export function slugifyToolName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function getArtifactDir(slug: string, outputRoot = WORKFLOW_DIR) {
  return path.resolve(outputRoot, slug);
}

export function getArtifactPath(
  artifactDir: string,
  key: keyof typeof ARTIFACT_FILES
) {
  return path.join(artifactDir, "artifacts", ARTIFACT_FILES[key]);
}

export function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export function getExistingToolStatus(name: string, slug: string) {
  const targetTokens = new Set([...tokenize(name), ...tokenize(slug)]);
  const duplicates: ExistingToolMatch[] = [];
  const similarTools: ExistingToolMatch[] = [];

  for (const tool of tools) {
    const sameName = tool.name.toLowerCase() === name.toLowerCase();
    const sameSlug = tool.slug === slug;
    if (sameName || sameSlug) {
      duplicates.push({
        name: tool.name,
        overlap: 1,
        reason: sameSlug ? "same slug" : "same name",
        slug: tool.slug,
      });
      continue;
    }

    const candidateTokens = new Set([
      ...tokenize(tool.name),
      ...tokenize(tool.slug),
    ]);
    const shared = Array.from(targetTokens).filter((token) =>
      candidateTokens.has(token)
    );
    const denominator = Math.max(targetTokens.size, candidateTokens.size, 1);
    const overlap = shared.length / denominator;
    const included =
      tool.name.toLowerCase().includes(name.toLowerCase()) ||
      name.toLowerCase().includes(tool.name.toLowerCase());

    if (overlap >= 0.45 || included) {
      similarTools.push({
        name: tool.name,
        overlap,
        reason: included
          ? "name contains existing tool"
          : `shared terms: ${shared.join(", ")}`,
        slug: tool.slug,
      });
    }
  }

  return { duplicates, similarTools };
}

export async function ensureWorkflowDirs(artifactDir: string) {
  await fs.mkdir(path.join(artifactDir, "artifacts"), { recursive: true });
  await fs.mkdir(path.join(artifactDir, "prompts"), { recursive: true });
}

export async function writeJsonFile(filePath: string, value: unknown) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return parseJsonObject(raw, filePath) as T;
}

export function parseJsonObject(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1]);
    }

    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first >= 0 && last > first) {
      return JSON.parse(raw.slice(first, last + 1));
    }

    throw new Error(`${label} does not contain valid JSON.`);
  }
}

export async function loadArtifacts(
  artifactDir: string
): Promise<ResearchArtifacts> {
  return {
    comparisons: await readJsonFile<ComparisonsArtifact>(
      getArtifactPath(artifactDir, "comparisons")
    ),
    openSourceAlternatives: await readJsonFile<OpenSourceAlternativesArtifact>(
      getArtifactPath(artifactDir, "openSourceAlternatives")
    ),
    previewImage: await readJsonFile<PreviewImageArtifact>(
      getArtifactPath(artifactDir, "previewImage")
    ),
    toolPage: await readJsonFile<ToolPageArtifact>(
      getArtifactPath(artifactDir, "toolPage")
    ),
  };
}

export function mergeArtifacts(params: {
  artifactDir: string;
  artifacts: ResearchArtifacts;
  duplicateCheck: ExistingToolStatus;
  slug: string;
  toolName: string;
}): MergedToolResearch {
  const { artifacts, duplicateCheck, slug, toolName } = params;
  return {
    artifactFiles: {
      comparisons: path.relative(
        process.cwd(),
        getArtifactPath(params.artifactDir, "comparisons")
      ),
      openSourceAlternatives: path.relative(
        process.cwd(),
        getArtifactPath(params.artifactDir, "openSourceAlternatives")
      ),
      previewImage: path.relative(
        process.cwd(),
        getArtifactPath(params.artifactDir, "previewImage")
      ),
      toolPage: path.relative(
        process.cwd(),
        getArtifactPath(params.artifactDir, "toolPage")
      ),
    },
    duplicateCheck,
    generatedAt: new Date().toISOString(),
    implementationNotes: [
      ...artifacts.toolPage.implementationNotes,
      "Merge this package into src/lib/tools.ts manually or with a main-agent implementation pass.",
      "After the registry entry is merged, run npm run tools:generate-images -- --slug [tool-slug] to generate optional comparison, open-source alternative, and sample result images.",
      "Create or reuse the actual tool UI component separately; this package is content and research only.",
    ],
    schemaVersion: 1,
    slug,
    toolDefinitionDraft: {
      allowedCountries: artifacts.toolPage.allowedCountries,
      cardDescription: artifacts.toolPage.cardDescription,
      cautionText: artifacts.toolPage.cautionText,
      comparisons: artifacts.comparisons.comparisons,
      demandProofs: artifacts.toolPage.demandProofs,
      description: artifacts.toolPage.description,
      helperSections: artifacts.toolPage.helperSections,
      helperTitle: artifacts.toolPage.helperTitle,
      intro: artifacts.toolPage.intro,
      keywords: artifacts.toolPage.keywords,
      name: toolName,
      openSourceAlternatives:
        artifacts.openSourceAlternatives.openSourceAlternatives,
      previewImage: artifacts.previewImage.previewImage,
      references: artifacts.toolPage.references,
      requirementSources: artifacts.toolPage.requirementSources,
      requiresCaution: artifacts.toolPage.requiresCaution,
      slug,
      sourcePolicy: artifacts.toolPage.sourcePolicy,
      title: artifacts.toolPage.title,
    },
    toolName,
  };
}

export function validateArtifacts(params: {
  artifacts: ResearchArtifacts;
  slug: string;
  toolName: string;
}) {
  const issues: ValidationIssue[] = [];
  const { artifacts, slug, toolName } = params;

  validateToolPage(issues, artifacts.toolPage, slug, toolName);
  validateComparisons(issues, artifacts.comparisons, slug, toolName);
  validateOpenSourceAlternatives(
    issues,
    artifacts.openSourceAlternatives,
    slug,
    toolName
  );
  validatePreviewImage(issues, artifacts.previewImage, slug, toolName);

  for (const [key, artifact] of Object.entries(artifacts)) {
    validateEnglishOnly(issues, artifact, key);
    validateNoInlineUrls(issues, artifact, key);
  }

  return issues;
}

export function createValidationReport(
  artifactDir: string,
  issues: ValidationIssue[]
): ValidationReport {
  return {
    artifactDir,
    checkedAt: new Date().toISOString(),
    issueCount: issues.length,
    issues,
    ok: issues.length === 0,
  };
}

export async function writeValidationReports(
  artifactDir: string,
  report: ValidationReport
) {
  await writeJsonFile(path.join(artifactDir, "validation-report.json"), report);

  const lines = [
    "# Tool Research Validation Report",
    "",
    `Checked: ${report.checkedAt}`,
    `Artifact dir: ${report.artifactDir}`,
    `Issue count: ${report.issueCount}`,
    "",
  ];

  if (report.ok) {
    lines.push("No issues found.", "");
  } else {
    for (const issue of report.issues) {
      lines.push(`- \`${issue.path}\`: ${issue.message}`);
    }
    lines.push("");
  }

  await fs.writeFile(
    path.join(artifactDir, "validation-report.md"),
    `${lines.join("\n").trimEnd()}\n`,
    "utf8"
  );
}

function validateToolPage(
  issues: ValidationIssue[],
  artifact: ToolPageArtifact,
  slug: string,
  toolName: string
) {
  assertString(issues, artifact.toolName, "toolPage.toolName");
  assertEquals(issues, artifact.toolName, toolName, "toolPage.toolName");
  assertEquals(issues, artifact.slug, slug, "toolPage.slug");
  assertStartsWith(issues, artifact.title, toolName, "toolPage.title");
  assertStartsWith(
    issues,
    artifact.description,
    toolName,
    "toolPage.description"
  );
  assertArrayLength(issues, artifact.keywords, "toolPage.keywords", 4);
  assertArrayLength(issues, artifact.intro, "toolPage.intro", 2, 2);
  if (Array.isArray(artifact.intro)) {
    assertStartsWith(issues, artifact.intro[0], toolName, "toolPage.intro[0]");
  }
  assertArrayLength(
    issues,
    artifact.helperSections,
    "toolPage.helperSections",
    3
  );
  artifact.helperSections?.forEach((section, index) => {
    assertString(
      issues,
      section.title,
      `toolPage.helperSections[${index}].title`
    );
    assertArrayLength(
      issues,
      section.paragraphs,
      `toolPage.helperSections[${index}].paragraphs`,
      1
    );
  });
  assertArrayLength(issues, artifact.references, "toolPage.references", 3);
  artifact.references?.forEach((reference, index) => {
    assertUrl(issues, reference.url, `toolPage.references[${index}].url`);
    assertString(
      issues,
      reference.label,
      `toolPage.references[${index}].label`
    );
    assertString(
      issues,
      reference.description,
      `toolPage.references[${index}].description`
    );
  });
  assertArrayLength(
    issues,
    artifact.researchNotes,
    "toolPage.researchNotes",
    3
  );
  assertArrayLength(issues, artifact.demandProofs, "toolPage.demandProofs", 2);
  assertUnique(issues, artifact.demandProofs ?? [], "toolPage.demandProofs");
  artifact.demandProofs?.forEach((url, index) => {
    assertUrl(issues, url, `toolPage.demandProofs[${index}]`);
  });
  if (
    artifact.sourcePolicy !== "general" &&
    artifact.sourcePolicy !== "official-preferred" &&
    artifact.sourcePolicy !== "official-required"
  ) {
    issues.push({
      path: "toolPage.sourcePolicy",
      message:
        'must be one of "general", "official-preferred", or "official-required".',
    });
  }
  assertArrayLength(
    issues,
    artifact.requirementSources,
    "toolPage.requirementSources",
    artifact.sourcePolicy === "official-required" ? 1 : 0
  );
  artifact.requirementSources?.forEach((source, index) => {
    assertUrl(issues, source.url, `toolPage.requirementSources[${index}].url`);
    assertString(
      issues,
      source.label,
      `toolPage.requirementSources[${index}].label`
    );
    assertString(
      issues,
      source.description,
      `toolPage.requirementSources[${index}].description`
    );
  });
  assertBoolean(issues, artifact.requiresCaution, "toolPage.requiresCaution");
  if (artifact.requiresCaution) {
    assertString(issues, artifact.cautionText, "toolPage.cautionText");
    if (!artifact.cautionText?.toLowerCase().includes("official")) {
      issues.push({
        path: "toolPage.cautionText",
        message:
          "regulated preflight tools must tell users to verify current requirements on an official source.",
      });
    }
  }
  assertArrayLength(
    issues,
    artifact.allowedCountries,
    "toolPage.allowedCountries",
    0
  );
  const allowedCountries = new Set<string>(verificationAllowedJurisdictions);
  artifact.allowedCountries?.forEach((country, index) => {
    if (!allowedCountries.has(country)) {
      issues.push({
        path: `toolPage.allowedCountries[${index}]`,
        message: `country or region is outside the approved allowlist: ${country}.`,
      });
    }
  });
}

function validateComparisons(
  issues: ValidationIssue[],
  artifact: ComparisonsArtifact,
  slug: string,
  toolName: string
) {
  assertEquals(issues, artifact.toolName, toolName, "comparisons.toolName");
  assertEquals(issues, artifact.slug, slug, "comparisons.slug");
  assertArrayLength(
    issues,
    artifact.comparisons,
    "comparisons.comparisons",
    10
  );
  assertUnique(
    issues,
    artifact.comparisons?.map((comparison) => comparison.slug) ?? [],
    "comparisons.comparisons.slug"
  );
  assertUnique(
    issues,
    artifact.comparisons?.map((comparison) => comparison.competitorUrl) ?? [],
    "comparisons.comparisons.competitorUrl"
  );

  artifact.comparisons?.forEach((comparison, index) => {
    const base = `comparisons.comparisons[${index}]`;
    assertSlugPrefix(issues, comparison.slug, `${slug}-vs-`, `${base}.slug`);
    assertUrl(issues, comparison.competitorUrl, `${base}.competitorUrl`);
    assertString(issues, comparison.category, `${base}.category`);
    assertString(issues, comparison.competitorType, `${base}.competitorType`);
    assertString(
      issues,
      comparison.shortDescription,
      `${base}.shortDescription`
    );
    assertString(issues, comparison.ourSummary, `${base}.ourSummary`);
    assertString(
      issues,
      comparison.competitorSummary,
      `${base}.competitorSummary`
    );
    assertString(issues, comparison.conclusion, `${base}.conclusion`);
    assertArrayLength(issues, comparison.ourBestFor, `${base}.ourBestFor`, 3);
    assertArrayLength(
      issues,
      comparison.competitorBestFor,
      `${base}.competitorBestFor`,
      3
    );
    validateRows(issues, comparison.comparisonRows, `${base}.comparisonRows`);
    validateSections(
      issues,
      comparison.analysisSections,
      `${base}.analysisSections`
    );
    assertArrayLength(
      issues,
      comparison.researchNotes,
      `${base}.researchNotes`,
      3
    );
  });
}

function validateOpenSourceAlternatives(
  issues: ValidationIssue[],
  artifact: OpenSourceAlternativesArtifact,
  slug: string,
  toolName: string
) {
  assertEquals(
    issues,
    artifact.toolName,
    toolName,
    "openSourceAlternatives.toolName"
  );
  assertEquals(issues, artifact.slug, slug, "openSourceAlternatives.slug");
  assertArrayLength(
    issues,
    artifact.openSourceAlternatives,
    "openSourceAlternatives.openSourceAlternatives",
    10
  );
  assertUnique(
    issues,
    artifact.openSourceAlternatives?.map((alternative) => alternative.slug) ??
      [],
    "openSourceAlternatives.openSourceAlternatives.slug"
  );
  assertUnique(
    issues,
    artifact.openSourceAlternatives?.map(
      (alternative) => alternative.proprietaryUrl
    ) ?? [],
    "openSourceAlternatives.openSourceAlternatives.proprietaryUrl"
  );

  artifact.openSourceAlternatives?.forEach((alternative, index) => {
    const base = `openSourceAlternatives.openSourceAlternatives[${index}]`;
    assertSlugPrefix(
      issues,
      alternative.slug,
      `${slug}-open-source-alternatives-to-`,
      `${base}.slug`
    );
    assertString(
      issues,
      alternative.proprietaryName,
      `${base}.proprietaryName`
    );
    assertEquals(
      issues,
      alternative.primaryKeyword,
      `Open Source Alternatives to ${alternative.proprietaryName}`,
      `${base}.primaryKeyword`
    );
    assertUrl(issues, alternative.proprietaryUrl, `${base}.proprietaryUrl`);
    assertString(issues, alternative.category, `${base}.category`);
    assertString(
      issues,
      alternative.proprietaryType,
      `${base}.proprietaryType`
    );
    assertString(
      issues,
      alternative.shortDescription,
      `${base}.shortDescription`
    );
    assertString(issues, alternative.ourSummary, `${base}.ourSummary`);
    assertString(
      issues,
      alternative.proprietarySummary,
      `${base}.proprietarySummary`
    );
    assertString(issues, alternative.bestForOurTool, `${base}.bestForOurTool`);
    assertString(
      issues,
      alternative.bestForProprietaryTool,
      `${base}.bestForProprietaryTool`
    );
    assertArrayLength(
      issues,
      alternative.alternativeSignals,
      `${base}.alternativeSignals`,
      4
    );
    alternative.alternativeSignals?.forEach((signal, signalIndex) => {
      assertString(
        issues,
        signal.label,
        `${base}.alternativeSignals[${signalIndex}].label`
      );
      assertString(
        issues,
        signal.ourValue,
        `${base}.alternativeSignals[${signalIndex}].ourValue`
      );
      assertString(
        issues,
        signal.proprietaryValue,
        `${base}.alternativeSignals[${signalIndex}].proprietaryValue`
      );
    });
    validateRows(issues, alternative.comparisonRows, `${base}.comparisonRows`);
    validateSections(
      issues,
      alternative.analysisSections,
      `${base}.analysisSections`
    );
    assertArrayLength(
      issues,
      alternative.researchNotes,
      `${base}.researchNotes`,
      3
    );
  });
}

function validatePreviewImage(
  issues: ValidationIssue[],
  artifact: PreviewImageArtifact,
  slug: string,
  toolName: string
) {
  assertEquals(issues, artifact.toolName, toolName, "previewImage.toolName");
  assertEquals(issues, artifact.slug, slug, "previewImage.slug");
  const preview = artifact.previewImage;
  if (!preview || typeof preview !== "object") {
    issues.push({
      path: "previewImage.previewImage",
      message: "previewImage object is required.",
    });
    return;
  }
  assertEquals(
    issues,
    preview.src,
    `/tools/${slug}-preview.webp`,
    "previewImage.previewImage.src"
  );
  if (!preview.alt?.includes(toolName)) {
    issues.push({
      path: "previewImage.previewImage.alt",
      message: `alt text must include "${toolName}".`,
    });
  }
  if (preview.width !== preview.height) {
    issues.push({
      path: "previewImage.previewImage",
      message: "preview image must be 1:1.",
    });
  }
  if (preview.width < 800 || preview.width > 1000) {
    issues.push({
      path: "previewImage.previewImage.width",
      message: "width must be between 800 and 1000.",
    });
  }
  assertString(
    issues,
    preview.sourcePrompt,
    "previewImage.previewImage.sourcePrompt"
  );
  assertString(
    issues,
    artifact.generationPrompt,
    "previewImage.generationPrompt"
  );
  assertString(
    issues,
    artifact.humanUseScenario,
    "previewImage.humanUseScenario"
  );
  assertArrayLength(
    issues,
    artifact.optimizationRequirements,
    "previewImage.optimizationRequirements",
    3
  );
}

function validateRows(
  issues: ValidationIssue[],
  rows: ComparisonRow[] | undefined,
  base: string
) {
  assertArrayLength(issues, rows, base, 6);
  rows?.forEach((row, index) => {
    assertString(issues, row.aspect, `${base}[${index}].aspect`);
    assertString(issues, row.ourValue, `${base}[${index}].ourValue`);
    assertString(
      issues,
      row.competitorValue,
      `${base}[${index}].competitorValue`
    );
    assertString(issues, row.takeaway, `${base}[${index}].takeaway`);
  });
}

function validateSections(
  issues: ValidationIssue[],
  sections: ContentSection[] | undefined,
  base: string
) {
  assertArrayLength(issues, sections, base, 4);
  sections?.forEach((section, index) => {
    assertString(issues, section.title, `${base}[${index}].title`);
    assertArrayLength(
      issues,
      section.paragraphs,
      `${base}[${index}].paragraphs`,
      1
    );
  });
}

function validateEnglishOnly(
  issues: ValidationIssue[],
  value: unknown,
  base: string
) {
  walkStrings(value, base, (text, pathName) => {
    if (
      /[\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(
        text
      )
    ) {
      issues.push({
        path: pathName,
        message:
          "content must be English-only for now; non-Latin script was found.",
      });
    }
  });
}

function validateNoInlineUrls(
  issues: ValidationIssue[],
  value: unknown,
  base: string
) {
  walkStrings(value, base, (text, pathName) => {
    if (!/https?:\/\//i.test(text)) {
      return;
    }
    if (
      pathName.endsWith(".url") ||
      pathName.endsWith("Url") ||
      pathName.includes(".demandProofs[") ||
      pathName.endsWith(".src")
    ) {
      return;
    }
    issues.push({
      path: pathName,
      message:
        "URLs must be kept in dedicated URL fields, not embedded in body text.",
    });
  });
}

function walkStrings(
  value: unknown,
  base: string,
  visit: (text: string, pathName: string) => void
) {
  if (typeof value === "string") {
    visit(value, base);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      walkStrings(item, `${base}[${index}]`, visit)
    );
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      walkStrings(child, `${base}.${key}`, visit);
    }
  }
}

function assertString(
  issues: ValidationIssue[],
  value: unknown,
  pathName: string
) {
  if (typeof value !== "string" || value.trim().length === 0) {
    issues.push({ path: pathName, message: "non-empty string is required." });
  }
}

function assertBoolean(
  issues: ValidationIssue[],
  value: unknown,
  pathName: string
) {
  if (typeof value !== "boolean") {
    issues.push({ path: pathName, message: "boolean is required." });
  }
}

function assertEquals(
  issues: ValidationIssue[],
  value: unknown,
  expected: string,
  pathName: string
) {
  if (value !== expected) {
    issues.push({ path: pathName, message: `must equal "${expected}".` });
  }
}

function assertStartsWith(
  issues: ValidationIssue[],
  value: unknown,
  prefix: string,
  pathName: string
) {
  if (typeof value !== "string" || !value.startsWith(prefix)) {
    issues.push({ path: pathName, message: `must start with "${prefix}".` });
  }
}

function assertUrl(
  issues: ValidationIssue[],
  value: unknown,
  pathName: string
) {
  if (typeof value !== "string" || !/^https?:\/\/[^ ]+$/i.test(value)) {
    issues.push({ path: pathName, message: "valid http(s) URL is required." });
  }
}

function assertArrayLength(
  issues: ValidationIssue[],
  value: unknown,
  pathName: string,
  minLength: number,
  exactLength?: number
) {
  if (!Array.isArray(value)) {
    issues.push({ path: pathName, message: "array is required." });
    return;
  }
  if (exactLength !== undefined && value.length !== exactLength) {
    issues.push({
      path: pathName,
      message: `must contain exactly ${exactLength} item(s).`,
    });
    return;
  }
  if (value.length < minLength) {
    issues.push({
      path: pathName,
      message: `must contain at least ${minLength} item(s).`,
    });
  }
}

function assertSlugPrefix(
  issues: ValidationIssue[],
  value: unknown,
  prefix: string,
  pathName: string
) {
  if (
    typeof value !== "string" ||
    !value.startsWith(prefix) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  ) {
    issues.push({
      path: pathName,
      message: `must be a URL-safe slug starting with "${prefix}".`,
    });
  }
}

function assertUnique(
  issues: ValidationIssue[],
  values: unknown[],
  pathName: string
) {
  const strings = values.filter(
    (value): value is string => typeof value === "string"
  );
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of strings) {
    if (seen.has(value)) {
      duplicates.add(value);
    }
    seen.add(value);
  }
  if (duplicates.size > 0) {
    issues.push({
      path: pathName,
      message: `duplicate values: ${Array.from(duplicates).join(", ")}`,
    });
  }
}
