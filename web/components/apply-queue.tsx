"use client"

// The apply queue and the Stretch queue: one role at a time, its answers ready to paste.
// /queue?ref=J-001 (or /stretch?ref=…) picks the role; without a ref the first one shows.
import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

import { AnswerCard } from "@/components/answer-card"
import { NlaButton, PolicyBanners, SkipCompanyButton, StretchMoveButton } from "@/components/company-actions"
import { CopyButton, JobBadges, JobLink, Ref, StatusBadge } from "@/components/job-bits"
import {
  confirmDuplicates,
  CustomAnswersCard,
  DueCallout,
  DuplicateBanner,
  StretchReason,
  WhoToContact,
} from "@/components/job-sections"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { api, display, refreshAll, safeUrl, useJob, useJobs, usePolicy, useStats } from "@/lib/api"
import { isPaused, jobHref, jobMatches, outsideMatches, stretchApplyQueue, toApplyQueue } from "@/lib/jobs"
import type { Job, JobDetail } from "@/lib/types"

// Each queue keeps its search while you move around the app, like the original UI.
const queries = { queue: "", stretch: "" }

function OutsideMatches({ jobs, q, inList, stretch }: { jobs: Job[]; q: string; inList: Job[]; stretch: boolean }) {
  const router = useRouter()
  const L = outsideMatches(jobs, q, inList)
  if (!L.length) return null
  return (
    <Card size="sm" className="mb-3">
      <CardHeader>
        <CardTitle>
          Also tracked, not in the {stretch ? "stretch" : "apply"} queue ({L.length})
        </CardTitle>
        <CardDescription>
          The queue only lists roles still to apply. These already left it (applied, closed, paused or in the other queue).
        </CardDescription>
        <CardAction>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              localStorage.setItem("jobsFilter", JSON.stringify({ q }))
              router.push("/jobs")
            }}
          >
            Open all in Jobs
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5 text-sm">
        {L.slice(0, 12).map((j) => (
          <div key={j.ref} className="flex flex-wrap items-center gap-2">
            <Ref>{j.ref}</Ref>
            <StatusBadge status={j.status} />
            <JobLink job={j} />
            {j.date_applied && <span className="ml-auto text-muted-foreground">applied {j.date_applied}</span>}
          </div>
        ))}
        {L.length > 12 && <div className="text-muted-foreground">+{L.length - 12} more in Jobs</div>}
      </CardContent>
    </Card>
  )
}

