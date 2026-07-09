import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import {
  ARTIFACT_FILES,
  CODEX_MODEL,
  ComparisonsArtifact,
  ExistingToolStatus,
  OpenSourceAlternativesArtifact,
  PreviewImageArtifact,
  ResearchArtifacts,
  SCHEMA_FILES,
  ToolPageArtifact,
  WORKFLOW_DIR,
  createValidationReport,
  ensureWorkflowDirs,
  getArtifactDir,
  getArtifactPath,
  getExistingToolStatus,
  mergeArtifacts,
  readJsonFile,
  slugifyToolName,
  validateArtifacts,
  writeJsonFile,
  writeValidationReports,
} from "./tool-research-utils";
import { tools } from "../../src/lib/tools";

type CliOptions = {
  codexBin: string;
  context: string;
  dryRun: boolean;
  mainAgentOnly: boolean;
  mainAgentModel: string;
  mainAgentReasoningEffort: string;
  mainAgentTimeoutMs: number;
  mockArtifacts: boolean;
  model: string;
  name: string;
  onlyWorkers: WorkerKey[];
  outputRoot: string;
  reasoningEffort: string;
  resume: boolean;
  skipMainAgent: boolean;
  slug: string;
  workerTimeoutMs: number;
};

type ValidationSummary = {
  error?: string;
  issueCount?: number;
  mergedPath?: string;
  ok: boolean;
  reportPath?: string;
};

type WorkerKey =
  | "comparisons"
  | "openSourceAlternatives"
  | "previewImage"
  | "toolPage";

const WORKERS: Array<{
  artifactFile: string;
  key: WorkerKey;
  label: string;
  promptFile: string;
  schemaFile: string;
}> = [
  {
    artifactFile: ARTIFACT_FILES.toolPage,
    key: "toolPage",
    label: "tool page SEO/content research",
    promptFile: "01-tool-page.md",
    schemaFile: SCHEMA_FILES.toolPage,
  },
  {
    artifactFile: ARTIFACT_FILES.comparisons,
    key: "comparisons",
    label: "comparison research",
    promptFile: "02-comparisons.md",
    schemaFile: SCHEMA_FILES.comparisons,
  },
  {
    artifactFile: ARTIFACT_FILES.openSourceAlternatives,
    key: "openSourceAlternatives",
    label: "open-source alternative research",
    promptFile: "03-open-source-alternatives.md",
    schemaFile: SCHEMA_FILES.openSourceAlternatives,
  },
  {
    artifactFile: ARTIFACT_FILES.previewImage,
    key: "previewImage",
    label: "preview image prompt/spec research",
    promptFile: "04-preview-image.md",
    schemaFile: SCHEMA_FILES.previewImage,
  },
];

const WORKER_ALIASES: Record<string, WorkerKey> = {
  comparisons: "comparisons",
  "open-source-alternatives": "openSourceAlternatives",
  openSourceAlternatives: "openSourceAlternatives",
  "preview-image": "previewImage",
  previewImage: "previewImage",
  "tool-page": "toolPage",
  toolPage: "toolPage",
};

const DEFAULT_WORKER_TIMEOUT_MS = 20 * 60 * 1000;
const DEFAULT_MAIN_AGENT_TIMEOUT_MS = 45 * 60 * 1000;

function usage(message?: string): never {
  if (message) {
    console.error(`Error: ${message}`);
  }

  console.error(
    [
      'Usage: npm run tools:research -- --name "Tool Name" [options]',
      "",
      "Options:",
      "  --name <name>             Required public tool name.",
      "  --slug <slug>             Optional override. Default: slugified name.",
      "  --context <text>          Optional research hint.",
      "  --output-root <dir>       Default: .tools-workflow",
      "  --codex-bin <command>     Default: codex",
      `  --model <model>           Default: ${CODEX_MODEL}`,
      "  --reasoning-effort <n>    Codex reasoning effort. Default: medium.",
      "  --main-agent-model <m>    Default: same as --model.",
      "  --main-agent-reasoning-effort <n>",
      "                            Default: same as --reasoning-effort.",
      "  --main-agent-timeout-ms <n>",
      "                            Default: 2700000.",
      "  --main-agent-only        Require existing artifacts, validate/merge them, then run only the main joiner.",
      "  --skip-main-agent         Stop after artifacts validate and merge.",
      "  --only <worker>           Run only one worker: tool-page, comparisons, open-source-alternatives, preview-image.",
      "  --resume                  Keep existing artifacts and merge after the selected worker completes.",
      "  --worker-timeout-ms <n>   Default: 1200000.",
      "  --dry-run                 Write prompts/status only; do not run Codex.",
      "  --mock-artifacts          Write deterministic fake artifacts for local validation.",
      "",
      "Examples:",
      '  npm run tools:research -- --name "GPS Coordinates from Video"',
      '  npm run tools:research -- --name "PDF Metadata Viewer" --context "browser-local file privacy"',
      '  npm run tools:research -- --name "GPS Coordinates from Video" --dry-run',
    ].join("\n")
  );

  process.exit(message ? 1 : 0);
}

