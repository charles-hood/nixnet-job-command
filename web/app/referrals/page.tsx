"use client"

import { PageHeader } from "@/components/app-shell"
import { JobLink, Ref, StatusBadge } from "@/components/job-bits"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useJobs } from "@/lib/api"
import type { Job } from "@/lib/types"

const MOVING = ["Next steps", "Interview scheduled", "Offer"]

export default function Page() {
  const { data: jobs } = useJobs()
  const groups: Record<string, Job[]> = {}
  for (const j of jobs ?? []) {
    const k = j.referrer || j.source_group || j.source || "Unknown"
    ;(groups[k] ??= []).push(j)
  }
  const rows = Object.entries(groups).sort((a, b) => b[1].length - a[1].length)

  return (
    <>
      <PageHeader
        title="Referrals and sources"
        description="Who sent what, and how it's going. Thank the people whose leads turn into interviews."
      />
      {!jobs && <Skeleton className="h-40 w-full" />}
      <div className="flex flex-col gap-3.5">
        {rows.map(([k, L]) => {
          const applied = L.filter((j) => j.date_applied).length
          const moving = L.filter((j) => MOVING.includes(j.status)).length
          return (
            <Card key={k}>
              <CardHeader className="flex flex-row flex-wrap items-center gap-2">
                <CardTitle className="text-lg">{k}</CardTitle>
                <Badge variant="secondary">{L.length} roles</Badge>
                <Badge variant="secondary">{applied} applied</Badge>
                <Badge variant="secondary">{moving} moving</Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Progress value={(applied / L.length) * 100} aria-label={`${applied} of ${L.length} applied`} className="mb-1" />
                {L.map((j) => (
                  <div key={j.ref} className="flex flex-wrap items-center gap-2 text-sm">
                    <Ref>{j.ref}</Ref>
                    <StatusBadge status={j.status} />
                    <JobLink job={j} />
                    <span className="ml-auto text-muted-foreground">{j.referral_date}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </>
  )
}
