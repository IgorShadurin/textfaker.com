import { NextResponse } from "next/server";

export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
export function consentPage(title: string, body: string) {
  return new NextResponse(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · TextFaker</title><style>body{font:17px/1.5 system-ui;color:#17243c;background:#f2f4f7}main{max-width:30rem;margin:10vh auto;background:white;padding:2rem;border-radius:20px}h1{line-height:1.15}button,a{font:inherit}button{border:0;border-radius:9px;background:#254dde;color:white;padding:.65em 1em;cursor:pointer}a{color:#2348bd}label{display:block;margin:1em 0}</style><main><b>TextFaker</b><h1>${title}</h1>${body}</main></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        // Keep Origin on same-site consent POSTs and omit referrers to other sites.
        "Referrer-Policy": "same-origin",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action https: http://localhost:*; frame-ancestors 'none'; base-uri 'none'",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
