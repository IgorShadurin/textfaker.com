# Node.js security baseline and Coolify

Use Node **24.22.1** (24.x LTS), including for production builds and runtime.
The Dockerfile pins `node:24.22.1-bookworm-slim`; `.nvmrc` pins local development.
`npm run runtime:check` and lifecycle checks reject vulnerable Node versions.
Raise the Docker tag, `.nvmrc`, package engines, runtime guard and test together
for subsequent security updates. Always rebuild and redeploy; restarting the
old image does not update Node. See the [official advisory](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases).

Coolify uses the **Dockerfile** build pack and `/Dockerfile`. Keep existing
runtime environment variables, domains, persistent storage and scheduled tasks.
Build with development dependencies because Prisma CLI and tsx are used by
runtime migrations and scheduled jobs. Do not bake `.env` files or SQLite data
into the image. Back up SQLite using its online backup API before deployment.

After dependency changes run `npm ci --dry-run`,
`npm ci --dry-run --os=linux --cpu=x64`, `npm audit`, `npm run types:check`,
`npm run lint`, `npm test` and `npm run build`. Deploy through Coolify, then
verify `node --version` inside the replacement container, HTTP responses,
volume source/destination and successful database access. Never invoke email
or Telegram jobs manually just to test deployment.

Runtime/dependency patching does not establish whether secrets were exposed.
Review Stripe activity and rotate potentially exposed API keys after securing
all consumers, using the Stripe Dashboard and secret configuration rather than
committing or sharing secret values.

## TextFaker storage and port

The application listens on **3990**. Preserve the existing host directory
`/data/coolify/applications/ga0yrfhk17l88n2061undxs4` mounted at `/app/data`.
It contains the production SQLite database. Register this bind mount in
Coolify persistent storage before deploying: the old running container had
this mount, but its application record did not. A Dockerfile alone cannot
preserve an unregistered production mount. The image retains the existing
root runtime user to preserve access to the current host-owned files.
