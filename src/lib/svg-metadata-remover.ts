export type SvgMetadataCleanupOptions = {
  preserveDesc?: boolean;
  preserveTitle?: boolean;
};

export type SvgMetadataCleanupResult = {
  bytesRemoved: number;
  cleanedBytes: number;
  cleanedSvg: string;
  fileName: string;
  originalBytes: number;
  percentRemoved: number;
  removedComments: number;
  removedDoctype: boolean;
  removedEditorAttributes: number;
  removedEditorElements: number;
  removedMetadataElements: number;
  removedXmlDeclaration: boolean;
  removedAccessibilityElements: number;
};

type FileLike = {
  name: string;
  size: number;
  type?: string;
};

const svgMimeTypes = ["image/svg+xml", "text/xml", "application/xml"];

const editorNamespaceUris = new Set([
  "http://www.inkscape.org/namespaces/inkscape",
  "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd",
  "http://ns.adobe.com/AdobeIllustrator/10.0/",
  "http://ns.adobe.com/AdobeSVGViewerExtensions/3.0/",
  "http://ns.adobe.com/Extensibility/1.0/",
  "http://ns.adobe.com/Flows/1.0/",
  "http://ns.adobe.com/Graphs/1.0/",
  "http://ns.adobe.com/ImageReplacement/1.0/",
  "http://ns.adobe.com/SaveForWeb/1.0/",
  "http://ns.adobe.com/Slices/1.0/",
  "http://ns.adobe.com/Variables/1.0/",
  "http://ns.serif.com/",
  "http://www.bohemiancoding.com/sketch/ns",
  "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  "http://purl.org/dc/elements/1.1/",
  "http://creativecommons.org/ns#",
]);

const editorPrefixes = new Set([
  "adobe",
  "ai",
  "cc",
  "dc",
  "inkscape",
  "rdf",
  "serif",
  "sketch",
  "sodipodi",
]);

export function getSvgMetadataRemoverAcceptValue() {
  return [".svg", "image/svg+xml", "text/xml", "application/xml"].join(",");
}

export function detectSvgMetadataRemoverFileSupport(file: FileLike) {
  const lowerName = file.name.toLowerCase();
  const lowerType = file.type?.toLowerCase() ?? "";

  return lowerName.endsWith(".svg") || svgMimeTypes.includes(lowerType);
}

export function cleanSvgMetadataText(
  input: string,
  options: SvgMetadataCleanupOptions & { fileName?: string } = {}
): SvgMetadataCleanupResult {
  const originalSvg = input.trim();

  if (!originalSvg) {
    throw new Error("Paste SVG code or choose a .svg file before cleaning.");
  }

  if (
    typeof DOMParser !== "undefined" &&
    typeof XMLSerializer !== "undefined"
  ) {
    return cleanSvgMetadataWithDom(originalSvg, options);
  }

  return cleanSvgMetadataFallback(originalSvg, options);
}

export function createSvgMetadataRemoverCopyText(
  result: SvgMetadataCleanupResult
) {
  return [
    `File: ${result.fileName}`,
    `Comments removed: ${formatSvgMetadataRemoverInteger(
      result.removedComments
    )}`,
    `Metadata elements removed: ${formatSvgMetadataRemoverInteger(
      result.removedMetadataElements
    )}`,
    `Editor metadata elements removed: ${formatSvgMetadataRemoverInteger(
      result.removedEditorElements
    )}`,
    `Editor metadata attributes removed: ${formatSvgMetadataRemoverInteger(
      result.removedEditorAttributes
    )}`,
    `Accessibility elements removed: ${formatSvgMetadataRemoverInteger(
      result.removedAccessibilityElements
    )}`,
    `XML declaration removed: ${result.removedXmlDeclaration ? "yes" : "no"}`,
    `DOCTYPE removed: ${result.removedDoctype ? "yes" : "no"}`,
    `Original size: ${formatSvgMetadataRemoverBytes(result.originalBytes)}`,
    `Cleaned size: ${formatSvgMetadataRemoverBytes(result.cleanedBytes)}`,
    `Bytes removed: ${formatSvgMetadataRemoverBytes(result.bytesRemoved)}`,
    `Percent removed: ${formatSvgMetadataRemoverPercent(
      result.percentRemoved
    )}`,
    `Cleaned SVG: ${result.cleanedSvg}`,
  ].join("\n");
}

export function createSvgMetadataRemoverDownloadName(fileName: string) {
  const baseName =
    fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-") ||
    "cleaned-svg";

  return `${baseName}-metadata-cleaned.svg`;
}

export function formatSvgMetadataRemoverBytes(bytes: number) {
  if (bytes < 1024) return `${formatSvgMetadataRemoverInteger(bytes)} B`;
  if (bytes < 1024 * 1024) return `${formatCompactNumber(bytes / 1024)} KB`;
  return `${formatCompactNumber(bytes / (1024 * 1024))} MB`;
}

