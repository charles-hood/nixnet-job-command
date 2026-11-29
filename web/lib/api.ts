// Typed client for the Python backend (app/server.py). Same origin in production;
// proxied by next.config.ts in development.
import useSWR from "swr"

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

type Body = Record<string, unknown> | unknown[] | string

export async function api<T = unknown>(
  path: string,
  opts: Omit<RequestInit, "body"> & { body?: Body } = {}
): Promise<T> {
  const { body, headers, ...rest } = opts
  const r = await fetch(path, {
    ...rest,
    headers: { "content-type": "application/json", ...headers },
    body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
  })
  if (!r.ok) {
    const text = await r.text()
    let msg = text
    try {
      msg = JSON.parse(text).error ?? text
    } catch {}
    throw new ApiError(r.status, msg.slice(0, 200))
  }
  const ct = r.headers.get("content-type") ?? ""
  return (ct.includes("json") ? r.json() : r.text()) as Promise<T>
}

export const fetcher = <T>(path: string) => api<T>(path)

// Links from job data (agents, emails, imports) only open as web or mail links, never javascript: or data:.
export function safeUrl(u: unknown): string {
  const s = String(u ?? "").trim()
  return /^(https?:|mailto:)/i.test(s) ? s : "#"
}

export const STATUSES = [
  "To apply",
  "Applied",
  "Next steps",
  "Interview scheduled",
  "Offer",
  "Rejected",
  "Closed",
  "Withdrawn",
] as const
export type Status = (typeof STATUSES)[number]

// GET /api/stats. Also carries the display settings (app name, brand, logo) the old
// index.html got from server-side {{placeholders}}.
export interface Stats {
  total: number
  by_status: Record<Status, number>
  by_source: Record<string, number>
  per_day: Record<string, number>
  today: string
  app_name: string
  display_name: string
  legal_name: string
  first_name: string
  brand: string
  identity_vault: string
  assistant_name: string
  logo: string
  favicon: string
  default_resume: string
  resume_note: string
  timezone_label: string
  applied_today: number
  goal: number
  streak: number
  funnel: [string, number][]
  upcoming: { ref: string; company: string; at: string }[]
  [key: string]: unknown
}

export function useStats() {
  return useSWR<Stats>("/api/stats", fetcher)
}
