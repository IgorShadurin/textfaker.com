import path from "node:path";
import {
  createValidationReport,
  getExistingToolStatus,
  loadArtifacts,
  mergeArtifacts,
  slugifyToolName,
  validateArtifacts,
  writeJsonFile,
  writeValidationReports,
} from "./tool-research-utils";

type CliOptions = {
  artifactDir: string;
  merge: boolean;
  slug: string;
  toolName: string;
};

function usage(message?: string): never {
  if (message) {
    console.error(`Error: ${message}`);
  }

  console.error(
    [
      "Usage: npm run tools:validate-research -- --dir .tools-workflow/<tool-slug> [options]",
      "",
      "Options:",
      "  --dir <dir>       Required artifact directory.",
      "  --name <name>     Optional expected tool name. Default: read from 01-tool-page.json.",
      "  --slug <slug>     Optional expected slug. Default: read from 01-tool-page.json.",
      "  --merge           Write merged-tool-research.json when validation passes.",
    ].join("\n")
  );
  process.exit(message ? 1 : 0);
}

function parseArgs(argv: string[]): Partial<CliOptions> {
  const options: Partial<CliOptions> = { merge: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--help" || arg === "-h") usage();
    if (arg === "--merge") {
      options.merge = true;
      continue;
    }

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      usage(`Missing value for ${arg}`);
    }
    index += 1;

    if (arg === "--dir") options.artifactDir = path.resolve(next);
    else if (arg === "--name") options.toolName = next.trim();
    else if (arg === "--slug") options.slug = slugifyToolName(next);
    else usage(`Unknown option: ${arg}`);
  }

  if (!options.artifactDir) {
    usage("--dir is required.");
  }

  return options;
}

async function main() {
  const partialOptions = parseArgs(process.argv.slice(2));
  const artifactDir = partialOptions.artifactDir!;
  const artifacts = await loadArtifacts(artifactDir);
  const toolName = partialOptions.toolName || artifacts.toolPage.toolName;
  const slug = partialOptions.slug || artifacts.toolPage.slug;

  const issues = validateArtifacts({ artifacts, slug, toolName });
  const report = createValidationReport(artifactDir, issues);
  await writeValidationReports(artifactDir, report);

  if (!report.ok) {
    console.error("Tool research artifacts failed validation.");
    console.error(`Read: ${path.join(artifactDir, "validation-report.md")}`);
    process.exit(1);
  }

  if (partialOptions.merge) {
    const merged = mergeArtifacts({
      artifactDir,
      artifacts,
      duplicateCheck: getExistingToolStatus(toolName, slug),
      slug,
      toolName,
    });
    await writeJsonFile(
      path.join(artifactDir, "merged-tool-research.json"),
      merged
    );
  }

  console.log(`Validated tool research artifacts for ${toolName} (${slug}).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
