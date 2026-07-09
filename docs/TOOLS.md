# Tool Pages

Use this guide when adding or changing tools under `/tools`.

## Required Structure

- Put every tool at `/tools/[tool-slug]`.
- Put tool comparison indexes at `/tools/[tool-slug]/comparison`.
- Put comparison detail pages at `/tools/[tool-slug]/comparison/[our-tool-name-vs-competitor-name]`.
- Put open source alternative indexes at `/tools/[tool-slug]/open-source-alternatives`.
- Put open source alternative detail pages at `/tools/[tool-slug]/open-source-alternatives/[our-tool-name-open-source-alternatives-to-proprietary-tool-name]`.
- Keep `/tools` as the directory page that lists available tools only.
- Do not place the full tools list on the homepage; homepage links may point to `/tools`.
- Define tool content in the shared tool registry, not directly in route files.
- Reuse the shared tool page layout and pass only tool-specific data plus the tool UI component.
- Add each tool, comparison index, comparison detail page, open source alternative index, and open source alternative detail page to the sitemap.

## Automated Research Workflow

- Use the research command before implementing a new substantial tool:

```bash
npm run tools:research -- --name "Tool Name" --context "optional extra hint"
```

- The command creates a research package under `.tools-workflow/[tool-slug]`, then starts a main joiner Codex agent to validate, fix, merge, implement, generate required images, and verify the final result.
- The command is intended to be run by the user. Agents should treat it as the full automated tool-creation workflow unless `--skip-main-agent` is present.
- Exact existing tool name or slug matches fail. Similar tools produce a warning and continue, because related photo/video or adjacent utilities can still be separate tools.
- The command runs four Codex workers in parallel: tool page SEO/content, comparisons, open-source alternatives, and preview image prompt/spec.
- After all workers stop, the main joiner agent inspects worker artifacts and `latest-run.log`, repairs invalid artifact JSON when needed, runs validation/merge, implements the tool in the repo, generates required images, runs verification, and writes `main-agent-report.md`.
- The main joiner must write an initial in-progress `main-agent-report.md` before editing, update it after implementation and verification, then overwrite it with final status and exit. Repository changes without a report are an automation failure to fix in the command prompt/script.
- Workers and the main joiner are launched with direct `codex exec`, not the interactive `codex-proxy` shell function. The script loads `.env`, sets `HTTPS_PROXY` from `CODEX_PROXY_URL`, `my_own_proxy`, or the parent proxy env, and passes `--dangerously-bypass-approvals-and-sandbox -m gpt-5.5 -c model_reasoning_effort="medium"` by default.
- Add `CODEX_PROXY_URL` to `.env` when the command must use the proxy. Do not print or commit secret values.
- Output files:

```text
.tools-workflow/[tool-slug]/
  latest-run.log
  status.json
  prompts/
    05-main-agent.md
  artifacts/
    01-tool-page.json
    02-comparisons.json
    03-open-source-alternatives.json
    04-preview-image.json
  merged-tool-research.json
  main-agent-report.md
  validation-report.json
  validation-report.md
```

- Use `--dry-run` to write prompts and duplicate/similarity status without starting Codex.
- Use `--skip-main-agent` to stop after artifacts validate and `merged-tool-research.json` is written. This is for debugging or manual implementation only.
- Use `--main-agent-only` to resume from an existing artifact directory without starting workers. This mode requires all worker artifact JSON files, validates and merges them, then runs only the main joiner.
- Use `--mock-artifacts --skip-main-agent` only for local validation of the workflow shape; never merge mock content into the live tool registry.
- The main joiner supports `--main-agent-model`, `--main-agent-reasoning-effort`, and `--main-agent-timeout-ms` when the default supervisor settings need to be changed.
- Revalidate an existing artifact directory with:

```bash
npm run tools:validate-research -- --dir .tools-workflow/[tool-slug] --merge
```

- If one worker fails or times out and the main joiner cannot repair the package, rerun only the broken worker with `--resume`:

```bash
npm run tools:research -- --name "Tool Name" --resume --only open-source-alternatives
```

