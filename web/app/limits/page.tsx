"use client"

import * as React from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/app-shell"
import { ResumeCompanyButton } from "@/components/company-actions"
import { confirmDialog } from "@/components/dialogs"
import { ExternalLink } from "@/components/job-bits"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, refreshAll, usePolicy } from "@/lib/api"
import { coKey } from "@/lib/jobs"
import type { CompanyLimit } from "@/lib/types"

const BLANK: CompanyLimit = { company: "", max_apps: 3, window_days: 30, window_kind: "rolling", policy_url: "", note: "" }

function LimitRow({ initial, isNew }: { initial: CompanyLimit; isNew?: boolean }) {
  const [l, setL] = React.useState(initial)
  const set = (k: keyof CompanyLimit, v: string | number) => setL({ ...l, [k]: v })
  const body = () => ({ ...l, company: l.company.trim(), policy_url: (l.policy_url ?? "").trim(), note: (l.note ?? "").trim() })

  const save = async () => {
    const b = body()
    if (!b.company) return toast("Company is required")
    // Renaming a company replaces its old row.
    if (!isNew && coKey(b.company) !== coKey(initial.company))
      await api("/api/company-apply-limits/remove", { method: "POST", body: { company: initial.company } })
    await api("/api/company-apply-limits", { method: "POST", body: b })
    toast((isNew ? "Added " : "Saved ") + b.company)
    if (isNew) setL(BLANK)
    await refreshAll()
  }
  const remove = async () => {
    const ok = await confirmDialog({
      title: "Remove the apply limit for " + initial.company + "?",
      action: "Remove",
      destructive: true,
    })
    if (!ok) return
    await api("/api/company-apply-limits/remove", { method: "POST", body: { company: initial.company } })
    toast("Removed " + initial.company)
    await refreshAll()
  }

  return (
    <TableRow>
      <TableCell>
        <Input aria-label="Company" placeholder="Company" value={l.company} onChange={(e) => set("company", e.target.value)} />
      </TableCell>
      <TableCell>
        <Input aria-label="Max applications" type="number" min={1} className="w-20" value={l.max_apps} onChange={(e) => set("max_apps", +e.target.value)} />
      </TableCell>
      <TableCell>
        <Input aria-label="Window in days" type="number" min={1} className="w-20" value={l.window_days} onChange={(e) => set("window_days", +e.target.value)} />
      </TableCell>
      <TableCell>
        <Select value={l.window_kind === "calendar_month" ? "calendar_month" : "rolling"} onValueChange={(v) => set("window_kind", v)}>
          <SelectTrigger aria-label="Window kind" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="rolling">rolling days</SelectItem>
              <SelectItem value="calendar_month">calendar month</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Input aria-label="Policy URL" placeholder="https://" value={l.policy_url ?? ""} onChange={(e) => set("policy_url", e.target.value)} />
      </TableCell>
      <TableCell>
        <Input aria-label="Note" value={l.note ?? ""} onChange={(e) => set("note", e.target.value)} />
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {isNew ? (
          <Button size="sm" onClick={save}>
            Add company
          </Button>
        ) : (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="outline" onClick={save}>
              Save
            </Button>
            <Button size="sm" variant="destructive" onClick={remove}>
              Remove
            </Button>
          </div>
        )}
      </TableCell>
    </TableRow>
  )
}

export default function Page() {
  const { data: pol } = usePolicy()
  return (
    <>
      <PageHeader
        title="Company limits"
        description="Caps pause every To apply role at that company until a slot opens. They stay To apply, just out of the queue."
      />
      {!pol ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="flex flex-col gap-3.5">
          <Card>
            <CardHeader>
              <CardTitle>Company apply limits</CardTitle>
              <CardDescription>Google, for example, allows 3 applications per rolling 30 days.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Max</TableHead>
                    <TableHead>Window</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead>Policy URL</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Key on the stored values so a refetch resets edited rows. */}
                  {pol.limits.map((l) => (
                    <LimitRow key={JSON.stringify(l)} initial={l} />
                  ))}
                  <LimitRow initial={BLANK} isNew />
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Manual skips</CardTitle>
              <CardDescription>Companies you paused from the queue or a job page.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {pol.skips.length ? (
                pol.skips.map((s) => (
                  <div key={s.company} className="flex items-center gap-2">
                    <b>{s.company}</b>
                    <span className="text-sm text-muted-foreground">{s.until ? "until " + s.until : "until you resume"}</span>
                    <span className="ml-auto">
                      <ResumeCompanyButton company={s.company} label="Resume" />
                    </span>
                  </div>
                ))
              ) : (
                <Empty className="p-4">
                  <EmptyHeader>
                    <EmptyTitle>No manual company skips</EmptyTitle>
                    <EmptyDescription>Use Skip company in the queue to pause one.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>
          {pol.extras.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Unmapped receipts counted toward a limit</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {pol.extras.map((e, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                    <span>
                      {e.company} · {e.date_applied}
                    </span>
                    {(e.gmail_receipt_url || e.receipt_url) && (
                      <ExternalLink href={e.gmail_receipt_url || e.receipt_url}>receipt ↗</ExternalLink>
                    )}
                    <span className="text-muted-foreground">{e.note}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