function QueueJob({
  job,
  position,
  total,
  filteredFrom,
  stretch,
  go,
  markApplied,
}: {
  job: JobDetail
  position: number
  total: number
  filteredFrom: number | null
  stretch: boolean
  go: (d: number) => void
  markApplied: () => void
}) {
  const { data: stats } = useStats()
  const { data: policy } = usePolicy()
  const d = display(stats)
  const answers = job.answers ?? []
  const applyUrl = safeUrl(job.apply_url || job.posting_url)

  // Keys: o open · a applied · s or → next · ← previous. Ignored while typing or in a dialog.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || document.querySelector("[role=dialog],[role=alertdialog]")) return
      if (e.key === "o" && applyUrl !== "#") window.open(applyUrl, "_blank", "noopener")
      else if (e.key === "a") markApplied()
      else if (e.key === "s" || e.key === "ArrowRight") go(1)
      else if (e.key === "ArrowLeft") go(-1)
      else return
      e.preventDefault()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [applyUrl, go, markApplied])

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>
          {stretch ? "Stretch queue" : "Apply queue"} · {position} of {total}
          {filteredFrom !== null ? ` matches (${filteredFrom} total)` : ""}
        </span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          Keys: <Kbd>o</Kbd> open · <Kbd>a</Kbd> applied · <Kbd>s</Kbd> skip · <Kbd>←</Kbd>
          <Kbd>→</Kbd>
        </span>
      </div>
      <Progress
        value={Math.min(100, ((stats?.applied_today ?? 0) / Math.max(1, stats?.goal ?? 1)) * 100)}
        aria-label="Applied today vs. goal"
      />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Ref>{job.ref}</Ref>
                <JobBadges job={job} paused={isPaused(policy, job.company)} />
              </div>
              <h1 id="pageTop" tabIndex={-1} className="text-3xl font-extrabold tracking-tight">
                {job.company}
              </h1>
              <div className="text-lg">{job.role}</div>
              <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                <span>{job.comp || "Pay not posted"}</span>
                <span>{job.location}</span>
                <span>Fit {job.fit_score ?? "?"}</span>
                <span>{job.source}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="lg">
                <a href={applyUrl} target="_blank" rel="noopener noreferrer">
                  Open application ↗
                </a>
              </Button>
              <SkipCompanyButton company={job.company} size="lg" />
              <StretchMoveButton job={job} size="lg" />
            </div>
          </div>
          <DueCallout job={job} />
          <StretchReason job={job} />
          {job.fit_notes && <p>{job.fit_notes}</p>}
          <ol className="flex list-decimal flex-col gap-1.5 pl-5">
            <li>
              Open the application.{" "}
              {job.ats && (
                <>
                  It&apos;s on <b>{job.ats}</b>.
                </>
              )}
            </li>
            <li>
              <span className="inline-flex flex-wrap items-center gap-2">
                1Password: fill with Identity <b>{job.onepassword_identity || d.legalName}</b>
                <CopyButton text={job.onepassword_identity || d.legalName} label="Copy" />
              </span>
            </li>
            <li>
              Upload <b>{job.resume_version || d.defaultResume}</b>
              {job.cover_letter && (
                <>
                  {" "}
                  and <b>{job.cover_letter}</b>
                </>
              )}
              .
            </li>
            <li>Copy each answer below into the form.</li>
            <li>
              Submit, paste the confirmation screenshot on the job page, then press <b>Mark applied</b>.
            </li>
          </ol>
        </CardContent>
      </Card>

      <DuplicateBanner job={job} />
      <WhoToContact job={job} />
      <CustomAnswersCard job={job} />
      {!!answers.length && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Answers</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {answers.map((a, i) => (
              <AnswerCard key={i} question={a.q} answer={a.a} needsReview={!!a.needs_review} />
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => go(-1)}>
          ← Previous
        </Button>
        <Button variant="outline" className="text-warning" onClick={() => go(1)}>
          Skip for now
        </Button>
        <SkipCompanyButton company={job.company} variant="warning" />
        <NlaButton job={job} />
        <Button asChild variant="outline">
          <Link href={jobHref(job.ref)}>Full job page</Link>
        </Button>
        <Button size="lg" className="ml-auto" onClick={markApplied}>
          Mark applied ✓
        </Button>
      </div>
    </div>
  )
}

function Queue({ stretch }: { stretch: boolean }) {
  const router = useRouter()
  const refArg = useSearchParams().get("ref")
  const { data: jobs } = useJobs()
  const { data: policy } = usePolicy()
  const { data: stats } = useStats()
  const mode = stretch ? "stretch" : "queue"
  const base = "/" + mode
  const [q, setQState] = React.useState(queries[mode])
  const setQ = (v: string) => {
    queries[mode] = v
    setQState(v)
  }

  const all = jobs ? (stretch ? stretchApplyQueue(jobs) : toApplyQueue(jobs, policy)) : []
  const Q = all.filter((j) => jobMatches(j, q))
  const idx = Math.max(0, Q.findIndex((j) => j.ref === refArg))
  const current = Q[idx]
  const { data: job } = useJob(current?.ref ?? null)

  const go = React.useCallback(
    (d: number) => {
      if (!Q.length) return
      const n = Q[(idx + d + Q.length) % Q.length]
      router.push(base + "?ref=" + encodeURIComponent(n.ref))
    },
    [Q, idx, base, router]
  )

  const markApplied = React.useCallback(async () => {
    if (!current || !jobs) return
    if (!(await confirmDuplicates(current, jobs))) return
    await api("/api/jobs/" + encodeURIComponent(current.ref), { method: "PATCH", body: { status: "Applied" } })
    toast("Applied ✓ " + current.company)
    // Like the original UI: go to the top of the queue (the best remaining role); when the queue is
    // now empty, go to the dashboard.
    await refreshAll()
    const fresh = await api<Job[]>("/api/jobs", { quiet: true }).catch(() => jobs)
    const rest = (stretch ? stretchApplyQueue(fresh) : toApplyQueue(fresh, policy)).filter(
      (x) => x.ref !== current.ref && jobMatches(x, q)
    )
    const next = rest[0]
    router.push(next ? base + "?ref=" + encodeURIComponent(next.ref) : "/")
  }, [current, jobs, stretch, policy, q, base, router])

  const pausedN = stats?.paused_to_apply ?? policy?.paused_to_apply ?? 0
  const stretchN = stats?.stretch_to_apply ?? 0
  const count = `${q ? `${Q.length} of ${all.length}` : all.length} ${stretch ? "stretch" : "in queue"}${
    !stretch && pausedN ? ` · ${pausedN} paused` : ""
  }${!stretch && stretchN ? ` · ${stretchN} stretch` : ""}`

  const searchBar = (
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <Input
        type="search"
        aria-label={stretch ? "Search stretch roles" : "Search the apply queue"}
        placeholder={stretch ? "Search stretch roles…" : "Search the apply queue…"}
        className="h-10 min-w-64 flex-1 text-base"
        autoComplete="off"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), setQ(""))}
      />
      {jobs && <span className="text-sm text-muted-foreground">{count}</span>}
    </div>
  )

  if (!jobs) return <Skeleton className="h-96 w-full" />

  let body: React.ReactNode
  if (!all.length || !Q.length) {
    const title = !all.length
      ? stretch
        ? "No stretch roles"
        : pausedN
          ? "Queue paused"
          : "Queue cleared 🎉"
      : `No matches in the ${stretch ? "stretch" : "apply"} queue`
    const desc = !all.length
      ? stretch
        ? "No To apply roles are in Stretch. Weak-fit roles land here so you can still apply, and you can move any role between Stretch and the main queue from its job page."
        : pausedN
          ? `${pausedN} To apply role${pausedN === 1 ? " is" : "s are"} paused by a company skip or apply limit. They are not closed and will return to the queue when the skip or limit lifts.`
          : "Every tracked role is applied or closed. Add a new role when you are ready for fresh leads."
      : "Press Esc to clear the search."
    body = (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              <h1 id="pageTop" tabIndex={-1} className="text-xl font-bold">
                {title}
              </h1>
            </EmptyTitle>
            <EmptyDescription>{desc}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </Card>
    )
  } else if (!job || job.ref !== current.ref) {
    body = <Skeleton className="h-96 w-full" />
  } else {
    body = (
      <QueueJob
        job={job}
        position={idx + 1}
        total={Q.length}
        filteredFrom={q ? all.length : null}
        stretch={stretch}
        go={go}
        markApplied={markApplied}
      />
    )
  }

  return (
    <>
      {searchBar}
      <OutsideMatches jobs={jobs} q={q} inList={all} stretch={stretch} />
      <PolicyBanners />
      {body}
    </>
  )
}

export function ApplyQueue({ stretch = false }: { stretch?: boolean }) {
  return (
    <React.Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Queue stretch={stretch} />
    </React.Suspense>
  )
}