- Valid worker names are `tool-page`, `comparisons`, `open-source-alternatives`, and `preview-image`.
- After any worker/agent finishes research, implementation, or image generation outside the automated research command, run the tool page verifier before treating the result as done:

```bash
npm run tools:verify
```

- When a local server is running, also verify every generated tool URL:

```bash
npm run tools:verify -- --base-url http://localhost:3002
```

- `tools:verify` checks registry shape, SEO prefixes, helper sections, references, comparison and open-source-alternative data, generated WebP files, image dimensions, and optional live page responses.
- If verification fails after an automated agent run, fix only the reported broken fields/files when the issue is local and obvious. If the research artifact itself is weak or invalid, rerun the failing worker/package instead of merging bad content.
- `merged-tool-research.json` is a draft. The main joiner must remove weak/generic copy, verify all official URLs, and ensure the final implementation still satisfies this document before merging code or content.
- After the registry entry is merged, generate optional visual assets with:

```bash
npm run tools:generate-images -- --slug [tool-slug]
```

- This command uses local Codex `auth.json` and direct Codex image requests, not the imagegen skill. It retries each image up to 3 times, runs at most 5 image jobs in parallel, optimizes successful outputs to WebP, and only registers images that actually exist.

## SEO Requirements

- Research the tool topic before choosing the slug, title, description, and intro.
- Prefer high-intent user language from search results and competing tools.
- Choose a stable, keyword-focused slug, for example `/tools/gps-coordinates-from-photo`.
- The page title must start with the exact tool name.
- The meta description must start with the exact tool name.
- Do not include site branding or filler marketing in the tool page title.
- Keep the H1 equal or very close to the tool name.
- Use canonical URLs for `/tools/[tool-slug]`.
- Include Open Graph/Twitter metadata and JSON-LD when the shared layout supports it.
- When a tool has a preview image, include it in Open Graph/Twitter metadata and JSON-LD.

## Page Content Pattern

- Start with exactly two useful intro sentences.
- The first intro sentence should start with the strongest keyword phrase.
- The second intro sentence should include related search language and explain the result users get.
- Place a compact 1:1 human-use preview image to the right of the title and intro when available.
- Render the actual tool immediately after the intro.
- After the tool, render a helper guide section that is open by default and can be opened/closed.
- The helper section should be long enough to be useful, structured with headings, and specific to the topic.
- Render helper references as a nested toggle that is collapsed by default.
- External helper/reference links must use `rel="nofollow noopener noreferrer"`.
- Map, export, or third-party action links created by a tool must also use `rel="nofollow noopener noreferrer"`.
- If the tool emits map/location links, open them in a new tab and nofollow them.
- Link to `/tools/[tool-slug]/comparison` near the bottom of the tool page when comparisons exist.
- Link to `/tools/[tool-slug]/open-source-alternatives` near the bottom of the tool page when open source alternatives exist.

## Comparison Pages

- Research real competing tools before adding comparison content. Use official product/docs pages as primary sources and use comparison/alternative sites only to study page structure and user expectations.
- Study how strong comparison pages organize decisions before writing. Reuse patterns such as category grouping, quick verdicts, side-by-side tables, best-for lists, workflow/privacy/setup analysis, and source notes.
- Add at least 10 relevant competitors when a comparison hub is requested.
- Include different competitor types when the topic supports them. Do not compare only one class of product if users also search for viewers, editors, technical tools, desktop apps, hosted apps, or enterprise/pro workflows.
- The comparison index lists only internal links to detail pages plus short descriptions, grouped by competitor category/type.
- A detail page title and meta description must start with `[Tool Name] vs [Competitor Name]`.
- A detail page must start by explaining and linking to our tool first.
- Link to the competitor exactly once on each detail page, at the bottom in an `Official source` toggle that is collapsed by default after the analysis.
- Competitor links must use `rel="nofollow noopener noreferrer"` and should not appear in the intro, repeated references, footers, helper lists, or table rows.
- Each detail page must include a quick verdict, our summary, competitor summary, a real side-by-side comparison table, best-fit lists for both products, detailed analysis sections, research notes, and the bottom official-source link.
- Tables must compare concrete aspects such as primary workflow, output, editing support, setup, privacy/file handling, metadata scope, batch/catalog workflows, integrations, and pricing/limits when relevant.
- Avoid generic cells like `depends`, `varies`, or `broader workflow` unless the surrounding text names the actual researched behavior.
- Write neutral, useful comparisons; focus on when our web tool is the better fit because it works in the browser without installation when that is true.
- Include enough content that the page is useful without clicking the competitor. The outbound link is for verification, not for doing the comparison work.
- Do not copy competitor wording. Summarize researched capabilities in original language and record the factual basis in research notes.

