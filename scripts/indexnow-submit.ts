import fs from "node:fs";
import path from "node:path";

const DEFAULT_INDEXNOW_API_URL = "https://textfaker.com/api/indexnow";

type IndexNowSubmitResult = {
  success: boolean;
  mode: "all" | "selected";
  submittedCount: number;
  batchCount: number;
};

type CliOptions = {
  all: boolean;
  apiUrl: string;
  values: string[];
};

function usage() {
  return [
    "Usage:",
    "  npm run indexnow:submit:all",
    "  npm run indexnow:submit -- --url https://textfaker.com/tools",
    "  npm run indexnow:submit -- /tools/gps-coordinates-from-photo /tools",
    "",
    "Options:",
    "  --all              Submit every URL from the production sitemap.",
    "  --url <url>        Submit a selected absolute URL. Repeatable.",
    "  --path <path>      Submit a selected site path. Repeatable.",
    "  --api-url <url>    Override API URL. Default: https://textfaker.com/api/indexnow.",
  ].join("\n");
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    all: false,
    apiUrl: process.env.INDEXNOW_API_URL?.trim() || DEFAULT_INDEXNOW_API_URL,
    values: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;

    if (arg === "--help" || arg === "-h") {
      console.log(usage());
      process.exit(0);
    }

    if (arg === "--all") {
      options.all = true;
      continue;
    }

    if (arg === "--url" || arg === "--path") {
      const value = argv[++index];
      if (!value) {
        throw new Error(`Missing value for ${arg}.`);
      }
      options.values.push(value);
      continue;
    }

    if (arg === "--api-url") {
      const value = argv[++index];
      if (!value) {
        throw new Error("Missing value for --api-url.");
      }
      options.apiUrl = value;
      continue;
    }

    if (arg.startsWith("--")) {
      throw new Error(`Unknown argument: ${arg}`);
    }

    options.values.push(arg);
  }

  if (!options.all && options.values.length === 0) {
    options.all = true;
  }

  return options;
}

function loadLocalEnvFiles() {
  for (const fileName of [".env", ".env.local"]) {
    const filePath = path.resolve(fileName);
    if (!fs.existsSync(filePath)) continue;

    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex <= 0) continue;

      const key = trimmed.slice(0, separatorIndex).trim();
      let value = trimmed.slice(separatorIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

function resolveEndpointSecret() {
  return (
    process.env.INDEXNOW_ENDPOINT_PASSWORD?.trim() ||
    process.env.INDEXNOW_SUBMIT_SECRET?.trim() ||
    ""
  );
}

async function main() {
  loadLocalEnvFiles();

  const options = parseArgs(process.argv.slice(2));
  const secret = resolveEndpointSecret();

  if (!secret) {
    throw new Error(
      "INDEXNOW_ENDPOINT_PASSWORD (or INDEXNOW_SUBMIT_SECRET) is required to call /api/indexnow."
    );
  }

  const response = await fetch(options.apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify(
      options.all ? { submitAll: true } : { urlList: options.values }
    ),
  });

  const rawBody = await response.text();
  if (!response.ok) {
    throw new Error(
      `IndexNow API failed (${response.status}): ${rawBody || "empty response"}`
    );
  }

  let parsedBody: IndexNowSubmitResult | null = null;
  try {
    parsedBody = JSON.parse(rawBody) as IndexNowSubmitResult;
  } catch {
    parsedBody = null;
  }

  if (!parsedBody) {
    console.log(rawBody);
    return;
  }

  console.log(`IndexNow mode: ${parsedBody.mode}`);
  console.log(`Submitted URLs: ${parsedBody.submittedCount}`);
  console.log(`Batch requests: ${parsedBody.batchCount}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
