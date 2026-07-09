# Agent Notes

- For all `/tools` additions or changes, follow [docs/TOOLS.md](docs/TOOLS.md).
- For all `/tools` additions or changes, run `npm run tools:verify` before committing; if a local server is available, also run `npm run tools:verify -- --base-url http://localhost:3002`.
- Run the full project test suite with `npm test`; run focused tests with `npm exec tsx -- tests/run-all-tests.ts --only <test-id>`.
- After completing a coherent code or content change, commit it with a Conventional Commit message such as `feat: add indexnow submission` or `fix: handle missing gps metadata`.

## IndexNow

- Protected endpoint: `POST /api/indexnow`.
- Required secret env: `INDEXNOW_ENDPOINT_PASSWORD` or `INDEXNOW_SUBMIT_SECRET`.
- Submit every sitemap URL:

```bash
npm run indexnow:submit:all
```

- Submit selected pages only:

```bash
npm run indexnow:submit -- /tools/gps-coordinates-from-photo /tools
```

- After a production push that changes public SEO pages, run the all-submit command after deployment is live; for narrow page additions, submit only the changed URL(s).
