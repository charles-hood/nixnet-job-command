"use client"

// Actions shared by the queue, job page and jobs list: company skip / resume, Stretch moves,
// "No longer accepting" with undo, and the company policy banners.
import * as React from "react"
import { toast } from "sonner"

import { promptDialog, confirmDialog } from "@/components/dialogs"
import { ExternalLink } from "@/components/job-bits"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { api, refreshAll, usePolicy } from "@/lib/api"
import { canMarkNla, CLOSE_REASON, coKey, companyState, isClosedOff, isStretch } from "@/lib/jobs"
import type { Job } from "@/lib/types"

type Size = React.ComponentProps<typeof Button>["size"]

export function ResumeCompanyButton({ company, label = "Resume company", size = "sm" }: { company: string; label?: string; size?: Size }) {
  return (
    <Button
      size={size}
      variant="outline"
      onClick={async () => {
        await api("/api/company-skips/resume", { method: "POST", body: { company } })
        toast("Resumed " + company)
        await refreshAll()
      }}
    >
      {label}
    </Button>
  )
}

// Pauses every To apply role at a company. They leave the queue but stay To apply.
export function SkipCompanyButton({ company, size, variant = "outline" }: { company: string; size?: Size; variant?: "outline" | "warning" }) {
  const { data: policy } = usePolicy()
  const [open, setOpen] = React.useState(false)
  const [until, setUntil] = React.useState("")
  if (companyState(policy, company)?.skip) return <ResumeCompanyButton company={company} size={size} />

  const go = async () => {
    await api("/api/company-skips", { method: "POST", body: { company, until: until.trim() || null } })
    toast(until ? `Paused ${company} until ${until}` : `Paused ${company}`)
    setOpen(false)
    setUntil("")
    await refreshAll()
  }
  return (
    <>
      <Button size={size} variant="outline" className={variant === "warning" ? "text-warning" : undefined} onClick={() => setOpen(true)}>
        Skip company
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip company</DialogTitle>
            <DialogDescription>
              Pause every To apply role at <b>{company}</b>. They leave the queue but stay To apply, not closed.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="skip-until">Resume on (optional)</FieldLabel>
            <Input id="skip-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={go}>Pause company</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export async function undoClose(ref: string) {
  await api("/api/jobs/" + encodeURIComponent(ref), { method: "PATCH", body: { undo_close: true } })
  toast("Restored previous status")
  await refreshAll()
}

// "No longer accepting" closes the role, with an Undo in the toast. `onClosed` lets the queue move on.
export function NlaButton({ job, size, onClosed }: { job: Job; size?: Size; onClosed?: () => void }) {
  if (isClosedOff(job))
    return (
      <Button size={size} variant="outline" className="text-success" onClick={() => undoClose(job.ref)}>
        Undo
      </Button>
    )
  if (!canMarkNla(job)) return null
  return (
    <Button
      size={size}
      variant="destructive"
      onClick={async () => {
        const ok = await confirmDialog({
          title: "No longer accepting?",
          description: `Mark ${job.company} · ${job.role} as no longer accepting applications?`,
          action: "Mark closed",
          destructive: true,
        })
        if (!ok) return
        await api("/api/jobs/" + encodeURIComponent(job.ref), {
          method: "PATCH",
          body: { status: "Closed", closed_reason: CLOSE_REASON },
        })
        toast("No longer accepting · " + job.company, {
          duration: 8000,
          action: { label: "Undo", onClick: () => undoClose(job.ref) },
        })
        await refreshAll()
        onClosed?.()
      }}
    >
      No longer accepting
    </Button>
  )
}

export function StretchMoveButton({ job, size }: { job: Job; size?: Size }) {
  if (job.status !== "To apply" && job.status !== "Closed") return null
  const want = !isStretch(job)
  return (
    <Button
      size={size}
      variant="outline"
      onClick={async () => {
        let reason = job.stretch_reason || ""
        if (want && !reason) {
          const r = await promptDialog({
            title: "Move to Stretch",
            label: "Why is this a stretch? (pay, location, travel, role family, referral-only)",
            action: "Move to Stretch",
          })
          if (r === null) return
          reason = r.trim() || "Moved to Stretch"
        }
        const body: Record<string, unknown> = { stretch: want }
        if (want || job.stretch_reason != null) body.stretch_reason = want ? reason : job.stretch_reason
        await api("/api/jobs/" + encodeURIComponent(job.ref) + "/stretch", { method: "POST", body })
        toast(want ? "Moved to Stretch" : "Moved to the main queue")
        await refreshAll()
      }}
    >
      {want ? "Move to Stretch" : "Move to main queue"}
    </Button>
  )
}

// With a company: that company's banner (skip or cap). Without: every company at its cap, minus manual skips.
export function PolicyBanners({ company }: { company?: string }) {
  const { data: policy } = usePolicy()
  const all = Object.values(policy?.companies ?? {})
  const list = company
    ? all.filter((c) => coKey(c.company) === coKey(company) && c.banner)
    : all.filter((c) => c.banner && c.at_cap && !c.skip)
  if (!list.length) return null
  return (
    <div className="mb-3 flex flex-col gap-2">
      {list.map((c) => (
        <Alert key={c.company} variant="warning" role="status">
          <AlertDescription>
            <span>
              <b>{c.banner}</b>
              {c.policy_url && (
                <>
                  {" "}
                  <ExternalLink href={c.policy_url}>policy ↗</ExternalLink>
                </>
              )}
            </span>
          </AlertDescription>
          {c.skip && (
            <AlertAction>
              <ResumeCompanyButton company={c.company} />
            </AlertAction>
          )}
        </Alert>
      ))}
    </div>
  )
}
