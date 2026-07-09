import { readFile } from "node:fs/promises";
import path from "node:path";

const EMAIL_TEMPLATE_DIRECTORY = path.join(process.cwd(), "emails");
const templateCache = new Map<string, EmailTemplate>();

export type EmailTemplateName = "welcome" | "follow-up-24h";

type EmailTemplate = {
  subject: string;
  body: string;
};

function parseFrontmatter(
  frontmatterText: string,
  templatePath: string
): Record<string, string> {
  const values: Record<string, string> = {};

  for (const rawLine of frontmatterText.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) {
      throw new Error(
        `Invalid frontmatter line "${line}" in ${templatePath}. Expected "key: value".`
      );
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    values[key] = value;
  }

  return values;
}

function parseTemplateContents(
  contents: string,
  templatePath: string
): EmailTemplate {
  const normalized = contents.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    throw new Error(
      `Template ${templatePath} must start with frontmatter wrapped in ---`
    );
  }

  const [, frontmatterRaw, bodyRaw] = match;
  const frontmatter = parseFrontmatter(frontmatterRaw, templatePath);
  const subject = frontmatter.subject?.trim() ?? "";
  const body = bodyRaw.trim();

  if (!subject) {
    throw new Error(
      `Template ${templatePath} is missing required "subject" in frontmatter`
    );
  }

  if (!body) {
    throw new Error(`Template ${templatePath} has an empty body`);
  }

  return {
    subject,
    body,
  };
}

function fillTemplate(
  templateText: string,
  variables: Record<string, string>
): string {
  return templateText.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (_fullMatch, key: string) => {
      return variables[key] ?? "";
    }
  );
}

async function readTemplate(name: EmailTemplateName): Promise<EmailTemplate> {
  const cached = templateCache.get(name);
  if (cached) {
    return cached;
  }

  const templatePath = path.join(EMAIL_TEMPLATE_DIRECTORY, `${name}.md`);
  const fileContents = await readFile(templatePath, "utf8");
  const template = parseTemplateContents(fileContents, templatePath);
  templateCache.set(name, template);
  return template;
}

export async function renderEmailTemplate(input: {
  name: EmailTemplateName;
  variables: Record<string, string>;
}): Promise<EmailTemplate> {
  const template = await readTemplate(input.name);
  return {
    subject: fillTemplate(template.subject, input.variables).trim(),
    body: fillTemplate(template.body, input.variables).trim(),
  };
}
