function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function linkify(value: string): string {
  return value.replace(
    /https?:\/\/[^\s<]+/g,
    (match) => `<a href="${match}" style="color:#2563eb">${match}</a>`
  );
}

export function renderEmailContent(input: {
  text: string;
  preferenceToken: string;
  preferencesOrigin: string;
}) {
  const origin = input.preferencesOrigin.replace(/\/$/, "");
  const token = encodeURIComponent(input.preferenceToken);
  const manageUrl = `${origin}/manage/${token}`;
  const unsubscribeUrl = `${origin}/unsubscribe/${token}`;
  const paragraphs = escapeHtml(input.text.trim())
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px">${linkify(paragraph).replace(
          /\n/g,
          "<br>"
        )}</p>`
    )
    .join("");
  const footer = `<div style="margin-top:28px;padding-top:18px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.5;color:#6b7280">You can <a href="${manageUrl}" style="color:#6b7280">manage email preferences</a> or <a href="${unsubscribeUrl}" style="color:#6b7280">unsubscribe</a>.</div>`;

  return {
    text: `${input.text.trim()}\n\nManage email preferences: ${manageUrl}\nUnsubscribe: ${unsubscribeUrl}`,
    html: `<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#172033">${paragraphs}${footer}</div>`,
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
