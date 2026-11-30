"use client"

// Add a role by hand. One form, used in the "add job" dialog (command bar, Today, empty queues) and
// on the Data page. Pasting a link fills in what it can: the ATS and, for most boards, the company.
import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api, refreshAll } from "@/lib/api"
import { jobHref } from "@/lib/jobs"

export interface JobDraft {
  company?: string
  role?: string
  url?: string
  source?: string
  comp?: string
  location?: string
}

const FIELDS = [
  ["url", "Link to the posting", "https://…"],
  ["company", "Company", ""],
  ["role", "Role", ""],
  ["source", "Where you found it", "LinkedIn, a referral, a job board…"],
  ["comp", "Pay", "optional"],
  ["location", "Location", "optional"],
] as const

const ATS: [RegExp, string][] = [
  [/greenhouse\.io$/, "greenhouse"],
  [/lever\.co$/, "lever"],
  [/ashbyhq\.com$/, "ashby"],
  [/workable\.com$/, "workable"],
  [/myworkdayjobs\.com$/, "workday"],
  [/smartrecruiters\.com$/, "smartrecruiters"],
  [/linkedin\.com$/, "linkedin"],
]

export function looksLikeUrl(s: string) {
  return /^https?:\/\/\S+\.\S+/i.test(s.trim())
}

const titleCase = (s: string) =>
  s
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()

// Best guess from a job link. Boards put the company in the first path segment
// (boards.greenhouse.io/acme, jobs.lever.co/acme, jobs.ashbyhq.com/acme); otherwise use the host.
export function draftFromUrl(raw: string): JobDraft & { ats?: string } {
  try {
    const u = new URL(raw.trim())
    const host = u.hostname.replace(/^www\./, "")
    const ats = ATS.find(([re]) => re.test(host))?.[1]
    const seg = u.pathname.split("/").filter(Boolean)[0]
    let company: string | undefined
    if (ats && ats !== "linkedin" && ats !== "workday" && seg) company = titleCase(seg)
    else if (ats === "workday") company = titleCase(host.split(".")[0])
    else if (!ats) company = titleCase(host.replace(/^(jobs|careers|apply)\./, "").split(".")[0])
    return { url: u.toString(), company, ats, source: ats === "linkedin" ? "LinkedIn" : undefined }
  } catch {
    return { url: raw }
  }
}

export function AddJobForm({ initial, onDone, autoFocus }: { initial?: JobDraft; onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter()
  const [f, setF] = React.useState<Record<string, string>>(() => ({ ...(initial as Record<string, string>) }))
  const [busy, setBusy] = React.useState(false)

  const onUrl = (v: string) => {
    const next: Record<string, string> = { ...f, url: v }
    if (looksLikeUrl(v)) {
      const d: JobDraft = draftFromUrl(v)
      if (!f.company && d.company) next.company = d.company
      if (!f.source && d.source) next.source = d.source
    }
    setF(next)
  }

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.company?.trim() || !f.role?.trim()) return toast("Company and role please")
    setBusy(true)
    try {
      const source = f.source?.trim() || "Added by hand"
      const ats = f.url ? draftFromUrl(f.url).ats : undefined
      const j = await api<{ ref: string }>("/api/jobs", {
        method: "POST",
        body: {
          company: f.company.trim(),
          role: f.role.trim(),
          apply_url: f.url ?? "",
          posting_url: f.url ?? "",
          ...(ats && ats !== "linkedin" ? { ats } : {}),
          source,
          source_group: source,
          comp: f.comp ?? "",
          location: f.location ?? "",
          referral_date: new Date().toLocaleDateString("en-CA"),
          queue_rank: 900,
        },
      })
      toast(`Added ${j.ref} · ${f.company}`)
      await refreshAll()
      onDone?.()
      router.push(jobHref(j.ref))
    } catch {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={add} className="flex flex-col gap-4">
      <FieldGroup className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([k, label, ph], i) => (
          <Field key={k} className={k === "url" ? "sm:col-span-2" : undefined}>
            <FieldLabel htmlFor={"nj-" + k}>{label}</FieldLabel>
            <Input
              id={"nj-" + k}
              placeholder={ph}
              autoFocus={autoFocus && (initial?.url ? k === "role" : i === 0)}
              className={k === "url" ? "font-mono text-[13px]" : undefined}
              value={f[k] ?? ""}
              onChange={(e) => (k === "url" ? onUrl(e.target.value) : setF({ ...f, [k]: e.target.value }))}
            />
          </Field>
        ))}
      </FieldGroup>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          Add to queue
        </Button>
        <span className="text-xs text-muted-foreground">It goes into the apply queue. You can move it to Stretch later.</span>
      </div>
    </form>
  )
}

/* ---------- one dialog for the whole app ---------- */
let openFn: ((d?: JobDraft) => void) | null = null
export function openAddJob(draft?: JobDraft) {
  openFn?.(draft)
}

export function AddJobHost() {
  const [draft, setDraft] = React.useState<JobDraft | null>(null)
  const [n, setN] = React.useState(0)
  React.useEffect(() => {
    openFn = (d) => {
      setDraft(d ?? {})
      setN((x) => x + 1) // fresh form each time
    }
    return () => {
      openFn = null
    }
  }, [])
  return (
    <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Add a role</DialogTitle>
          <DialogDescription>Paste the link first: the company is filled in for most job boards.</DialogDescription>
        </DialogHeader>
        {draft && <AddJobForm key={n} initial={draft} autoFocus onDone={() => setDraft(null)} />}
      </DialogContent>
    </Dialog>
  )
}
