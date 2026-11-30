"use client"

// First-run checklist. Shown at the top of Today until every step is done or it is hidden, and
// always on the Settings page. Each step knows when it is done from real data, not from clicks,
// except the goal and identity steps, which have nothing else to go on.
import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"

import { openAddJob } from "@/components/add-job"
import { CopyButton } from "@/components/job-bits"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api, refreshAll, useJobs, useSettings, useStats } from "@/lib/api"
import { cn } from "@/lib/utils"

const isExample = (source?: string | null) => ["example", "example seed"].includes(String(source ?? "").trim().toLowerCase())

function GoalStep({ goal }: { goal: number }) {
  const [v, setV] = React.useState(String(goal))
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const n = +v
        if (!n || n < 1) return toast("Set a goal of at least 1")
        await api("/api/settings", { method: "POST", body: { daily_goal: n, setup_goal: true } })
        toast("Goal saved")
        await refreshAll()
      }}
    >
      <label htmlFor="setup-goal" className="sr-only">
        Applications per day
      </label>
      <Input id="setup-goal" type="number" min={1} max={60} className="w-20 font-mono" value={v} onChange={(e) => setV(e.target.value)} />
      <span className="text-sm text-muted-foreground">a day</span>
      <Button type="submit" size="sm">
        Save
      </Button>
    </form>
  )
}

export function useSetup() {
  const { data: stats } = useStats()
  const { data: settings } = useSettings()
  const { data: jobs } = useJobs()
  if (!stats || !settings || !jobs) return null
  const s = stats.setup ?? { example_profile: false, example_jobs: 0, real_jobs: stats.total, real_applied: stats.applied_all_time ?? 0 }
  const openExamples = jobs.filter((j) => isExample(j.source) && !["Closed", "Withdrawn", "Rejected"].includes(j.status))
  const steps = [
    { id: "profile", done: !s.example_profile },
    // Someone who has already applied to a real role through the app has a goal and an identity in use;
    // these two flags only exist since 0.5.0, so don't ask long-time users to redo them.
    { id: "goal", done: !!settings.setup_goal || s.real_applied > 0 },
    { id: "identity", done: !!settings.setup_identity || s.real_applied > 0 },
    { id: "add", done: s.real_jobs > 0 },
    { id: "examples", done: openExamples.length === 0 },
    { id: "apply", done: s.real_applied > 0 },
  ]
  const done = steps.filter((x) => x.done).length
  return { s, stats, settings, openExamples, steps, done, total: steps.length, complete: done === steps.length }
}

