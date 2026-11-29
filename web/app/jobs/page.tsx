"use client"

import * as React from "react"
import { Suspense } from "react"
import { browser } from "react-dom"
import Link from "next/link"
import { PlusIcon } from "lucide-react"

import { PageHeader } from "@/components/app-shell"
import { NlaButton } from "@/components/company-actions"
import { JobBadges, Ref, StatusBadge } from "@/components/job-bits"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { safeUrl, STATUSES, useJobs, usePolicy } from "@/lib/api"
import { isPaused, isStretch, jobHref, jobMatches } from "@/lib/jobs"
import type { Job } from "@/lib/types"

const ALL = "__all"
const SORTS = [
  ["rank", "Sort: apply order"],
  ["fit", "Fit score"],
  ["company", "Company"],
  ["comp", "Top of pay range"],
  ["updated", "Recently updated"],
] as const

// Only the search text and sort order are remembered. The status, fit, source and tier filters always
// start at "All", so a filter left over from an earlier visit can never hide a role you are looking for.
// The queue's "Open all in Jobs" writes the same key.
const STORE = "jobsFilter"
function loadSaved() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE) || "{}")
    return { q: String(o.q || ""), sort: String(o.sort || "rank") }
  } catch {
    return { q: "", sort: "rank" }
  }
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: readonly (readonly [string, string])[]
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full sm:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function JobRow({ job, paused }: { job: Job; paused: boolean }) {
  const toApply = job.status === "To apply"
  return (
    <div className="grid grid-cols-[64px_1fr] items-center gap-x-3.5 gap-y-2 border-b px-4 py-3 last:border-b-0 hover:bg-accent/40 md:grid-cols-[64px_1fr_auto]">
      <Ref>{job.ref}</Ref>
      <div className="min-w-0">
        <Link href={jobHref(job.ref)} className="font-bold text-success hover:underline">
          {job.company} · {job.role}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
          <StatusBadge status={job.status} />
          <JobBadges job={job} paused={paused && toApply} />
          <span>Fit {job.fit_score ?? "?"}</span>
          <span>{job.comp || "Pay not posted"}</span>
          <span>
            {job.location}
            {job.remote ? " · " + job.remote : ""}
          </span>
          <span>{job.source}</span>
          {!!job.n_questions && <span>{job.n_questions} form questions</span>}
        </div>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-2 md:col-start-3 md:justify-end">
        <Button asChild size="sm" variant={toApply ? "default" : "outline"}>
          <a href={safeUrl(job.apply_url || job.posting_url)} target="_blank" rel="noopener noreferrer">
            {toApply ? "Apply ↗" : "Posting ↗"}
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href={jobHref(job.ref)}>Open</Link>
        </Button>
        <NlaButton job={job} size="sm" />
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <JobsPage />
    </Suspense>
  )
}

function JobsPage() {
  // The saved search lives in localStorage, so this part renders in the browser only.
  React.use(browser("The saved search and sort are stored in localStorage."))
  const { data: jobs } = useJobs()
  const { data: policy } = usePolicy()
  const [q, setQ] = React.useState(() => loadSaved().q)
  const [sort, setSort] = React.useState(() => loadSaved().sort)
  const [status, setStatus] = React.useState(ALL)
  const [fit, setFit] = React.useState(ALL)
  const [source, setSource] = React.useState(ALL)
  const [tier, setTier] = React.useState(ALL)

  React.useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify({ q, sort }))
  }, [q, sort])

  const all = jobs ?? []
  const sources = [...new Set(all.map((j) => j.source_group || j.source).filter(Boolean) as string[])].sort()
  const list = all.filter(
    (j) =>
      (status === ALL || j.status === status) &&
      (source === ALL || (j.source_group || j.source) === source) &&
      (tier === ALL || j.tier === tier) &&
      (fit !== "stretch" || isStretch(j)) &&
      (fit !== "main" || !isStretch(j)) &&
      jobMatches(j, q)
  )
  if (sort === "fit") list.sort((a, b) => (b.fit_score || 0) - (a.fit_score || 0))
  if (sort === "company") list.sort((a, b) => a.company.localeCompare(b.company))
  if (sort === "comp") list.sort((a, b) => (b.comp_max || 0) - (a.comp_max || 0))
  if (sort === "updated") list.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))

  const filtered = status !== ALL || source !== ALL || tier !== ALL || fit !== ALL
  const hidden = filtered && q ? all.filter((j) => jobMatches(j, q)).length - list.length : 0
  const clearFilters = () => {
    setStatus(ALL)
    setFit(ALL)
    setSource(ALL)
    setTier(ALL)
  }

  return (
    <>
      <PageHeader
        title="Jobs"
        description={`${all.length} opportunities. Open one for answers, the JD, screenshots and the timeline.`}
      />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          aria-label="Search jobs"
          placeholder="Search company, role, ref, location, status or JD…"
          className="h-10 min-w-64 flex-1 text-base"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), setQ(""))}
        />
        <span className="text-sm text-muted-foreground">
          Showing {list.length} of {all.length} roles
        </span>
      </div>
      <div className="mb-3.5 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        <Filter label="Status" value={status} onChange={setStatus} options={[[ALL, "All statuses"], ...STATUSES.map((s) => [s, s] as const)]} />
        <Filter
          label="Fit"
          value={fit}
          onChange={setFit}
          options={[
            [ALL, "All fits"],
            ["stretch", "Stretch only"],
            ["main", "Main queue only"],
          ]}
        />
        <Filter label="Source" value={source} onChange={setSource} options={[[ALL, "All sources"], ...sources.map((s) => [s, s] as const)]} />
        <Filter
          label="Tier"
          value={tier}
          onChange={setTier}
          options={[
            [ALL, "All tiers"],
            ["A", "A"],
            ["B", "B"],
            ["C", "C"],
          ]}
        />
        <Filter label="Sort" value={sort} onChange={setSort} options={SORTS} />
        <Button asChild variant="outline">
          <Link href="/data">
            <PlusIcon data-icon="inline-start" />
            Add / import
          </Link>
        </Button>
      </div>
      {hidden > 0 && (
        <Alert variant="warning" className="mb-3">
          <AlertDescription>
            <span>
              <b>
                {hidden} more match &ldquo;{q}&rdquo;
              </b>{" "}
              but are hidden by the filters above.{" "}
              <Button variant="link" className="h-auto p-0" onClick={clearFilters}>
                Clear filters
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      )}
      {!jobs ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <Card className="gap-0 py-0">
          {list.length ? (
            list.map((j) => <JobRow key={j.ref} job={j} paused={isPaused(policy, j.company)} />)
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No matches</EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </Card>
      )}
    </>
  )
}