## Open Source Alternative Pages

- Use these pages for `open source alternatives to [proprietary software name]` search intent.
- The primary keyword must be exactly `Open Source Alternatives to [Proprietary Software Name]`.
- Use the plural `Alternatives`; do not use the singular title pattern `Open Source Alternative to ...`.
- Research real proprietary tools before adding open source alternative content. Include different proprietary types when the topic supports them.
- Study open-source alternative directory patterns before writing. Useful patterns include category/type labels, source/license status, self-hosting or deployment model, pricing shape, data ownership, project health when a real repository exists, feature parity, and migration guidance.
- Add at least 10 relevant proprietary alternatives when an open source alternatives hub is requested.
- Store alternatives in the shared tool registry and render them through the reusable open source alternative components.
- The open source alternative index lists only internal links to detail pages plus short descriptions, grouped by proprietary product category/type.
- An open source alternative detail title, H1, and meta description must start with `Open Source Alternatives to [Proprietary Software Name]`.
- Each registry entry must provide `primaryKeyword` with that exact phrase.
- A detail page must start by explaining and linking to our tool first.
- Link to the proprietary tool exactly once on each detail page, at the bottom in an `Official source` toggle that is collapsed by default after the analysis.
- Proprietary tool links must use `rel="nofollow noopener noreferrer"` and should not appear in the intro, repeated references, footers, helper lists, or table rows.
- Each registry entry must explicitly provide `primaryKeyword`, `category`, `proprietaryType`, `alternativeSignals`, `comparisonRows`, `analysisSections`, and `researchNotes`. Do not rely on generic fallback copy.
- Each detail page must include open alternative signals, a decision guide, side-by-side table, detailed research sections, specific research notes, and the bottom official-source link.
- `category` is the broad product class, for example `Hosted metadata viewers` or `Desktop catalog and map tools`.
- `proprietaryType` is the exact product shape, for example `Desktop photo catalog with Map module` or `Hosted geotagging editor`.
- `alternativeSignals` should contain 4-6 concise rows comparing our tool and the proprietary product. Required signal themes are source/openness, deployment/setup, pricing shape, and data control. Add license, self-hosting, GitHub/project-health, integrations, or support signals only when they are real and researched.
- `comparisonRows` should contain at least 6 concrete rows. Required row themes are alternative fit, source model, setup/deployment, feature parity, editing/export parity, data control, and migration path.
- `analysisSections` should contain 4-6 useful sections. Required section themes are open-source alternative fit, feature parity and limits, data/control/setup/pricing, where the proprietary tool still wins, and practical migration guidance.
- Do not falsely claim TextFaker or a tool is open source unless the public repository and license prove it. If not proven, describe the workflow as browser-based, open-source-powered, or built around open metadata/browser standards.
- If our tool is only open-source-powered or standards-based, say that clearly in the source/openness signal and in the analysis. Never imply self-hosting, public source, GitHub stars, or a license that does not exist.
- Write neutral, useful research notes. Explain when our web tool is enough because it works in the browser without installation, and when the proprietary tool may still fit broader workflows.
- Do not make the proprietary tool look bad without evidence. The page should make our focused browser workflow attractive by being specific about speed, setup, privacy model, and scope, while acknowledging where the proprietary product is genuinely stronger.
- Do not copy proprietary product wording. Summarize researched capabilities in original language and use official product/docs pages as primary sources when possible.

## Access And Payment

