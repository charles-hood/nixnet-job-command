"use client"

import * as React from "react"
import { toast } from "sonner"

import { DailyBars, fmtLongDate, fmtShortDate, RunningTotal, type DayPoint } from "@/components/charts"
import { GoalInput } from "@/components/goal-input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { display, useProgress, useStats } from "@/lib/api"
import { cn } from "@/lib/utils"
import type { Progress } from "@/lib/types"

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`

function useScreenshotMode() {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    document.body.classList.toggle("screenshot-mode", on)
    if (!on) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOn(false)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.classList.remove("screenshot-mode")
    }
  }, [on])
  return [on, setOn] as const
}

function Kpi({ value, label, className }: { value: React.ReactNode; label: string; className: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className={cn("text-3xl font-bold tracking-tight tabular-nums", className)}>{value}</CardTitle>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
    </Card>
  )
}

function ProgressView({ p }: { p: Progress }) {
  const { data: stats } = useStats()
  const d = display(stats)
  const [, setShot] = useScreenshotMode()
  const range = p.start_date === p.today ? `Since ${fmtLongDate(p.start_date)}` : `${fmtLongDate(p.start_date)} – ${fmtLongDate(p.today)}`
  const avg = Number(p.daily_average).toLocaleString("en-US", { maximumFractionDigits: 1 })
  const days: DayPoint[] = p.days.map((x) => ({ date: x.date, label: fmtShortDate(x.date), count: x.count, cumulative: x.cumulative }))

  return (
    <div className="flex flex-col gap-3.5">
      <div data-screenshot-hide className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setShot(true)
            toast("Chrome hidden. Screenshot the card, then press Esc.")
          }}
        >
          Prepare for screenshot
        </Button>
        <div className="ml-auto">
          <GoalInput key={p.goal} goal={p.goal} id="goal-progress" />
        </div>
      </div>

      <Card className="gap-5 p-2 sm:p-4">
        <CardHeader className="flex flex-row items-center gap-3.5">
          {/* The logo is a runtime setting served by the backend. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.logo} alt="" className="size-13 shrink-0" />
          <div>
            <h1 id="pageTop" tabIndex={-1} className="text-3xl leading-tight font-bold tracking-tight">
              {d.displayName} · Job Hunt Progress
            </h1>
            <p className="mt-1 text-muted-foreground">
              {range} · {plural(p.total, "application")} since the reset
            </p>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <Kpi value={p.total} label={`Since ${fmtShortDate(p.start_date)}`} className="text-success" />
            <Kpi value={p.today_count} label="Today" className="text-info" />
            <Kpi value={p.this_week} label="This week" className="text-highlight" />
            <Kpi value={p.streak} label="Day streak" className="text-warning" />
            <Kpi
              value={p.best_day?.count ?? 0}
              label={p.best_day?.date ? "Best day · " + fmtShortDate(p.best_day.date) : "Best day"}
              className="text-success"
            />
            <Kpi value={avg} label="Daily average" className="text-info" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">Applications per day</h2>
              <span className="text-xs text-muted-foreground">Dashed line: daily goal ({p.goal})</span>
            </div>
            <DailyBars data={days} goal={p.goal} className="h-64" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">Running total</h2>
            <RunningTotal data={days} />
          </div>
          {!!p.before_reset && (
            <p className="text-sm text-muted-foreground">
              Reset started {fmtLongDate(p.start_date)}. {plural(p.before_reset, "application")} before that{" "}
              {p.before_reset === 1 ? "is" : "are"} not in this chart.
            </p>
          )}
          {!!p.unmapped_extras?.length && (
            <p className="text-sm text-muted-foreground">
              Plus {plural(p.unmapped_extras.length, "application")} not yet tied to a job card.
            </p>
          )}
        </CardContent>
      </Card>

      <Button data-screenshot-exit size="sm" variant="outline" className="fixed right-3.5 bottom-3.5" onClick={() => setShot(false)}>
        Exit screenshot mode
      </Button>
    </div>
  )
}

export default function Page() {
  const { data } = useProgress()
  if (!data) return <Skeleton className="h-[32rem] w-full" />
  return <ProgressView p={data} />
}
