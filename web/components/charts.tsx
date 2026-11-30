"use client"

// Charts for the dashboard and the Progress page. Each chart shows one series, named by its title,
// so color never has to tell series apart. One y-axis per chart: the old Progress chart put the
// running total on a second axis; it is now its own chart.
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

export interface DayPoint {
  label: string // axis label, e.g. "Nov 24"
  date: string
  count: number
  cumulative?: number
}

// Tooltip header: the full date of the hovered day.
const dateLabel = (_: unknown, payload: readonly { payload?: DayPoint }[]) => payload?.[0]?.payload?.date ?? ""

const dailyConfig = { count: { label: "Applied", color: "var(--chart-1)" } } satisfies ChartConfig
const totalConfig = { cumulative: { label: "Running total", color: "var(--chart-2)" } } satisfies ChartConfig

export function DailyBars({ data, goal, className }: { data: DayPoint[]; goal?: number; className?: string }) {
  const max = Math.max(goal ?? 0, 1, ...data.map((d) => d.count))
  return (
    <ChartContainer config={dailyConfig} className={cn("aspect-auto h-56 w-full", className)}>
      <BarChart data={data} margin={{ top: 18, right: 8, left: -18, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} domain={[0, Math.ceil(max * 1.1)]} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={dateLabel} />} />
        {!!goal && (
          <ReferenceLine
            y={goal}
            stroke="var(--warning)"
            strokeDasharray="5 4"
            label={{ value: `goal ${goal}`, position: "insideTopRight", fill: "var(--warning)", fontSize: 11 }}
          />
        )}
        <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}

export function RunningTotal({ data, className }: { data: DayPoint[]; className?: string }) {
  return (
    <ChartContainer config={totalConfig} className={cn("aspect-auto h-40 w-full", className)}>
      <LineChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        {/* Band scale: each point sits in the middle of its day, under that day's bar in DailyBars. */}
        <XAxis dataKey="label" scale="band" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={dateLabel} />} />
        <Line
          dataKey="cumulative"
          type="linear"
          stroke="var(--color-cumulative)"
          isAnimationActive={false}
          strokeWidth={2}
          dot={{ r: 4, fill: "var(--card)", strokeWidth: 2 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ChartContainer>
  )
}

// Labelled horizontal bars: label, bar, value. The value is always printed, so color carries nothing.
export function HBars({ rows, color = "bg-chart-2" }: { rows: [string, number][]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <div className="flex flex-col gap-2 text-sm">
      {rows.map(([label, v]) => (
        <div key={label} className="grid grid-cols-[minmax(0,10rem)_1fr_2.5rem] items-center gap-2">
          <span className="truncate text-muted-foreground" title={label}>
            {label}
          </span>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", color)} style={{ width: `${(v / max) * 100}%` }} />
          </div>
          <b className="text-right tabular-nums">{v}</b>
        </div>
      ))}
    </div>
  )
}

export function GoalRing({ value, goal }: { value: number; goal: number }) {
  const p = Math.min(1, value / Math.max(1, goal))
  const r = 44
  const c = 2 * Math.PI * r
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label={`${value} of ${goal} applied today`}>
      <circle cx="60" cy="60" r={r} className="stroke-muted" strokeWidth="12" fill="none" />
      <circle
        cx="60"
        cy="60"
        r={r}
        className="stroke-success"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="58" textAnchor="middle" className="fill-foreground text-[26px] font-extrabold">
        {value}
      </text>
      <text x="60" y="78" textAnchor="middle" className="fill-muted-foreground text-[11px]">
        of {goal} today
      </text>
    </svg>
  )
}

export function fmtShortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
export function fmtLongDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}