- Each tool gets one free anonymous successful use.
- After signup, each tool gets one additional free successful use for that user.
- A single lifetime payment unlocks unlimited use for all tools.
- Store usage per tool slug, not as one shared counter.
- Count only successful value-producing actions. For example, a photo GPS tool counts only when GPS coordinates are found; missing metadata and parse errors do not consume the free use.
- Reuse the shared access hook/dialogs for all gated tools.
- Payment copy must be generic: `Your free tool use is used. Upgrade to keep generating.`
- Paywall benefits must include `Unlimited tool uses`, `Pay once, no subscription`, and `[N] tools available unlimited`.
- The `[N] tools available unlimited` benefit must use the current tools counter and link to `/tools` in a new tab.

## Tool Images

- Every published tool must provide `previewImage` in the registry with `src`, `alt`, `width`, `height`, and `sourcePrompt`.
- Use a 1:1 image that shows a human naturally using the tool, seeing the result, or working in a relevant real-world scene.
- Avoid repetitive preview concepts. Do not make every tool a person typing at a computer; use domain-specific scenes such as maps, cameras, phones, print proofs, color charts, file cards, social layout boards, crop rulers, privacy labels, and before/after export cues.
- Keep the image compact in the hero: roughly the visual height of the title plus the two-sentence description.
- Put the image on the right on desktop; keep it below the text on narrow screens.
- Write alt text that is human-readable and SEO-relevant. Include the exact tool name and the visible use case, not keyword stuffing.
- Generate custom raster assets with `npm run tools:generate-images -- --slug [tool-slug]`; do not use the imagegen skill for automated tool assets.
- Regenerate every tool image with `npm run tools:generate-images -- --all --overwrite --max-parallel 5 --retries 3` when global visual direction changes.
- The command reads `~/.codex/auth.json` or `$CODEX_HOME/auth.json`, calls Codex image generation directly, and writes optimized WebP assets under `public/tools/`.
- Keep `--max-parallel` at or below 5. Default is 5.
- Keep `--retries` at 3 unless debugging a temporary service issue.
- If Codex image generation fails after all retries, the command must create and register a deterministic fallback WebP with the same dimensions and a source prompt that records the image API failure. Do not silently ship missing images.
- Comparison detail pages must have one 16:9 generated image per comparison.
- Open-source-alternative detail pages must have one 16:9 generated image per alternative.
- Tool pages may provide one optional generated `sampleResultImage` showing the expected output/result style.
- Use this generalized prompt pattern for tool preview images:

```text
Use case: photorealistic-natural
Asset type: compact square website tool preview image
Primary request: a realistic 1:1 photo of a person using [Tool Name] to [main user outcome]
Scene/backdrop: relevant real-world setting tied to the tool outcome
Subject: human hands/person using a phone, camera, printed proof, file card, map, layout board, or tool result; use a computer only when it is naturally part of the workflow
Style/medium: high-quality editorial lifestyle photography, natural, trustworthy
Composition/framing: square crop, tool/result visible, enough calm negative space, no oversized hero treatment
Lighting/mood: soft natural light, practical and useful
Color palette: neutral UI-friendly colors with restrained accents tied to the tool domain
Constraints: no logos, no watermark, no readable brand names, no fake exact UI text unless required
Avoid: dark mood, stock-photo exaggeration, distorted hands, gradients, decorative blobs, every image looking like a person typing at a computer
```

- Do not store the full generated PNG in the repo. The tool image command must optimize to WebP and discard temporary PNG files.
- Preferred preview asset format: WebP at about 800-1000px square, stripped metadata, quality around 80-86. This is sharp enough for Chrome, iOS/retina, Android, desktop web, PC, and Mac while staying small.
- Preferred detail asset format: 16:9 WebP around 1200x675, stripped metadata, quality around 80-86.
- Save optimized assets under `public/tools/[tool-slug]-preview.webp`.
- Save detail images under `public/tools/[tool-slug]/comparisons/`, `public/tools/[tool-slug]/open-source-alternatives/`, and `public/tools/[tool-slug]/sample-result-preview.webp`.
- Keep the original generated full-size asset outside the repo unless the user explicitly asks to keep it.

## Tool UI Requirements