export function formatSvgMetadataRemoverInteger(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function formatSvgMetadataRemoverPercent(value: number) {
  return `${formatCompactNumber(value)}%`;
}

function cleanSvgMetadataWithDom(
  originalSvg: string,
  options: SvgMetadataCleanupOptions & { fileName?: string }
): SvgMetadataCleanupResult {
  const parser = new DOMParser();
  const document = parser.parseFromString(originalSvg, "image/svg+xml");
  const parserError = document.querySelector("parsererror");

  if (parserError) {
    throw new Error("This input is not valid SVG/XML.");
  }

  if (document.documentElement.localName.toLowerCase() !== "svg") {
    throw new Error("The XML document must have an <svg> root element.");
  }

  const removed = removeDomMetadata(document, originalSvg, options);
  const cleanedSvg = new XMLSerializer()
    .serializeToString(document.documentElement)
    .trim();

  return createResult(originalSvg, cleanedSvg, options.fileName, removed);
}

function removeDomMetadata(
  document: Document,
  originalSvg: string,
  options: SvgMetadataCleanupOptions
) {
  const removed = {
    removedAccessibilityElements: 0,
    removedComments: 0,
    removedDoctype: /<!doctype\b[\s\S]*?>/i.test(originalSvg),
    removedEditorAttributes: 0,
    removedEditorElements: 0,
    removedMetadataElements: 0,
    removedXmlDeclaration: false,
  };

  removed.removedXmlDeclaration = /^\uFEFF?\s*<\?xml\b[\s\S]*?\?>/i.test(
    originalSvg
  );

  const commentWalker = document.createTreeWalker(
    document,
    NodeFilter.SHOW_COMMENT
  );
  const comments: Comment[] = [];
  let comment = commentWalker.nextNode();
  while (comment) {
    comments.push(comment as Comment);
    comment = commentWalker.nextNode();
  }
  for (const item of comments) {
    item.parentNode?.removeChild(item);
    removed.removedComments += 1;
  }

  const elements = Array.from(document.getElementsByTagName("*"));
  for (const element of elements) {
    if (
      element !== document.documentElement &&
      !document.documentElement.contains(element)
    ) {
      continue;
    }

    const localName = element.localName.toLowerCase();
    if (localName === "metadata") {
      element.parentNode?.removeChild(element);
      removed.removedMetadataElements += 1;
      continue;
    }

    if (
      (localName === "title" && options.preserveTitle === false) ||
      (localName === "desc" && options.preserveDesc === false)
    ) {
      element.parentNode?.removeChild(element);
      removed.removedAccessibilityElements += 1;
      continue;
    }

    if (isEditorMetadataElement(element)) {
      element.parentNode?.removeChild(element);
      removed.removedEditorElements += 1;
    }
  }

  for (const element of Array.from(document.getElementsByTagName("*"))) {
    for (const attribute of Array.from(element.attributes)) {
      if (isEditorMetadataAttribute(attribute)) {
        element.removeAttributeNode(attribute);
        removed.removedEditorAttributes += 1;
      }
    }
  }

  removeUnusedEditorNamespaceDeclarations(document.documentElement);

  return removed;
}

function isEditorMetadataElement(element: Element) {
  const prefix = element.prefix?.toLowerCase();
  const namespaceUri = element.namespaceURI ?? "";

  return (
    Boolean(prefix && editorPrefixes.has(prefix)) ||
    editorNamespaceUris.has(namespaceUri)
  );
}

function isEditorMetadataAttribute(attribute: Attr) {
  const prefix = attribute.prefix?.toLowerCase();
  const name = attribute.name.toLowerCase();
  const namespaceUri = attribute.namespaceURI ?? "";

  if (name === "xmlns" || name.startsWith("xmlns:")) return false;

  return (
    Boolean(prefix && editorPrefixes.has(prefix)) ||
    editorNamespaceUris.has(namespaceUri)
  );
}

function removeUnusedEditorNamespaceDeclarations(root: Element) {
  for (const attribute of Array.from(root.attributes)) {
    const name = attribute.name.toLowerCase();
    if (name !== "xmlns" && !name.startsWith("xmlns:")) continue;

    const prefix = name.startsWith("xmlns:") ? name.slice(6) : "";
    if (
      prefix &&
      editorPrefixes.has(prefix) &&
      !serializedMarkupUsesPrefix(root, prefix)
    ) {
      root.removeAttributeNode(attribute);
    }
  }
}

function serializedMarkupUsesPrefix(root: Element, prefix: string) {
  const markup = new XMLSerializer().serializeToString(root);
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const usagePattern = new RegExp(`(?:<|\\s)${escaped}:`, "i");
  return usagePattern.test(markup);
}

function cleanSvgMetadataFallback(
  originalSvg: string,
  options: SvgMetadataCleanupOptions & { fileName?: string }
): SvgMetadataCleanupResult {
  validateFallbackSvgXml(originalSvg);

  const removedXmlDeclaration = /^\uFEFF?\s*<\?xml\b[\s\S]*?\?>/i.test(
    originalSvg
  );
  const removedDoctype = /<!doctype\b[\s\S]*?>/i.test(originalSvg);
  const removedComments = originalSvg.match(/<!--[\s\S]*?-->/g)?.length ?? 0;
  const removedMetadataElements =
    originalSvg.match(/<metadata\b[\s\S]*?<\/metadata>/gi)?.length ?? 0;
  const removedAccessibilityElements =
    (options.preserveTitle === false
      ? originalSvg.match(/<title\b[\s\S]*?<\/title>/gi)?.length ?? 0
      : 0) +
    (options.preserveDesc === false
      ? originalSvg.match(/<desc\b[\s\S]*?<\/desc>/gi)?.length ?? 0
      : 0);
  const editorElementPattern =
    /<(inkscape|sodipodi|sketch|serif|adobe|ai|rdf|dc|cc):[a-z0-9_-]+\b[\s\S]*?<\/\1:[a-z0-9_-]+>|<(inkscape|sodipodi|sketch|serif|adobe|ai|rdf|dc|cc):[a-z0-9_-]+\b[^>]*\/>/gi;
  const removedEditorElements =
    originalSvg.match(editorElementPattern)?.length ?? 0;
  const editorAttributePattern =
    /\s(?:inkscape|sodipodi|sketch|serif|adobe|ai|rdf|dc|cc):[a-z0-9_-]+=(?:"[^"]*"|'[^']*')/gi;
  const removedEditorAttributes =
    originalSvg.match(editorAttributePattern)?.length ?? 0;

  let cleanedSvg = originalSvg
    .replace(/^\uFEFF?\s*<\?xml\b[\s\S]*?\?>\s*/i, "")
    .replace(/<!doctype\b[\s\S]*?>\s*/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata\b[\s\S]*?<\/metadata>\s*/gi, "")
    .replace(editorElementPattern, "")
    .replace(editorAttributePattern, "");

  if (options.preserveTitle === false) {
    cleanedSvg = cleanedSvg.replace(/<title\b[\s\S]*?<\/title>\s*/gi, "");
  }
  if (options.preserveDesc === false) {
    cleanedSvg = cleanedSvg.replace(/<desc\b[\s\S]*?<\/desc>\s*/gi, "");
  }

  cleanedSvg = cleanedSvg
    .replace(
      /\s+xmlns:(inkscape|sodipodi|sketch|serif|adobe|ai|rdf|dc|cc)=(?:"[^"]*"|'[^']*')/gi,
      ""
    )
    .trim();

  return createResult(originalSvg, cleanedSvg, options.fileName, {
    removedAccessibilityElements,
    removedComments,
    removedDoctype,
    removedEditorAttributes,
    removedEditorElements,
    removedMetadataElements,
    removedXmlDeclaration,
  });
}

function validateFallbackSvgXml(svg: string) {
  const withoutDeclaration = svg
    .replace(/^\uFEFF/, "")
    .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, "")
    .replace(/^\s*<!doctype[\s\S]*?>\s*/i, "")
    .trim();

  if (!/^<svg(?:\s|>|\/)/i.test(withoutDeclaration)) {
    throw new Error("The XML document must have an <svg> root element.");
  }

  const stripped = withoutDeclaration.replace(/<!--[\s\S]*?-->/g, "");
  if (
    !/<\/svg>\s*$/i.test(stripped) &&
    !/^<svg[\s\S]*\/>\s*$/i.test(stripped)
  ) {
    throw new Error("This input is not valid SVG/XML.");
  }

  const stack: string[] = [];
  const tagPattern = /<\/?([a-zA-Z_][\w:.-]*)(?:\s[^<>]*)?>/g;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(stripped))) {
    const fullTag = match[0]!;
    if (/^<\?/.test(fullTag) || /^<!/.test(fullTag) || /\/>$/.test(fullTag)) {
      continue;
    }

    const name = match[1]!.toLowerCase();
    if (fullTag.startsWith("</")) {
      const previous = stack.pop();
      if (previous !== name) {
        throw new Error("This input is not valid SVG/XML.");
      }
    } else {
      stack.push(name);
    }
  }

  if (stack.length > 0) {
    throw new Error("This input is not valid SVG/XML.");
  }
}

function createResult(
  originalSvg: string,
  cleanedSvg: string,
  fileName: string | undefined,
  removed: Omit<
    SvgMetadataCleanupResult,
    | "bytesRemoved"
    | "cleanedBytes"
    | "cleanedSvg"
    | "fileName"
    | "originalBytes"
    | "percentRemoved"
  >
): SvgMetadataCleanupResult {
  const originalBytes = countUtf8Bytes(originalSvg);
  const cleanedBytes = countUtf8Bytes(cleanedSvg);
  const bytesRemoved = Math.max(0, originalBytes - cleanedBytes);

  return {
    ...removed,
    bytesRemoved,
    cleanedBytes,
    cleanedSvg,
    fileName: fileName?.trim() || "pasted-svg.svg",
    originalBytes,
    percentRemoved:
      originalBytes > 0 ? (bytesRemoved / originalBytes) * 100 : 0,
  };
}

function countUtf8Bytes(value: string) {
  return new TextEncoder().encode(value).length;
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
}
