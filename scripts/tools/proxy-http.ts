import net from "node:net";
import tls from "node:tls";
import zlib from "node:zlib";

type ProxyInfo = {
  authHeader?: string;
  host: string;
  port: number;
};

export type ProxyHttpResponse = {
  bodyText: string;
  headers: Record<string, string>;
  statusCode: number;
};

function parseProxyUrl(proxyUrl: string): ProxyInfo {
  const url = new URL(proxyUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Unsupported proxy protocol: ${url.protocol}`);
  }

  const port = Number.parseInt(url.port, 10);
  if (!url.hostname || !Number.isFinite(port) || port < 1) {
    throw new Error("Proxy URL must include host and port.");
  }

  const authHeader =
    url.username || url.password
      ? `Basic ${Buffer.from(
          `${decodeURIComponent(url.username)}:${decodeURIComponent(
            url.password
          )}`
        ).toString("base64")}`
      : undefined;

  return { authHeader, host: url.hostname, port };
}

function connectTunnel(
  proxy: ProxyInfo,
  targetHost: string,
  timeoutMs: number
): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(proxy.port, proxy.host);
    socket.setTimeout(timeoutMs);

    const cleanup = () => {
      socket.removeAllListeners("connect");
      socket.removeAllListeners("data");
      socket.removeAllListeners("timeout");
      socket.removeAllListeners("error");
    };

    socket.once("connect", () => {
      const lines = [
        `CONNECT ${targetHost}:443 HTTP/1.1`,
        `Host: ${targetHost}:443`,
      ];
      if (proxy.authHeader) {
        lines.push(`Proxy-Authorization: ${proxy.authHeader}`);
      }
      lines.push("Connection: keep-alive", "", "");
      socket.write(lines.join("\r\n"));
    });

    let headerBuffer = Buffer.alloc(0);
    socket.on("data", (chunk: Buffer) => {
      headerBuffer = Buffer.concat([headerBuffer, chunk]);
      const markerIndex = headerBuffer.indexOf("\r\n\r\n");
      if (markerIndex < 0) {
        return;
      }

      const headerText = headerBuffer.slice(0, markerIndex).toString("utf8");
      const statusLine = headerText.split("\r\n", 1)[0] ?? "";
      if (!/\s200\s/.test(statusLine)) {
        cleanup();
        socket.destroy();
        reject(new Error(`Proxy CONNECT failed: ${statusLine || "unknown"}`));
        return;
      }

      cleanup();
      resolve(socket);
    });

    socket.on("timeout", () => {
      cleanup();
      socket.destroy();
      reject(new Error("Proxy CONNECT timeout."));
    });
    socket.on("error", (error: Error) => {
      cleanup();
      socket.destroy();
      reject(error);
    });
  });
}

function decodeChunkedBody(buffer: Buffer): Buffer {
  let offset = 0;
  const chunks: Buffer[] = [];

  while (offset < buffer.length) {
    const lineEnd = buffer.indexOf("\r\n", offset);
    if (lineEnd < 0) {
      throw new Error("Invalid chunked body.");
    }

    const sizeText = buffer
      .slice(offset, lineEnd)
      .toString("ascii")
      .split(";", 1)[0];
    const chunkSize = Number.parseInt(sizeText?.trim() ?? "", 16);
    if (!Number.isFinite(chunkSize) || chunkSize < 0) {
      throw new Error("Invalid chunk size.");
    }

    offset = lineEnd + 2;
    if (chunkSize === 0) {
      break;
    }

    const chunkEnd = offset + chunkSize;
    if (chunkEnd > buffer.length) {
      throw new Error("Incomplete chunked body.");
    }
    chunks.push(buffer.slice(offset, chunkEnd));
    offset = chunkEnd + 2;
  }

  return Buffer.concat(chunks);
}

function decodeBody(body: Buffer, headers: Record<string, string>): Buffer {
  const transferEncoding = (headers["transfer-encoding"] ?? "").toLowerCase();
  let decoded = transferEncoding.includes("chunked")
    ? decodeChunkedBody(body)
    : body;

  const encoding = (headers["content-encoding"] ?? "").toLowerCase();
  if (encoding.includes("gzip")) {
    decoded = zlib.gunzipSync(decoded);
  } else if (encoding.includes("deflate")) {
    decoded = zlib.inflateSync(decoded);
  } else if (encoding.includes("br")) {
    decoded = zlib.brotliDecompressSync(decoded);
  }

  return decoded;
}

function parseResponse(raw: Buffer): ProxyHttpResponse {
  const headerEnd = raw.indexOf("\r\n\r\n");
  if (headerEnd < 0) {
    throw new Error("Invalid HTTP response.");
  }

  const headerLines = raw.slice(0, headerEnd).toString("utf8").split("\r\n");
  const statusLine = headerLines.shift() ?? "";
  const statusMatch = statusLine.match(/^HTTP\/\d\.\d\s+(\d{3})\b/);
  if (!statusMatch) {
    throw new Error(`Invalid HTTP status line: ${statusLine}`);
  }

  const headers: Record<string, string> = {};
  for (const line of headerLines) {
    const index = line.indexOf(":");
    if (index > 0) {
      headers[line.slice(0, index).trim().toLowerCase()] = line
        .slice(index + 1)
        .trim();
    }
  }

  const body = decodeBody(raw.slice(headerEnd + 4), headers);
  return {
    bodyText: body.toString("utf8"),
    headers,
    statusCode: Number.parseInt(statusMatch[1]!, 10),
  };
}

export async function requestViaProxy(options: {
  body?: string;
  headers?: Record<string, string>;
  host: string;
  method: "GET" | "POST";
  path: string;
  proxyUrl: string;
  timeoutMs: number;
}): Promise<ProxyHttpResponse> {
  const proxy = parseProxyUrl(options.proxyUrl);
  const tunnel = await connectTunnel(proxy, options.host, options.timeoutMs);

  return new Promise((resolve, reject) => {
    const secureSocket = tls.connect({
      ALPNProtocols: ["http/1.1"],
      rejectUnauthorized: true,
      servername: options.host,
      socket: tunnel,
    });
    secureSocket.setTimeout(options.timeoutMs);

    const body = options.body ?? "";
    const headers: Record<string, string> = {
      Accept: "application/json, text/event-stream, text/plain, */*",
      "Accept-Language": "en-US,en;q=0.9",
      Connection: "close",
      Host: options.host,
      Origin: "https://chatgpt.com",
      Referer: "https://chatgpt.com/codex",
      "User-Agent": "textfaker-tools/0.1",
      ...(options.headers ?? {}),
    };
    if (body.length > 0) {
      headers["Content-Length"] = Buffer.byteLength(body).toString();
    }

    secureSocket.once("secureConnect", () => {
      const lines = [
        `${options.method} ${options.path} HTTP/1.1`,
        ...Object.entries(headers).map(([key, value]) => `${key}: ${value}`),
        "",
        body,
      ];
      secureSocket.write(lines.join("\r\n"));
    });

    const chunks: Buffer[] = [];
    secureSocket.on("data", (chunk: Buffer) => chunks.push(chunk));
    secureSocket.on("timeout", () => {
      secureSocket.destroy();
      reject(new Error(`Request timeout for ${options.host}${options.path}.`));
    });
    secureSocket.on("error", reject);
    secureSocket.on("end", () => {
      try {
        resolve(parseResponse(Buffer.concat(chunks)));
      } catch (error) {
        reject(error);
      }
    });
  });
}