function parseArgs(argv: string[]): CliOptions {
  let name = "";
  let slug = "";
  let context = "";
  let outputRoot = WORKFLOW_DIR;
  let codexBin = "codex";
  let model = CODEX_MODEL;
  let reasoningEffort = "medium";
  let mainAgentModel = "";
  let mainAgentReasoningEffort = "";
  let dryRun = false;
  let mainAgentOnly = false;
  let mockArtifacts = false;
  let resume = false;
  let skipMainAgent = false;
  let workerTimeoutMs = DEFAULT_WORKER_TIMEOUT_MS;
  let mainAgentTimeoutMs = DEFAULT_MAIN_AGENT_TIMEOUT_MS;
  const onlyWorkers: WorkerKey[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--help" || arg === "-h") usage();
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--main-agent-only") {
      mainAgentOnly = true;
      continue;
    }
    if (arg === "--mock-artifacts") {
      mockArtifacts = true;
      continue;
    }
    if (arg === "--resume") {
      resume = true;
      continue;
    }
    if (arg === "--skip-main-agent") {
      skipMainAgent = true;
      continue;
    }

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      usage(`Missing value for ${arg}`);
    }
    index += 1;

    if (arg === "--name") name = next.trim();
    else if (arg === "--slug") slug = slugifyToolName(next);
    else if (arg === "--context") context = next.trim();
    else if (arg === "--output-root") outputRoot = next;
    else if (arg === "--codex-bin") codexBin = next;
    else if (arg === "--model") model = next;
    else if (arg === "--reasoning-effort") reasoningEffort = next;
    else if (arg === "--main-agent-model") mainAgentModel = next;
    else if (arg === "--main-agent-reasoning-effort") {
      mainAgentReasoningEffort = next;
    } else if (arg === "--only") {
      const worker = WORKER_ALIASES[next];
      if (!worker) {
        usage(`Unknown worker for --only: ${next}`);
      }
      onlyWorkers.push(worker);
    } else if (arg === "--worker-timeout-ms") {
      workerTimeoutMs = Math.max(30_000, Math.floor(Number(next) || 0));
    } else if (arg === "--main-agent-timeout-ms") {
      mainAgentTimeoutMs = Math.max(30_000, Math.floor(Number(next) || 0));
    } else usage(`Unknown option: ${arg}`);
  }

  if (!name) usage("--name is required.");
  slug = slug || slugifyToolName(name);
  if (!slug) usage("Could not derive a valid slug.");
  if (mockArtifacts && !skipMainAgent) {
    usage("--mock-artifacts requires --skip-main-agent.");
  }
  if (mainAgentOnly && onlyWorkers.length > 0) {
    usage("--only cannot be used with --main-agent-only.");
  }
  if (mainAgentOnly && skipMainAgent) {
    usage("--skip-main-agent cannot be used with --main-agent-only.");
  }
  if (mainAgentOnly && mockArtifacts) {
    usage("--mock-artifacts cannot be used with --main-agent-only.");
  }
  if (mainAgentOnly && dryRun) {
    usage("--dry-run cannot be used with --main-agent-only.");
  }

  return {
    codexBin,
    context,
    dryRun,
    mainAgentOnly,
    mainAgentModel: mainAgentModel || model,
    mainAgentReasoningEffort: mainAgentReasoningEffort || reasoningEffort,
    mainAgentTimeoutMs,
    mockArtifacts,
    model,
    name,
    onlyWorkers: Array.from(new Set(onlyWorkers)),
    outputRoot,
    reasoningEffort,
    resume,
    skipMainAgent,
    slug,
    workerTimeoutMs,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const duplicateCheck = getExistingToolStatus(options.name, options.slug);
  if (duplicateCheck.duplicates.length > 0) {
    console.error("A tool with the same name or slug already exists:");
    for (const match of duplicateCheck.duplicates) {
      console.error(`- ${match.name} (${match.slug}): ${match.reason}`);
    }
    process.exit(1);
  }

  const artifactDir = getArtifactDir(options.slug, options.outputRoot);
  await ensureWorkflowDirs(artifactDir);
  if (!options.resume && !options.mainAgentOnly) {
    await resetLatestOutputs(artifactDir);
  }

  const logPath = path.join(artifactDir, "latest-run.log");
  const statusPath = path.join(artifactDir, "status.json");

  await appendLog(
    logPath,
    `# Tool research workflow\n\nTool: ${options.name}\nSlug: ${
      options.slug
    }\nStarted: ${new Date().toISOString()}\n`
  );

  if (duplicateCheck.similarTools.length > 0) {
    console.warn("Similar existing tools found; continuing:");
    for (const match of duplicateCheck.similarTools) {
      console.warn(
        `- ${match.name} (${match.slug}), overlap ${match.overlap.toFixed(
          2
        )}: ${match.reason}`
      );
    }
  }

  const codexEnv = loadCodexEnv();
  const prompts = buildPrompts(options, duplicateCheck);
  await writePromptFiles(artifactDir, prompts);
  await writeJsonFile(statusPath, {
    artifactDir,
    duplicateCheck,
    dryRun: options.dryRun,
    mainAgent: {
      enabled: !options.skipMainAgent && !options.dryRun,
      only: options.mainAgentOnly,
      model: options.mainAgentModel,
      reasoningEffort: options.mainAgentReasoningEffort,
      timeoutMs: options.mainAgentTimeoutMs,
    },
    mockArtifacts: options.mockArtifacts,
    model: options.model,
    onlyWorkers: options.onlyWorkers,
    proxyEnvKeys: getProxyEnvKeyStatus(codexEnv),
    reasoningEffort: options.reasoningEffort,
    resume: options.resume,
    slug: options.slug,
    startedAt: new Date().toISOString(),
    toolName: options.name,
  });

  if (options.dryRun) {
    console.log(
      `Dry run complete. Prompts written to ${path.join(
        artifactDir,
        "prompts"
      )}`
    );
    return;
  }

  if (options.mockArtifacts) {
    await writeMockArtifacts(artifactDir, options.name, options.slug);
  } else if (options.mainAgentOnly) {
    await requireExistingArtifacts(artifactDir);
    await appendLog(
      logPath,
      "\n\n## main-agent-only\nExisting artifacts found. Worker runs skipped.\n"
    );
  } else {
    let workerError: Error | null = null;
    try {
      await runWorkers({
        artifactDir,
        codexBin: options.codexBin,
        env: codexEnv,
        logPath,
        model: options.model,
        onlyWorkers: options.onlyWorkers,
        prompts,
        reasoningEffort: options.reasoningEffort,
        workerTimeoutMs: options.workerTimeoutMs,
      });
    } catch (error) {
      workerError = error instanceof Error ? error : new Error(String(error));
      await updateStatusFile(statusPath, {
        workerError: workerError.message,
      });
      await appendLog(
        logPath,
        `\n\n## Worker error\n${workerError.stack || workerError.message}\n`
      );

      if (options.skipMainAgent) {
        throw workerError;
      }
    }

    if (workerError) {
      console.error(workerError.message);
      console.error(
        "Continuing with the main joiner agent so it can inspect logs and repair or rerun work."
      );
    }
  }

  const initialValidation = await validateAndMaybeMerge({
    artifactDir,
    duplicateCheck,
    logPath,
    options,
    statusPath,
  });

  if (options.skipMainAgent) {
    if (!initialValidation.ok) {
      console.error("Tool research artifacts failed validation.");
      if (initialValidation.reportPath) {
        console.error(`Read: ${initialValidation.reportPath}`);
      }
      if (initialValidation.error) {
        console.error(initialValidation.error);
      }
      process.exit(1);
    }

    console.log("Tool research workflow completed successfully.");
    console.log(`Merged package: ${initialValidation.mergedPath}`);
    console.log(
      "After implementation or image generation, run: npm run tools:verify"
    );
    return;
  }

  await runMainAgent({
    artifactDir,
    codexBin: options.codexBin,
    duplicateCheck,
    env: codexEnv,
    initialValidation,
    logPath,
    options,
    statusPath,
  });

  const finalValidation = await validateAndMaybeMerge({
    artifactDir,
    duplicateCheck,
    logPath,
    options,
    statusPath,
  });

  if (!finalValidation.ok) {
    console.error("Tool research artifacts failed validation.");
    if (finalValidation.reportPath) {
      console.error(`Read: ${finalValidation.reportPath}`);
    }
    if (finalValidation.error) {
      console.error(finalValidation.error);
    }
    process.exit(1);
  }

  await runFinalToolVerifier({ logPath, statusPath });

  console.log("Tool research workflow completed successfully.");
  console.log(`Merged package: ${finalValidation.mergedPath}`);
  console.log(
    `Main agent report: ${path.join(artifactDir, "main-agent-report.md")}`
  );
}

