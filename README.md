# TextFaker

TextFaker is a web app for creating realistic iPhone-style fake text message screenshots. Use it for fictional stories, app demos, classroom safety examples, scam-awareness lessons, landing pages, social posts, UX presentations, and UI mockups without exposing real private conversations.

The project also includes browser-based tools for common content-prep tasks: image conversion, metadata checks, QR codes, subtitle conversion, file validation, color extraction, and print or platform readiness checks.

Live site: [https://textfaker.com](https://textfaker.com)

## What You Can Do

- Create iPhone-style text message conversations.
- Customize the recipient name, avatar, carrier, time, device style, and message layout.
- Add sent and received messages with timestamps.
- Export conversations as high-quality PNG images.
- Use related browser tools for images, metadata, QR codes, subtitles, format conversion, and file checks.
- Run the project locally with SQLite, Prisma, Next.js, and React.

## Why This Exists

TextFaker is intended for mockups and fictional examples, not deception. It helps creators, educators, marketers, and product teams make safe message-style visuals without exposing real private conversations.

Common use cases:

- App store screenshots and product walkthroughs.
- Classroom examples about scams, safety, or communication.
- Fictional conversations for scripts, stories, and social posts.
- UI prototypes and marketing mockups.
- Quick browser-based file utilities for everyday image and metadata tasks.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Prisma
- SQLite

## Local Development

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Initialize the local SQLite schema:

```bash
npx prisma db push
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run the test suite:

```bash
npm test
```

## Environment

The app can run locally with the defaults in `.env.example`, but production features need real service credentials.

The production start command applies checked-in Prisma migrations before starting Next.js.

Common production variables:

```bash
DATABASE_URL="file:./prisma/dev.db"
AUTH_SECRET="change-me-to-a-long-random-secret"
POSTAL_API_URL="https://postal-api.example.com"
POSTAL_API_KEY="postal-server-api-key"
POSTAL_FROM_EMAIL="TextFaker <hello@textfaker.com>"
POSTAL_REPLY_TO_EMAIL="support@textfaker.com"
POSTAL_WEBHOOK_PUBLIC_KEY="base64-encoded-public-key"
EMAIL_AUDIENCE="textfaker"
EMAIL_PREFERENCES_URL="https://mail.textfaker.com"
EMAIL_SCHEDULER_SECRET="change-me-email-scheduler-secret"
STRIPE_SECRET_KEY="sk_live_or_test_key"
STRIPE_PRICE_ID="price_4_99_lifetime_access"
INDEXNOW_ENDPOINT_PASSWORD=""
```

Generate strong local secrets with:

```bash
openssl rand -hex 32
```

## Useful Scripts

```bash
npm run dev
npm run build
npm run lint
npm run types:check
npm test
npm run tools:verify
```

For a focused test:

```bash
npm exec tsx -- tests/run-all-tests.ts --only <test-id>
```

## Email Workflow

TextFaker uses Postal for lifecycle emails:

- A welcome email can be sent when a user registers.
- A 24-hour follow-up email can be queued in the database.
- Due planned emails can be processed through `POST /api/emails/process`.
- Signed delivery events are received at `POST /api/postal/webhook` and hard failures suppress future marketing sends.
- Marketing messages include branded preference and one-click unsubscribe links on `mail.textfaker.com`.

For production, configure a signed Postal webhook and set `POSTAL_WEBHOOK_PUBLIC_KEY`. The planned-email processor should be protected with `EMAIL_SCHEDULER_SECRET`.

### Manual marketing campaigns

Run a dry check inside the Coolify application container before every campaign:

```bash
npm run email:marketing -- --all --campaign-id product-update-2026-08 --subject "A small TextFaker update" --text-base64 "$(printf %s 'Email body' | base64)" --dry-run
```

After reviewing the recipient count and content, replace `--dry-run` with
`--confirm-send`. Each subscribed contact gets personal preference and
one-click unsubscribe URLs. The campaign ID makes retries idempotent, and the
script synchronizes registered users into the local audience before selecting
recipients while preserving existing unsubscribes and suppressions. The default
pacing is one message every 10 seconds with at most 100 recipients per run.
Use `--batch-size` for smaller resumable batches and a fixed
`--user-created-before` ISO timestamp for a scheduled campaign so accounts
created after campaign approval are not added to that old campaign. Reusing the
same campaign ID automatically skips prior successful or in-progress sends.
Configure `MARKETING_SEND_DELAY_MS` and `MARKETING_MAX_RECIPIENTS_PER_RUN` deliberately
if a different limit is required.

For an approved built-in campaign, `--template product-update-2026-08` replaces
the subject, body, and matching campaign ID arguments. This keeps Coolify
scheduled-task commands below its command-length limit.

## Tool Pages

Tool data lives under `src/lib/tool-data`, and tool behavior should follow [docs/TOOLS.md](docs/TOOLS.md).

After changing `/tools` content or behavior, run:

```bash
npm run tools:verify
```

If a local server is running, also verify rendered pages:

```bash
npm run tools:verify -- --base-url http://localhost:3002
```

## IndexNow

The protected endpoint is:

```text
POST /api/indexnow
```

Submit all sitemap URLs:

```bash
npm run indexnow:submit:all
```

Submit selected pages:

```bash
npm run indexnow:submit -- /tools/gps-coordinates-from-photo /tools
```

## Responsible Use

Use TextFaker for fictional, educational, parody, testing, and design purposes. Do not use generated screenshots to impersonate real people, fabricate evidence, harass others, or misrepresent private conversations as authentic.
