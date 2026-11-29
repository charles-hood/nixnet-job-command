"use client"

import Link from "next/link"

import { DailyBars, GoalRing, HBars, type DayPoint } from "@/components/charts"
import { PolicyBanners } from "@/components/company-actions"
import { GoalInput } from "@/components/goal-input"
import { Ref } from "@/components/job-bits"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { display, safeUrl, STATUSES, useJobs, usePolicy, useStats, type Stats } from "@/lib/api"
import { jobHref, toApplyQueue } from "@/lib/jobs"
import { cn } from "@/lib/utils"

const KPI_COLORS = ["text-success", "text-warning", "text-info", "text-highlight", "text-destructive", "text-muted-foreground"]

function Kpi({ value, label, sub, className }: { value: number; label: string; sub?: string; className?: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className={cn("text-3xl font-bold tracking-tight tabular-nums", className)}>{value}</CardTitle>
        <CardDescription>{label}</CardDescription>
        {sub && <CardDescription className="text-xs">{sub}</CardDescription>}
      </CardHeader>
    </Card>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <CardTitle className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">{children}</CardTitle>
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"
}

// The last 21 days, oldest first, keyed by local date like the original UI.
function last21(s: Stats): DayPoint[] {
  const out: DayPoint[] = []
  for (let i = 20; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const k = d.toLocaleDateString("en-CA")
    out.push({ date: k, label: k.slice(5), count: s.per_day[k] || 0 })
  }
  return out
}

function Dashboard({ s }: { s: Stats }) {
  const { data: jobs } = useJobs()
  const { data: policy } = usePolicy()
  const d = display(s)
  const bs = s.by_status
  const next = toApplyQueue(jobs ?? [], policy).slice(0, 6)
  const queued = s.queued_to_apply ?? next.length
  const pausedN = s.paused_to_apply || 0
  const stretchN = s.stretch_to_apply || 0
  const appliedAll = s.applied_all_time ?? s.funnel?.[1]?.[1] ?? 0
  const moving = (bs["Interview scheduled"] || 0) + (bs["Next steps"] || 0) + (bs["Offer"] || 0)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-3xl">
          <h1 id="pageTop" tabIndex={-1} className="text-2xl font-bold">
            Good {greeting()}, {d.firstName}.
          </h1>
          <p className="mt-1 text-muted-foreground">
            {queued} roles are in the apply queue{stretchN ? ` · ${stretchN} stretch` : ""}
            {pausedN ? ` · ${pausedN} paused by company skip or apply limit` : ""}. Best fit and brand names are first. One
            click opens the application, the 1Password identity fills it, and every answer has a COPY button.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link href="/queue">{queued ? "Start today's apply queue →" : "Apply queue"}</Link>
          </Button>
          {!!stretchN && (
            <Button asChild size="lg" variant="outline">
              <Link href="/stretch">Work Stretch queue →</Link>
            </Button>
          )}
        </div>
      </div>

      <PolicyBanners />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi value={bs["To apply"]} label="To apply" sub={`${queued} in queue · ${stretchN} stretch · ${pausedN} paused`} className="text-warning" />
        <Kpi value={appliedAll} label="Applied, all time" sub="includes interviews and rejects after applying" className="text-info" />
        <Kpi value={moving} label="Next steps + interviews" className="text-success" />
        <Kpi value={s.streak} label="Day streak" className="text-highlight" />
      </div>

      {!!s.census?.length && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {s.census.map(([label, n], i) => (
            <Kpi key={label} value={n} label={label} className={KPI_COLORS[i] ?? "text-muted-foreground"} />
          ))}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{s.tracked_line || `Total tracked: ${s.total || 0}`}</p>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <SectionTitle>Applications per day (last 21 days)</SectionTitle>
            <CardAction>
              <Link href="/progress" className="text-sm font-semibold text-success hover:underline">
                Progress page →
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent>
            <DailyBars data={last21(s)} goal={s.goal} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SectionTitle>Today&apos;s goal</SectionTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
            <GoalRing value={s.applied_today} goal={s.goal} />
            <GoalInput key={s.goal} goal={s.goal} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <SectionTitle>Pipeline funnel</SectionTitle>
          </CardHeader>
          <CardContent>
            <HBars rows={s.funnel} color="bg-chart-1" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SectionTitle>By status</SectionTitle>
          </CardHeader>
          <CardContent>
            <HBars rows={STATUSES.map((x) => [x, bs[x] || 0])} color="bg-chart-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SectionTitle>Where they came from</SectionTitle>
          </CardHeader>
          <CardContent>
            <HBars rows={Object.entries(s.by_source).sort((a, b) => b[1] - a[1])} color="bg-chart-4" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <SectionTitle>Up next</SectionTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {next.length ? (
              next.map((j) => (
                <div key={j.ref} className="flex items-center gap-2">
                  <Ref>{j.ref}</Ref>
                  <Link href={jobHref(j.ref)} className="min-w-0 truncate text-success hover:underline">
                    <b>{j.company}</b> {j.role}
                  </Link>
                  <Button asChild size="sm" className="ml-auto">
                    <a href={safeUrl(j.apply_url || j.posting_url)} target="_blank" rel="noopener noreferrer">
                      Apply ↗
                    </a>
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">Queue is empty. Nice.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SectionTitle>Upcoming interviews</SectionTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {s.upcoming.length ? (
              s.upcoming.map((u) => (
                <div key={u.ref + u.at}>
                  <Link href={jobHref(u.ref)} className="font-bold text-success hover:underline">
                    {u.company}
                  </Link>{" "}
                  <span className="text-sm text-muted-foreground">{new Date(u.at).toLocaleString()}</span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">None scheduled yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <SectionTitle>Follow up</SectionTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {s.followups.map((u) => (
              <div key={"f" + u.ref}>
                <Link href={jobHref(u.ref)} className="font-bold text-success hover:underline">
                  {u.company}
                </Link>{" "}
                <span className="text-sm text-muted-foreground">{u.at}</span>
              </div>
            ))}
            {s.stale.map((u) => (
              <div key={"s" + u.ref}>
                <Link href={jobHref(u.ref)} className="font-bold text-success hover:underline">
                  {u.company}
                </Link>{" "}
                <span className="text-sm text-muted-foreground">applied {u.date_applied}, no reply in 10+ days</span>
              </div>
            ))}
            {!s.followups.length && !s.stale.length && <p className="text-muted-foreground">Nothing due.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function Page() {
  const { data, error } = useStats()
  if (error)
    return (
      <Card>
        <CardContent>Can&apos;t reach the server: {error.message}</CardContent>
      </Card>
    )
  if (!data) return <Skeleton className="h-96 w-full" />
  return <Dashboard s={data} />
}
