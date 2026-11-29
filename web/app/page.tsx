"use client"

import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useStats } from "@/lib/api"
import { cn } from "@/lib/utils"

function Kpi({ value, label, className }: { value: number | undefined; label: string; className: string }) {
  return (
    <Card>
      <CardHeader>
        {value === undefined ? (
          <Skeleton className="h-9 w-16" />
        ) : (
          <CardTitle className={cn("text-3xl font-bold", className)}>{value}</CardTitle>
        )}
        <CardDescription>{label}</CardDescription>
      </CardHeader>
    </Card>
  )
}

export default function Page() {
  const { data, error } = useStats()
  const s = data?.by_status
  return (
    <>
      <PageHeader
        title={data ? `Hi ${data.first_name}` : "Dashboard"}
        description={error ? `Could not reach the backend: ${error.message}` : "Your search at a glance."}
      />
      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi value={data?.total} label="Tracked roles" className="text-foreground" />
        <Kpi value={s?.["To apply"]} label="To apply" className="text-warning" />
        <Kpi value={data?.applied_today} label={`Applied today (goal ${data?.goal ?? "…"})`} className="text-info" />
        <Kpi
          value={s ? s["Next steps"] + s["Interview scheduled"] + s["Offer"] : undefined}
          label="Next steps + interviews"
          className="text-success"
        />
      </div>
      <NotPortedYet legacyHash="#/" />
    </>
  )
}