- Prefer browser-local processing when possible, especially for files, images, privacy-sensitive data, and metadata.
- For text tools, put the primary textarea input at the top and keep file selection/drop zones lower on the page. Process text and files browser-locally when possible.
- Show clear idle, loading, success, empty/missing-data, error, and reset states.
- Explain missing data as a normal outcome when relevant.
- When a tool displays text or value results, provide one copy-icon button that copies all visible result text as labeled lines. Per-value copy buttons are allowed as extras, but they must not be the only copy path.
- Text analysis tools must provide a copy-all result button. Count only successful non-empty analysis as a use; empty, invalid, or too-large text/file input must not consume a use.
- For successful small text results, show the key value directly inside a green outlined success card with the copy icon in that card. For large or long result data, show a green success card that says the result is ready, keep the copy-all icon there, and render the full data below.
- For upload tools, keep accepted formats, helper copy, and tests aligned with parser capabilities. Mention broad containers only when the tool actually scans them, and state limits such as "when readable metadata is present" for metadata/GPS tools.
- Upload chooser sections must use the shared `ToolUploadDropZone` component. The whole non-interactive drop zone must open the file picker, drag and drop must work, and the upload card must keep a stable self-sized height instead of stretching to match a tall result column.
- Mark nested controls or result-preview interactions inside an upload zone with `data-upload-no-click` when clicking them should not open the file picker. Native buttons, inputs, links, labels, and role buttons are already ignored by the shared upload zone.
- Avoid adding server routes unless the tool truly requires server processing.
- Keep UI reusable and self-contained; route files should stay thin.

## Research Checklist

- Identify the main keyword users search for.
- Identify 2-4 related terms to use naturally in metadata and helper copy.
- For general-user media/content tools, collect real demand evidence before implementation: at least two public discussions, support threads, marketplace/community posts, or forum threads when available. Summarize the actual user problem in original wording in research notes; do not rely only on keyword tools or competitor pages.
- Prefer tools for practical image, video, audio, subtitle, document, print, social, creator, and content workflows when the audience is general users. Avoid developer-only, security-admin-only, or infrastructure-only ideas unless the requested tool explicitly targets that audience.
- Only add tools whose core logic can be verified deterministically without human visual taste judgment. Generated previews may exist, but the working tool must expose measurable outputs, validation messages, downloadable files, parsed metadata, sizes, counts, timestamps, or format conversions that automated tests can check.
- Check competing tools for common expectations, output formats, and terminology.
- Study comparison/alternative page patterns before implementing a new comparison family. Strong reusable patterns include grouped indexes, quick verdicts, comparison tables, best-for blocks, workflow analysis, and bottom-only official-source links.
- For open-source alternative pages, inspect at least one strong open-source alternative directory or comparison page and note which signals matter for the category: license, self-hosting, source availability, GitHub/project health, deployment, pricing, data ownership, feature parity, and migration effort.
- Check proprietary tools for open source alternative pages, including install requirements, pricing/subscription model, web/desktop scope, and whether the compared workflow is broader than our focused tool.
- Record the competitor type/category for each compared product so the index can group different classes of alternatives.
- For each comparison detail page, collect enough facts to fill concrete table rows and detailed sections without forcing the reader to click the competitor link.
- Use authoritative references where possible, such as official specs, platform docs, browser docs, or the library docs used by the implementation.
- Do not copy competitor text; summarize original, useful guidance.

## Implementation Checklist

- Add or update the registry entry.
- Add the client/server tool component as needed.
- Add the route through the shared `/tools/[slug]` mechanism.
- Add the tool to `/tools`.
- Add sitemap coverage.
- Add comparison route coverage when the tool has comparisons.
- Add open source alternative route coverage when the tool has open source alternatives.
- Add or update header/footer links only when navigation requirements change.
- Verify metadata starts with the tool name.
- Verify helper and external action links are nofollow.
- Verify competitor detail pages have only one outbound competitor link.
- Verify open source alternative detail pages have only one outbound proprietary-tool link.
- Verify successful-use counting matches the tool output, not just button clicks.
- Verify preview image dimensions, file size, alt text, and metadata integration for every published tool.
- Verify every comparison and open-source-alternative detail page has a registered, existing generated image.
- Run `npm run tools:verify`; when a local server is available, run `npm run tools:verify -- --base-url http://localhost:3002`.
- Run type/build checks and browser-test the core happy path plus at least one failure/empty state.
