import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
const images = {};
for (const name of ["battery.svg", "network-bar-new.svg"])
  images["/" + name] =
    "data:image/svg+xml;base64," +
    (await readFile("public/" + name)).toString("base64");
const { outputFiles } = await build({
  entryPoints: ["src/widget/editor.tsx"],
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  plugins: [
    {
      name: "widget-images",
      setup(build) {
        build.onResolve({ filter: /^next\/image$/ }, () => ({
          path: "image",
          namespace: "widget",
        }));
        build.onLoad({ filter: /.*/, namespace: "widget" }, () => ({
          resolveDir: process.cwd(),
          contents:
            'import {createElement} from "react";const images=' +
            JSON.stringify(images) +
            ';export default function Image({src,...props}){return createElement("img",{...props,src:images[src]||src})}',
        }));
      },
    },
  ],
});
const from = "src/widget/style.css";
const { css } = await postcss([tailwind({ optimize: true })]).process(
  await readFile(from, "utf8"),
  { from },
);
await mkdir("public/conversation-widget", { recursive: true });
await writeFile(
  "public/conversation-widget/index.html",
  '<!doctype html><html lang="en" data-site=""><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>TextFaker conversation editor</title><style>' +
    css +
    '</style></head><body><div id="studio"></div><script>' +
    outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>",
);
