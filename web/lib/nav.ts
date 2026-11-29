export const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/progress", label: "Progress" },
  { href: "/queue", label: "Apply queue" },
  { href: "/stretch", label: "Stretch" },
  { href: "/jobs", label: "Jobs" },
  { href: "/answers", label: "Answers" },
  { href: "/referrals", label: "Referrals" },
  { href: "/identity", label: "1Password" },
  { href: "/feedback", label: "Feedback" },
  { href: "/limits", label: "Limits" },
  { href: "/data", label: "Data & API" },
] as const

// Old single-page links were #/queue, #/queue/J-001, #/job/J-001 and so on. Map them to the new paths.
export function legacyHashToPath(hash: string): string | null {
  const m = hash.match(/^#\/?(.*)$/)
  if (!m || !hash.startsWith("#/")) return null
  const [route, arg] = m[1].split("/")
  if (arg && (route === "job" || route === "queue" || route === "stretch"))
    return "/" + route + "?ref=" + encodeURIComponent(decodeURIComponent(arg))
  if (route === "") return "/"
  return NAV.some((n) => n.href === "/" + route) ? "/" + route : null
}