async function runFinalToolVerifier(params: {
  logPath: string;
  statusPath: string;
}) {
  const args = ["run", "tools:verify"];
  await appendLog(
    params.logPath,
    `\n\n## final tool verifier\n$ npm ${args.join(" ")}\n`
  );
  await updateStatusFile(params.statusPath, {
    finalToolVerifier: {
      command: `npm ${args.join(" ")}`,
      startedAt: new Date().toISOString(),
    },
  });

  await new Promise<void>((resolve, reject) => {
    const child = spawn("npm", args, {
      cwd: process.cwd(),
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", async (code) => {
      await appendLog(params.logPath, output);
      if (code === 0) {
        await updateStatusFile(params.statusPath, {
          finalToolVerifier: {
            exitCode: code,
            finishedAt: new Date().toISOString(),
            ok: true,
          },
        });
        resolve();
        return;
      }

      const error = new Error(
        `final tool verifier failed with code ${code ?? -1}. See ${
          params.logPath
        }`
      );
      await updateStatusFile(params.statusPath, {
        finalToolVerifier: {
          error: error.message,
          exitCode: code,
          finishedAt: new Date().toISOString(),
          ok: false,
        },
      });
      reject(error);
    });
  });
}

async function validateAndMaybeMerge(params: {
  artifactDir: string;
  duplicateCheck: ExistingToolStatus;
  logPath: string;
  options: CliOptions;
  statusPath: string;
}): Promise<ValidationSummary> {
  const reportPath = path.join(params.artifactDir, "validation-report.md");
  const mergedPath = path.join(params.artifactDir, "merged-tool-research.json");

  try {
    const artifacts = await readArtifacts(params.artifactDir);
    const issues = validateArtifacts({
      artifacts,
      slug: params.options.slug,
      toolName: params.options.name,
    });
    const report = createValidationReport(params.artifactDir, issues);
    await writeValidationReports(params.artifactDir, report);

    if (!report.ok) {
      const summary: ValidationSummary = {
        issueCount: report.issueCount,
        ok: false,
        reportPath,
      };
      await updateStatusFile(params.statusPath, {
        validation: summary,
      });
      return summary;
    }

    const merged = mergeArtifacts({
      artifactDir: params.artifactDir,
      artifacts,
      duplicateCheck: params.duplicateCheck,
      slug: params.options.slug,
      toolName: params.options.name,
    });
    await writeJsonFile(mergedPath, merged);

    const summary: ValidationSummary = {
      issueCount: 0,
      mergedPath,
      ok: true,
      reportPath,
    };
    await updateStatusFile(params.statusPath, {
      validation: summary,
    });
    return summary;
  } catch (error) {
    const summary: ValidationSummary = {
      error: error instanceof Error ? error.message : String(error),
      ok: false,
      reportPath,
    };
    await appendLog(
      params.logPath,
      `\n\n## Validation error\n${summary.error}\n`
    );
    await updateStatusFile(params.statusPath, {
      validation: summary,
    });
    return summary;
  }
}

