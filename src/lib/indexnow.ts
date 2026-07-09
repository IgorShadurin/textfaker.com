import sitemap from "@/app/sitemap";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_KEY = "1bfacc2042461213a8c2a4d209b24b77";

const DEFAULT_SITE_URL = "https://textfaker.com";
const MAX_URLS_PER_REQUEST = 10_000;

export interface IndexNowBatchResponse {
  host: string;
  batchIndex: number;
  status: number;
  submittedCount: number;
  body: string;
}

function getBaseSiteUrl() {
  return DEFAULT_SITE_URL;
}

function getAllowedHosts() {
  const hosts = new Set<string>();

  for (const value of [DEFAULT_SITE_URL, "https://www.textfaker.com"]) {
    try {
      hosts.add(new URL(value).host.toLowerCase());
    } catch {
      // Ignore invalid optional env values; DEFAULT_SITE_URL remains valid.
    }
  }

  return hosts;
}

function normalizeUrl(input: string) {
  const url = new URL(input, getBaseSiteUrl());
  const host = url.host.toLowerCase();

  if (!getAllowedHosts().has(host)) {
    throw new Error(
      `IndexNow only accepts configured TextFaker hosts. Received: ${url.toString()}`
    );
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(
      `Unsupported URL protocol for IndexNow submission: ${url.protocol}`
    );
  }

  url.host = host;
  url.hash = "";
  return url.toString();
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

function groupUrlsByHost(urls: string[]) {
  const grouped = new Map<string, string[]>();

  for (const value of urls) {
    const url = new URL(value);
    const host = url.host;
    const existing = grouped.get(host) ?? [];
    existing.push(url.toString());
    grouped.set(host, existing);
  }

  return grouped;
}

function getKeyLocation(host: string) {
  return `https://${host}/${INDEXNOW_KEY}.txt`;
}

export function normalizeIndexNowUrls(inputs: string[]) {
  return Array.from(new Set(inputs.map((input) => normalizeUrl(input))));
}

export function getAllIndexNowUrls() {
  return normalizeIndexNowUrls(sitemap().map((entry) => entry.url));
}

export async function submitIndexNowUrls(inputs: string[]) {
  const urls = normalizeIndexNowUrls(inputs);

  if (urls.length === 0) {
    return {
      submittedCount: 0,
      batchCount: 0,
      responses: [] as IndexNowBatchResponse[],
    };
  }

  const groupedUrls = groupUrlsByHost(urls);
  const responses: IndexNowBatchResponse[] = [];

  for (const [host, hostUrls] of groupedUrls.entries()) {
    const batches = chunk(hostUrls, MAX_URLS_PER_REQUEST);

    for (let index = 0; index < batches.length; index += 1) {
      const urlList = batches[index]!;
      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          host,
          key: INDEXNOW_KEY,
          keyLocation: getKeyLocation(host),
          urlList,
        }),
        cache: "no-store",
      });

      const body = await response.text();
      if (!response.ok) {
        throw new Error(
          `IndexNow submission failed with ${response.status}: ${
            body || "empty response"
          }`
        );
      }

      responses.push({
        host,
        batchIndex: index + 1,
        status: response.status,
        submittedCount: urlList.length,
        body,
      });
    }
  }

  return {
    submittedCount: urls.length,
    batchCount: responses.length,
    responses,
  };
}
