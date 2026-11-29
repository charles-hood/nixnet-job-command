# web: the new front end (in progress)

A Next.js app (TypeScript, Tailwind, shadcn/ui) that will replace the original UI in
`app/static/`. It is exported as static HTML and served by the Python server, so running
NixNet Job Command still needs only Python. Node is needed only to work on the UI.

Status: phase 1 of the conversion. The shell, theme and routes exist; each page is a
placeholder until it is ported. The original UI stays the one users get.

## Develop

```sh
make web-install   # once: npm ci in web/
make dev-api       # terminal 1: the Python backend on :8742, accepting writes from :3000
make web-dev       # terminal 2: Next.js on http://localhost:3000, proxying /api to :8742
```

`make dev-api` uses your normal config and database. To work on a throwaway copy, point
`NJC_DATA` at an empty folder and `NJC_SEED` at `seed/example_seed.json`.

## Build and preview

```sh
make web-build     # static export to web/out
make web-preview   # build, then serve web/out from the Python server over the original UI
```

## Notes

- **No server features.** The build is `output: "export"`: no route handlers, server actions,
  rewrites or middleware. All data comes from the Python API in the browser (`lib/api.ts`, SWR).
- **Pages that need a runtime id use a query string**, e.g. `/job?ref=J-001`, because static
  export can't pre-build `/job/[ref]` for refs that only exist in the database.
- **Branding is runtime data.** App name, brand and logo come from `/api/stats`, not from the build.
- **Keep the XSS rules.** Never use `dangerouslySetInnerHTML`; pass links from job data through `safeUrl()`.
- Old `#/queue` and `#/job/J-001` links redirect to the new paths (`lib/nav.ts`).