async function runMainAgent(params: {
  artifactDir: string;
  codexBin: string;
  duplicateCheck: ExistingToolStatus;
  env: NodeJS.ProcessEnv;
  initialValidation: ValidationSummary;
  logPath: string;
  options: CliOptions;
  statusPath: string;
}) {
  const prompt = buildMainAgentPrompt(params);
  const promptPath = path.join(
    params.artifactDir,
    "prompts",
    "05-main-agent.md"
  );
  await fs.writeFile(promptPath, `${prompt}\n`, "utf8");

  const args = [
    "exec",
    "--dangerously-bypass-approvals-and-sandbox",
    "-m",
    params.options.mainAgentModel,
    "-c",
    `model_reasoning_effort="${params.options.mainAgentReasoningEffort}"`,
    "-C",
    process.cwd(),
    "-",
  ];

  await appendLog(
    params.logPath,
    `\n\n## main joiner agent\n$ ${params.codexBin} ${args
      .slice(0, -1)
      .join(" ")} < ${promptPath}\n`
  );
  await updateStatusFile(params.statusPath, {
    mainAgent: {
      model: params.options.mainAgentModel,
      promptPath,
      reasoningEffort: params.options.mainAgentReasoningEffort,
      reportPath: path.join(params.artifactDir, "main-agent-report.md"),
      startedAt: new Date().toISOString(),
      timeoutMs: params.options.mainAgentTimeoutMs,
    },
  });

  console.log(`[${new Date().toISOString()}] main joiner agent...`);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(params.codexBin, args, {
      cwd: process.cwd(),
      env: params.env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let output = "";
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, params.options.mainAgentTimeoutMs);

    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", async (code) => {
      clearTimeout(timeout);
      await appendLog(params.logPath, output);

      if (timedOut) {
        const error = new Error(
          `main joiner agent timed out after ${params.options.mainAgentTimeoutMs}ms. See ${params.logPath}`
        );
        await updateStatusFile(params.statusPath, {
          mainAgent: {
            error: error.message,
            finishedAt: new Date().toISOString(),
          },
        });
        reject(error);
        return;
      }

      if (code === 0) {
        await updateStatusFile(params.statusPath, {
          mainAgent: {
            exitCode: code,
            finishedAt: new Date().toISOString(),
            ok: true,
          },
        });
        console.log(`[${new Date().toISOString()}] main joiner agent done`);
        resolve();
        return;
      }

      const error = new Error(
        `main joiner agent failed with code ${code ?? -1}. See ${
          params.logPath
        }`
      );
      await updateStatusFile(params.statusPath, {
        mainAgent: {
          error: error.message,
          exitCode: code,
          finishedAt: new Date().toISOString(),
          ok: false,
        },
      });
      reject(error);
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

function buildMainAgentPrompt(params: {
  artifactDir: string;
  duplicateCheck: ExistingToolStatus;
  initialValidation: ValidationSummary;
  options: CliOptions;
}) {
  const mergedPath = path.join(params.artifactDir, "merged-tool-research.json");
  const reportPath = path.join(params.artifactDir, "main-agent-report.md");
  const validationCommand = `npm run tools:validate-research -- --dir ${params.artifactDir} --merge`;

  return [
    "You are the main joiner Codex agent for a TextFaker tool automation run.",
    "Your job is to turn the worker research artifacts into a correct implemented tool, using the repository's existing patterns.",
    "",
    "Hard requirements:",
    "- Work in this repository only.",
    "- Read docs/TOOLS.md, AGENTS.md, the existing tool registry, route wiring, and similar tool components before editing.",
    "- Do not commit or push.",
    "- Do not print or commit secret values.",
    "- Preserve unrelated user changes if any exist.",
    "- Prefer browser-local processing for privacy-sensitive file/image tools.",
    "- Reuse existing tool page, access/paywall, comparison, open-source-alternative, and image-generation patterns.",
    "- Do not discard validated comparison or open-source-alternative entries from merged-tool-research.json. If a worker package contains validated comparisons or alternatives, implement them in the registry and generate their required detail images unless there is a concrete blocking error recorded in the final report.",
    "- When the tool displays text or value results, add one copy-icon button that copies all visible result text as labeled lines; per-value copy buttons may be extra but cannot be the only copy path.",
    "- For successful small text results, show the key value directly inside a green outlined success card with the copy icon in that card. For large or long result data, show a green success card that says the result is ready, keep the copy-all icon there, and render the full data below.",
    "- Upload tools must use the shared ToolUploadDropZone component: the whole non-interactive chooser area opens the file picker, drag/drop works, and the upload card stays self-sized instead of stretching to a tall result column.",
    "- Mark nested controls or tool-specific preview interactions inside an upload zone with data-upload-no-click when clicking them should not open the file picker.",
    "- Write an initial in-progress report before editing files, update it after implementation and verification, and always finish by overwriting it with the final status. Never leave repository changes without a report.",
    "- If you open Browser/Chrome MCP pages during smoke tests, close every page you opened before exit and record the cleanup status in main-agent-report.md.",
    "- When the tool is implemented and verification is complete, exit promptly. Do not keep monitoring, waiting for more work, or re-running broad checks without a concrete failure.",
    "- Keep implementation and content English-only.",
    "- External reference/action links must remain nofollow where rendered by shared components or tool UI.",
    "- Preserve official-source gates from merged research: demandProofs, requirementSources, allowedCountries, requiresCaution, and cautionText. Do not add country/platform variants outside the approved allowlist.",
    "",
    "Run context:",
    `- Tool name: ${params.options.name}`,
    `- Tool slug: ${params.options.slug}`,
    `- User context: ${params.options.context || "(none)"}`,
    `- Artifact directory: ${params.artifactDir}`,
    `- Merged research path: ${mergedPath}`,
    `- Initial validation: ${JSON.stringify(
      params.initialValidation,
      null,
      2
    )}`,
    `- Duplicate/similar status: ${JSON.stringify(
      params.duplicateCheck,
      null,
      2
    )}`,
    "",
    "Required workflow:",
    "1. Inspect all worker artifacts under the artifact directory and the latest-run.log.",
    "2. Run the validation command below. If it fails, fix the artifact JSON files or rerun/repair only the broken research pieces, then rerun until it passes.",
    `   ${validationCommand}`,
    "3. Use merged-tool-research.json as draft data only. Remove weak/generic copy, verify official URLs, and adapt data to the actual codebase.",
    "4. Implement the tool in the project: registry data, route/component wiring, reusable logic, tests, required preview image metadata, and required generated image assets.",
    "5. Run npm run tools:generate-images -- --slug [tool-slug] for every new published tool. Missing preview, comparison, or open-source-alternative detail images are blocking failures; fix prompt/proxy/auth/generator issues and retry instead of hiding them.",
    "6. Run verification and fix failures you caused: npm run tools:verify, relevant targeted tests through npm exec tsx -- tests/run-all-tests.ts --only <id>, npm run types:check, and npm run build. Run npm test if shared behavior or the test harness is touched or if you are unsure.",
    "7. Write a concise Markdown report to the path below with: status, files changed, commands run, Browser/Chrome MCP page cleanup status, unresolved failures, and next steps if any.",
    `   ${reportPath}`,
    "8. Stop after the report is written. The parent process/user will handle commits, pushes, and any follow-up requests.",
    "",
    "Completion criteria:",
    "- The tool is implemented and available under /tools/[tool-slug].",
    "- The shared verifier passes.",
    "- Relevant tests/types/build pass or the report clearly states a pre-existing blocker.",
    "- No commit or push is created by this joiner agent.",
  ].join("\n");
}

function buildPrompts(
  options: CliOptions,
  duplicateCheck: ExistingToolStatus
): Record<WorkerKey, string> {
  const existingTools = tools.map((tool) => ({
    name: tool.name,
    slug: tool.slug,
    title: tool.title,
    description: tool.description,
    comparisons: tool.comparisons.length,
    openSourceAlternatives: tool.openSourceAlternatives.length,
  }));

  const common = [
    "You are researching one future TextFaker tool. Return only valid JSON matching the provided output schema.",
    "Do not edit files. Do not include Markdown. Do not include code fences. Do not include commentary outside JSON.",
    "Language: English only.",
    `Tool name: ${options.name}`,
    `Tool slug: ${options.slug}`,
    `Optional context: ${options.context || "(none)"}`,
    `Existing tools: ${JSON.stringify(existingTools, null, 2)}`,
    `Similar existing tools to be aware of: ${JSON.stringify(
      duplicateCheck.similarTools,
      null,
      2
    )}`,
    "TextFaker tool pages use a shared registry. The final data must be merge-ready for src/lib/tools.ts.",
    "Use real research. Prefer official product/docs/spec pages as sources. Do not invent facts.",
    "For general-user media/content tools, prove demand with public user feedback: include at least two real discussion, forum, support, marketplace, or community URLs in toolPage.demandProofs, include those sources in sources/researchNotes when available, and summarize the user problem in original language.",
    "For official, government, tax, immigration, legal-adjacent, marketplace, platform, standards, or submission-requirement tools, set toolPage.sourcePolicy to official-required or official-preferred and include current official/spec/platform URLs in toolPage.requirementSources. Do not publish source-free requirement claims.",
    "For immigration, tax, government, or legal-adjacent tools, set toolPage.requiresCaution to true and include cautionText telling users this is a preflight check and they must verify current requirements on official sources before submitting.",
    "If the tool names countries or regions, put them in toolPage.allowedCountries and use only this allowlist: US, UK, Canada, Australia, New Zealand, India, Japan, China, Singapore, UAE, Saudi Arabia, Mexico, Brazil, France, Germany, Italy, Spain, Netherlands, Belgium, Austria, Portugal, Greece, Ireland, Sweden, Norway, Denmark, Finland, Switzerland, Poland, Czechia, Hungary, Schengen area.",
    "Avoid developer-only, security-admin-only, or infrastructure-only ideas unless the requested tool name explicitly requires that audience. Prefer practical browser-local image, video, audio, subtitle, document, social, print, creator, and content workflows for non-technical users.",
    "Implementation guidance must include a deterministic validation path that can be tested without judging visual taste or requiring a human-in-the-loop aesthetic decision.",
    "Outbound competitor/proprietary URLs must be placed only in dedicated URL fields, never inside body copy.",
    "Every content section must include bullets as an array; use an empty array when there are no bullets.",
  ].join("\n\n");

  return {
    comparisons: [
      common,
      "Task: research comparison pages for this tool.",
      "Find at least 10 real competing or adjacent tools. Include different competitor types when the topic supports it.",
      "For each comparison, produce category, competitorType, neutral summaries, best-fit lists, at least 6 concrete comparisonRows, 4-6 analysisSections, and researchNotes.",
      "Slugs must use this exact pattern: <tool-slug>-vs-<competitor-slug>.",
      "Each competitorUrl must be a real official URL.",
    ].join("\n\n"),
    openSourceAlternatives: [
      common,
      "Task: research open-source-alternative style pages for this tool.",
      "Find at least 10 real proprietary tools users might compare against an open-source-powered/browser-based alternative.",
      "Include different proprietary product types when the topic supports it.",
      "Do not falsely claim TextFaker is open source. If public source/license is not proven, describe our workflow as browser-based, open-source-powered, or based on open standards.",
      "For each alternative, produce primaryKeyword, category, proprietaryType, alternativeSignals, comparisonRows, analysisSections, and researchNotes.",
      "The primaryKeyword must be exactly: Open Source Alternatives to <Proprietary Software Name>. Use plural 'Alternatives'. Use the correct spelling 'proprietary software' in research notes when that phrase is needed.",
      "Open source alternative detail page titles and meta descriptions will start with primaryKeyword.",
      "Slugs must use this exact pattern: <tool-slug>-open-source-alternatives-to-<proprietary-tool-slug>.",
      "Each proprietaryUrl must be a real official URL.",
    ].join("\n\n"),
    previewImage: [
      common,
      "Task: create a preview image specification only. Do not generate an image asset.",
      "The image is a compact 1:1 human-use preview shown beside the title/description.",
      `previewImage.src must be exactly /tools/${options.slug}-preview.webp.`,
      "Width and height must be equal and between 800 and 1000.",
      "Alt text must include the exact tool name and be human-readable.",
      "Provide a sourcePrompt, a generationPrompt, optimizationRequirements, humanUseScenario, seoNotes, and sources.",
    ].join("\n\n"),
    toolPage: [
      common,
      "Task: research the main tool page SEO/content package.",
      "Choose high-intent keywords, title, meta description, cardDescription, exactly two intro sentences, helper sections, references, research notes, and implementation notes.",
      "Set demandProofs to at least two public URLs proving real user demand or platform friction for this exact workflow.",
      "Set sourcePolicy, requirementSources, allowedCountries, requiresCaution, and cautionText according to the official-source and allowlist policy in the common instructions.",
      "Research notes must include concrete user-demand evidence: name the public discussion/support/community source and the practical problem users are trying to solve.",
      "Implementation notes must explain how the tool can run locally in the browser and how automated tests can verify the core output without human visual judgment.",
      "The title and description must start with the exact tool name.",
      "The first intro sentence must start with the exact tool name.",
      "Helper content must be useful and specific, not generic filler.",
      "References must be real URLs and should be relevant official/spec/docs sources when possible.",
    ].join("\n\n"),
  };
}

async function writePromptFiles(
  artifactDir: string,
  prompts: Record<WorkerKey, string>
) {
  for (const worker of WORKERS) {
    await fs.writeFile(
      path.join(artifactDir, "prompts", worker.promptFile),
      `${prompts[worker.key]}\n`,
      "utf8"
    );
  }
}

async function runWorkers(params: {
  artifactDir: string;
  codexBin: string;
  env: NodeJS.ProcessEnv;
  logPath: string;
  model: string;
  onlyWorkers: WorkerKey[];
  prompts: Record<WorkerKey, string>;
  reasoningEffort: string;
  workerTimeoutMs: number;
}) {
  const workers =
    params.onlyWorkers.length > 0
      ? WORKERS.filter((worker) => params.onlyWorkers.includes(worker.key))
      : WORKERS;

  await Promise.all(
    workers.map((worker) => {
      const artifactPath = path.join(
        params.artifactDir,
        "artifacts",
        worker.artifactFile
      );
      return runCodexWorker({
        artifactPath,
        codexBin: params.codexBin,
        env: params.env,
        label: worker.label,
        logPath: params.logPath,
        model: params.model,
        prompt: params.prompts[worker.key],
        reasoningEffort: params.reasoningEffort,
        schemaFile: path.resolve(worker.schemaFile),
        timeoutMs: params.workerTimeoutMs,
      });
    })
  );
}

async function runCodexWorker(params: {
  artifactPath: string;
  codexBin: string;
  env: NodeJS.ProcessEnv;
  label: string;
  logPath: string;
  model: string;
  prompt: string;
  reasoningEffort: string;
  schemaFile: string;
  timeoutMs: number;
}) {
  const args = [
    "exec",
    "--dangerously-bypass-approvals-and-sandbox",
    "-m",
    params.model,
    "-c",
    `model_reasoning_effort="${params.reasoningEffort}"`,
    "-C",
    process.cwd(),
    "--output-schema",
    params.schemaFile,
    "-o",
    params.artifactPath,
    "-",
  ];

  await appendLog(
    params.logPath,
    `\n\n## ${params.label}\n$ ${params.codexBin} ${args
      .slice(0, -1)
      .join(" ")} < prompt\n`
  );

  console.log(`[${new Date().toISOString()}] ${params.label}...`);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(params.codexBin, args, {
      cwd: process.cwd(),
      env: params.env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let output = "";
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, params.timeoutMs);

    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", async (code) => {
      clearTimeout(timeout);
      await appendLog(params.logPath, output);
      if (timedOut) {
        reject(
          new Error(
            `${params.label} timed out after ${params.timeoutMs}ms. See ${params.logPath}`
          )
        );
        return;
      }
      if (code === 0) {
        console.log(`[${new Date().toISOString()}] ${params.label} done`);
        resolve();
      } else {
        reject(
          new Error(
            `${params.label} failed with code ${code ?? -1}. See ${
              params.logPath
            }`
          )
        );
      }
    });

    child.stdin.write(params.prompt);
    child.stdin.end();
  });
}

