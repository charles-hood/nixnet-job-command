import { readFileSync } from "node:fs"
import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER } from "next/constants"

// The Python server (app/server.py) serves the built pages and owns the API.
// `make web-build` runs `next build` (a static export to out/) and copies it into app/static,
// which is committed, so running the app never needs Node.
//
// Rewrites are not allowed with `output: "export"`, so the dev server gets the backend proxy
// and builds get the export. Start the backend with `make dev-api`, which sets
// NJC_DEV_ORIGINS so its cross-site write check accepts the dev server's Origin.
const BACKEND = process.env.NJC_BACKEND ?? "http://127.0.0.1:8742"

// Served by the backend, not by this app.
const PROXIED = ["/api/:path*", "/shots/:path*"]

// A fixed build id (the app version) keeps the export reproducible, so CI can check that the
// committed app/static matches a fresh build.
const VERSION = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version as string

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      async rewrites() {
        return PROXIED.map((source) => ({ source, destination: BACKEND + source }))
      },
    }
  }
  return {
    output: "export",
    images: { unoptimized: true },
    generateBuildId: async () => "v" + VERSION,
  }
}