export function SetupChecklist({ where }: { where: "today" | "settings" }) {
  const st = useSetup()
  const [busy, setBusy] = React.useState(false)
  if (!st) return null
  if (where === "today" && (st.complete || st.settings.setup_dismissed)) return null
  const { steps, openExamples, stats } = st
  const isDone = (id: string) => steps.find((x) => x.id === id)!.done
  const current = steps.find((x) => !x.done)?.id

  const archiveExamples = async () => {
    setBusy(true)
    try {
      for (const j of openExamples)
        await api("/api/jobs/" + encodeURIComponent(j.ref), { method: "PATCH", body: { status: "Closed", closed_reason: "Example role" } })
      toast(`Archived ${openExamples.length} example role${openExamples.length === 1 ? "" : "s"}`)
      await refreshAll()
    } finally {
      setBusy(false)
    }
  }

  const rows: { id: string; title: string; body: React.ReactNode; action?: React.ReactNode }[] = [
    {
      id: "profile",
      title: "Make it yours",
      body: (
        <>
          You&apos;re on the example profile (that&apos;s why it says {stats.display_name || "Alex"}). Copy it, put in your name,
          work history and proof points, then restart the app. Answers are drafted from this file.
        </>
      ),
      action: (
        <span className="flex items-center gap-2">
          <code className="min-w-0 rounded bg-muted px-2 py-1 font-mono text-xs break-all">cp profile.example.json profile.json</code>
          <CopyButton text="cp profile.example.json profile.json" label="copy" />
        </span>
      ),
    },
    {
      id: "goal",
      title: "Pick a daily goal",
      body:
        where === "settings"
          ? "How many applications a day feels doable. Set it in Daily goal below; the meter in the top bar tracks it."
          : "How many applications a day feels doable. The meter in the top bar tracks it.",
      // Settings has its own Daily goal card, so the setter appears only on Today.
      action: where === "settings" ? undefined : <GoalStep goal={stats.goal} />,
    },
    {
      id: "identity",
      title: "Check your 1Password identity",
      body: "One click fills name, email, phone and links on most forms. Make sure the fields match your profile.",
      action: (
        <Button asChild size="sm" variant="outline">
          <Link href="/identity" onClick={() => api("/api/settings", { method: "POST", body: { setup_identity: true }, quiet: true }).then(refreshAll)}>
            Review identity →
          </Link>
        </Button>
      ),
    },
    {
      id: "add",
      title: "Add your first real role",
      body: (
        <>
          Paste a job link anywhere in the app, press <kbd className="rounded border border-input px-1 font-mono text-[11px]">⌘K</kbd>, or let
          your agents post to <code className="font-mono text-xs text-mint">POST /api/jobs</code>.
        </>
      ),
      action: (
        <Button size="sm" onClick={() => openAddJob()}>
          Add a role
        </Button>
      ),
    },
    {
      id: "examples",
      title: "Clear out the example roles",
      body:
        openExamples.length > 0
          ? `${openExamples.length} example role${openExamples.length === 1 ? " is" : "s are"} still in your queue. Archiving closes them; nothing is deleted.`
          : "No example roles left in the queue.",
      action:
        openExamples.length > 0 ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={archiveExamples}>
            Archive examples
          </Button>
        ) : undefined,
    },
    {
      id: "apply",
      title: "Run your first apply session",
      body: "Open the queue: one role at a time, answers ready to copy, and you press submit on the real form.",
      action: (
        <Button asChild size="sm">
          <Link href="/queue">Start session →</Link>
        </Button>
      ),
    },
  ]

  return (
    <section aria-labelledby="setup-title" className="overflow-hidden rounded-xl border border-mint/30 bg-card">
      <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
        <span className="size-2 rounded-full bg-mint shadow-[0_0_10px_var(--mint)]" aria-hidden="true" />
        <h2 id="setup-title" className="font-mono text-sm font-semibold text-mint">
          setup
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {st.done} of {st.total} done ·{" "}
          <span aria-hidden="true">
            {steps.map((x, i) => (
              <span key={i} className={x.done ? "text-mint" : "text-input"}>
                ■
              </span>
            ))}
          </span>
        </span>
        {where === "today" ? (
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto text-muted-foreground"
            onClick={async () => {
              await api("/api/settings", { method: "POST", body: { setup_dismissed: true } })
              toast("Hidden. It stays in Settings.")
              await refreshAll()
            }}
          >
            Hide
          </Button>
        ) : (
          st.settings.setup_dismissed &&
          !st.complete && (
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto text-muted-foreground"
              onClick={async () => {
                await api("/api/settings", { method: "POST", body: { setup_dismissed: false } })
                await refreshAll()
              }}
            >
              Show on Today
            </Button>
          )
        )}
      </div>
      <ol className="divide-y">
        {rows.map((r) => {
          const done = isDone(r.id)
          const on = r.id === current
          return (
            <li key={r.id} className={cn("grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-2 gap-y-2.5 px-5 py-3.5 md:grid-cols-[2rem_minmax(0,1fr)_auto] md:gap-x-4", on && "bg-accent/40")}>
              <span className={cn("pt-0.5 font-mono text-sm", done ? "text-mint" : on ? "text-foreground" : "text-muted-foreground")} aria-hidden="true">
                {done ? "[✓]" : on ? "[▸]" : "[ ]"}
              </span>
              <div className="min-w-0">
                <p className={cn("font-medium", done && "text-muted-foreground line-through decoration-input")}>
                  {r.title}
                  <span className="sr-only">{done ? " (done)" : ""}</span>
                </p>
                {(on || where === "settings") && !done && <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>}
              </div>
              {!done && (on || where === "settings") && r.action && <div className="col-start-2 flex min-w-0 flex-wrap items-center md:col-start-3">{r.action}</div>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