async function readArtifacts(artifactDir: string): Promise<ResearchArtifacts> {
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

async function requireExistingArtifacts(artifactDir: string) {
  const missing: string[] = [];
  for (const worker of WORKERS) {
    const artifactPath = path.join(
      artifactDir,
      "artifacts",
      worker.artifactFile
    );
    try {
      await fs.access(artifactPath);
    } catch {
      missing.push(artifactPath);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      [
        "--main-agent-only requires existing worker artifacts.",
        "Missing files:",
        ...missing.map((filePath) => `- ${filePath}`),
      ].join("\n")
    );
  }
}

async function writeMockArtifacts(
  artifactDir: string,
  toolName: string,
  slug: string
) {
  const references = [
    {
      description: "Official specification or product documentation source.",
      label: "Official reference one",
      notes: "Used to verify the tool workflow.",
      url: "https://example.com/reference-one",
    },
    {
      description: "Official platform documentation source.",
      label: "Official reference two",
      notes: "Used to verify implementation expectations.",
      url: "https://example.com/reference-two",
    },
    {
      description: "Official standards or API reference.",
      label: "Official reference three",
      notes: "Used to verify data handling.",
      url: "https://example.com/reference-three",
    },
  ];

  const toolPage: ToolPageArtifact = {
    allowedCountries: [],
    cardDescription: `${toolName} helps users complete a focused browser-based workflow with clear output and no unnecessary setup.`,
    cautionText: "",
    demandProofs: [
      "https://example.com/reference-one",
      "https://example.com/reference-two",
    ],
    description: `${toolName} researches a focused browser tool workflow, expected outputs, privacy needs, and reusable content for a future TextFaker tool page.`,
    helperSections: [
      {
        paragraphs: [
          `${toolName} should be scoped around one clear user outcome and should avoid mixing unrelated workflows into the first version.`,
        ],
        title: "What this tool does",
      },
      {
        paragraphs: [
          "The page should explain normal success, empty, and error outcomes so users understand what the result means.",
        ],
        title: "How to read results",
      },
      {
        paragraphs: [
          "The implementation should prefer browser-local processing when privacy-sensitive data is involved.",
        ],
        title: "Privacy and file handling",
      },
    ],
    helperTitle: `${toolName} Guide`,
    implementationNotes: [
      "Create the actual tool component after reviewing this research package.",
      "Use the shared tool page structure and access gating.",
      "Generate the preview image separately from the provided prompt.",
    ],
    intro: [
      `${toolName} helps users complete a focused browser-based task with a clear result.`,
      `${toolName} research should define the exact input, output, privacy expectations, and reusable SEO content before implementation.`,
    ],
    keywords: [
      toolName.toLowerCase(),
      `${toolName.toLowerCase()} tool`,
      `${toolName.toLowerCase()} online`,
      `${toolName.toLowerCase()} browser tool`,
    ],
    requirementSources: [],
    requiresCaution: false,
    references: references.map(({ description, label, url }) => ({
      description,
      label,
      url,
    })),
    researchNotes: [
      "Mock artifact for local validation.",
      "Replace with real official-source research before implementation.",
      "Use the generated package only as a schema smoke test.",
    ],
    slug,
    sourcePolicy: "general",
    sources: references,
    title: `${toolName} - Browser Tool Research`,
    toolName,
  };

  const comparisons: ComparisonsArtifact = {
    comparisons: Array.from({ length: 10 }, (_, index) =>
      mockComparison(toolName, slug, index + 1)
    ),
    researchSummary: "Mock comparison package for schema validation.",
    slug,
    sources: references,
    toolName,
  };

  const openSourceAlternatives: OpenSourceAlternativesArtifact = {
    openSourceAlternatives: Array.from({ length: 10 }, (_, index) =>
      mockAlternative(toolName, slug, index + 1)
    ),
    researchSummary:
      "Mock open-source alternative package for schema validation.",
    slug,
    sources: references,
    toolName,
  };

  const previewImage: PreviewImageArtifact = {
    generationPrompt: `Photorealistic 1:1 image of a person using ${toolName} in a clean workspace, with a generic browser tool result visible, no logos, no readable brand names, no watermark.`,
    humanUseScenario:
      "A person uses a laptop browser tool to check a focused result and copy it into a work note.",
    optimizationRequirements: [
      "Export as WebP.",
      "Use 900 by 900 pixels.",
      "Strip metadata and keep quality around 82.",
    ],
    previewImage: {
      alt: `Person using ${toolName} in a browser to view a focused tool result`,
      height: 900,
      sourcePrompt: `Photorealistic 1:1 image of a person using ${toolName} in a browser, no logos, no watermark, no readable brand text.`,
      src: `/tools/${slug}-preview.webp`,
      width: 900,
    },
    seoNotes: [
      "Alt text includes the tool name.",
      "Image is compact and human-use focused.",
      "No competitor branding appears in the visual.",
    ],
    slug,
    sources: references,
    toolName,
  };

  await writeJsonFile(getArtifactPath(artifactDir, "toolPage"), toolPage);
  await writeJsonFile(getArtifactPath(artifactDir, "comparisons"), comparisons);
  await writeJsonFile(
    getArtifactPath(artifactDir, "openSourceAlternatives"),
    openSourceAlternatives
  );
  await writeJsonFile(
    getArtifactPath(artifactDir, "previewImage"),
    previewImage
  );
}

function mockComparison(
  toolName: string,
  slug: string,
  index: number
): ComparisonsArtifact["comparisons"][number] {
  const competitorName = `Example Competitor ${index}`;
  return {
    analysisSections: mockSections(toolName, competitorName),
    category: index % 2 === 0 ? "Hosted tools" : "Desktop tools",
    competitorBestFor: [
      `Use ${competitorName} when a broader workflow is required.`,
      `Use ${competitorName} when team or batch features matter.`,
      `Use ${competitorName} when its product ecosystem is already adopted.`,
    ],
    competitorName,
    competitorSummary: `${competitorName} represents a broader researched workflow for this mock package.`,
    competitorType: "Mock competitor type",
    competitorUrl: `https://example.com/competitor-${index}`,
    comparisonRows: mockRows(toolName, competitorName),
    conclusion: `Use ${toolName} for the focused browser workflow and ${competitorName} for the broader product workflow.`,
    ourBestFor: [
      `Use ${toolName} for one focused browser task.`,
      `Use ${toolName} when setup should be minimal.`,
      `Use ${toolName} when the output should be easy to scan.`,
    ],
    ourSummary: `${toolName} is the focused browser workflow in this comparison.`,
    researchNotes: [
      "Mock comparison note one.",
      "Mock comparison note two.",
      "Mock comparison note three.",
    ],
    shortDescription: `Compare ${toolName} with ${competitorName} for a focused browser workflow versus a broader product.`,
    slug: `${slug}-vs-example-competitor-${index}`,
  };
}

function mockAlternative(
  toolName: string,
  slug: string,
  index: number
): OpenSourceAlternativesArtifact["openSourceAlternatives"][number] {
  const proprietaryName = `Example Proprietary Tool ${index}`;
  return {
    alternativeSignals: [
      {
        label: "Source and openness",
        ourValue:
          "Browser-based and open-source-powered; public source status must be verified before stronger claims.",
        proprietaryValue: `${proprietaryName} is represented as a proprietary mock product.`,
      },
      {
        label: "Deployment",
        ourValue: "Runs in the browser for a focused task.",
        proprietaryValue: "Uses the proprietary product workflow.",
      },
      {
        label: "Pricing shape",
        ourValue:
          "Free successful uses then one lifetime unlock for all tools.",
        proprietaryValue: "Pricing must be verified from the vendor.",
      },
      {
        label: "Data control",
        ourValue: "Prefer browser-local handling for sensitive inputs.",
        proprietaryValue: "File handling depends on the proprietary product.",
      },
    ],
    analysisSections: mockSections(toolName, proprietaryName),
    bestForOurTool: `Use ${toolName} when the user needs a focused browser alternative.`,
    bestForProprietaryTool: `Use ${proprietaryName} when a broader proprietary workflow is required.`,
    category:
      index % 2 === 0
        ? "Hosted proprietary tools"
        : "Desktop proprietary tools",
    comparisonRows: mockRows(toolName, proprietaryName),
    ourSummary: `${toolName} is a focused browser-based, open-source-powered workflow for this mock package.`,
    primaryKeyword: `Open Source Alternatives to ${proprietaryName}`,
    proprietaryName,
    proprietarySummary: `${proprietaryName} represents a broader proprietary workflow for this mock package.`,
    proprietaryType: "Mock proprietary product type",
    proprietaryUrl: `https://example.com/proprietary-${index}`,
    researchNotes: [
      "Mock alternative note one.",
      "Mock alternative note two.",
      "Mock alternative note three.",
    ],
    shortDescription: `Research ${toolName} as a focused browser alternative to ${proprietaryName}.`,
    slug: `${slug}-open-source-alternatives-to-example-proprietary-tool-${index}`,
  };
}

function mockRows(toolName: string, competitorName: string) {
  return [
    "Primary workflow",
    "Setup and deployment",
    "Feature parity",
    "Editing and export",
    "Data control",
    "Migration path",
  ].map((aspect) => ({
    aspect,
    competitorValue: `${competitorName} has a broader product workflow for ${aspect.toLowerCase()}.`,
    ourValue: `${toolName} keeps ${aspect.toLowerCase()} focused on a browser task.`,
    takeaway: `Choose based on whether the user needs a focused task or the broader ${competitorName} workflow.`,
  }));
}

function mockSections(toolName: string, competitorName: string) {
  return [
    "Decision Context",
    "Feature Parity And Limits",
    "Setup And Data Control",
    "Practical Recommendation",
  ].map((title) => ({
    paragraphs: [
      `${title} explains how ${toolName} compares with ${competitorName} for the researched user workflow.`,
    ],
    title,
  }));
}

async function resetLatestOutputs(artifactDir: string) {
  await fs.writeFile(path.join(artifactDir, "latest-run.log"), "", "utf8");
  await fs.rm(path.join(artifactDir, "artifacts"), {
    force: true,
    recursive: true,
  });
  await fs.mkdir(path.join(artifactDir, "artifacts"), { recursive: true });
  await fs.rm(path.join(artifactDir, "validation-report.json"), {
    force: true,
  });
  await fs.rm(path.join(artifactDir, "validation-report.md"), { force: true });
  await fs.rm(path.join(artifactDir, "merged-tool-research.json"), {
    force: true,
  });
}

function loadCodexEnv() {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const fileName of [".env", ".env.local"]) {
    loadEnvFile(path.resolve(fileName), env);
  }

  const proxyUrl =
    env.CODEX_PROXY_URL ||
    env.my_own_proxy ||
    env.HTTPS_PROXY ||
    env.https_proxy;
  if (proxyUrl) {
    env.HTTPS_PROXY = proxyUrl;
    env.HTTP_PROXY = env.HTTP_PROXY || proxyUrl;
  }
  return env;
}

