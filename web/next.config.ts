import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER } from "next/constants"

// The Python server (app/server.py) serves the built pages and owns the API.
// `next build` writes a static export to out/; `make web-build` copies it into app/static.
// Rewrites are not allowed with `output: "export"`, so the dev server gets the /api proxy
// and builds get the export. Start the backend with NJC_DEV_ORIGINS=http://localhost:3000
// so its cross-site write check accepts the dev server's Origin.
const BACKEND = process.env.NJC_BACKEND ?? "http://127.0.0.1:8742"

// Served by the backend, not by this app: the API, screenshots, branding files.
const PROXIED = ["/api/:path*", "/shots/:path*", "/logo.svg", "/favicon.svg", "/favicon-32.png", "/manifest.webmanifest"]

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
  }
}