function loadEnvFile(filePath: string, env: NodeJS.ProcessEnv) {
  const raw = readFileSyncIfExists(filePath);
  if (!raw) {
    return;
  }
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!env[key]) {
      env[key] = value;
    }
  }
}

function readFileSyncIfExists(filePath: string) {
  try {
    return fsSync.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function getProxyEnvKeyStatus(env: NodeJS.ProcessEnv) {
  return {
    CODEX_PROXY_URL: Boolean(env.CODEX_PROXY_URL),
    HTTPS_PROXY: Boolean(env.HTTPS_PROXY),
    HTTP_PROXY: Boolean(env.HTTP_PROXY),
    my_own_proxy: Boolean(env.my_own_proxy),
  };
}

async function updateStatusFile(
  statusPath: string,
  patch: Record<string, unknown>
) {
  let current: Record<string, unknown> = {};
  try {
    current = await readJsonFile<Record<string, unknown>>(statusPath);
  } catch {
    current = {};
  }

  await writeJsonFile(statusPath, {
    ...mergeStatusObjects(current, patch),
    updatedAt: new Date().toISOString(),
  });
}

function mergeStatusObjects(
  current: Record<string, unknown>,
  patch: Record<string, unknown>
) {
  const merged: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    const existing = merged[key];
    if (isPlainObject(existing) && isPlainObject(value)) {
      merged[key] = {
        ...existing,
        ...value,
      };
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

async function appendLog(filePath: string, content: string) {
  await fs.appendFile(filePath, content, "utf8");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
