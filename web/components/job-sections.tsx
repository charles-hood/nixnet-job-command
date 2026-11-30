"use client"

// Sections shown on both the job page and the apply queue.
import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"

import { AnswerCard } from "@/components/answer-card"
import { confirmDialog } from "@/components/dialogs"
import { CopyButton, ExternalLink } from "@/components/job-bits"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { api, refreshAll, useJobs } from "@/lib/api"
import { findDuplicates, isHot, isStretch, jobHref, shortTs, wordCount } from "@/lib/jobs"
import type { Answer, CustomAnswers, Job, JobDetail } from "@/lib/types"

export async function patchJob(ref: string, body: Record<string, unknown>, msg = "Saved") {
  await api("/api/jobs/" + encodeURIComponent(ref), { method: "PATCH", body })
  toast(msg)
  await refreshAll()
}

export function DueCallout({ job }: { job: Job }) {
  if (!isHot(job) && !job.due_at && !job.due_label) return null
  const when = job.due_label || job.due_at || ""
  return (
    <Alert variant="destructive">
      <AlertDescription>
        <span>
          <b>HOT</b> Apply by hand{when ? ` before ${when}` : ""}.
        </span>
      </AlertDescription>
    </Alert>
  )
}

export function StretchReason({ job }: { job: Job }) {
  if (!isStretch(job) || !job.stretch_reason) return null
  return (
    <Alert variant="warning">
      <AlertDescription>
        <span>
          <b>Stretch</b> {job.stretch_reason}
        </span>
      </AlertDescription>
    </Alert>
  )
}

// A role already applied for, by URL or company + near-identical title.
export function DuplicateBanner({ job }: { job: Job }) {
  const { data: jobs } = useJobs()
  const dups = findDuplicates(job, jobs ?? [])
  if (!dups.length) return null
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>
        <span>
          <b>Possible duplicate:</b>{" "}
          {dups.map((d, i) => (
            <React.Fragment key={d.ref}>
              {i > 0 && "; "}
              <Link href={jobHref(d.ref)} className="underline">
                {d.ref}
              </Link>
              {d.date_applied ? ` applied on ${d.date_applied}` : ` (${d.status})`}
            </React.Fragment>
          ))}
          .
        </span>
      </AlertDescription>
    </Alert>
  )
}

export function confirmDuplicates(job: Job, jobs: Job[]) {
  const dups = findDuplicates(job, jobs)
  if (!dups.length) return Promise.resolve(true)
  return confirmDialog({
    title: "Possible duplicate",
    description: (
      <>
        Already on file:
        <span className="mt-2 flex flex-col gap-1">
          {dups.map((d) => (
            <span key={d.ref}>
              {d.ref} {d.company} · {d.role} ({d.status}
              {d.date_applied ? ", applied " + d.date_applied : ""})
            </span>
          ))}
        </span>
        <span className="mt-2 block">Mark {job.ref} as Applied anyway?</span>
      </>
    ),
    action: "Mark applied",
  })
}

/* ---------- Who to contact (Crustdata, read-only research) ---------- */
const WHO_KIND: Record<string, string> = {
  hiring_manager: "Likely hiring manager",
  peer: "Peer",
  recruiter: "Technical recruiter",
  other: "Contact",
}

export function WhoToContact({ job }: { job: JobDetail }) {
  const [busy, setBusy] = React.useState(false)
  const people = job.who_contacts ?? []
  const refresh = async () => {
    setBusy(true)
    try {
      const r = await api<{ ok?: boolean; contacts?: unknown[]; agent_driven?: boolean; message?: string }>(
        "/api/jobs/" + encodeURIComponent(job.ref) + "/contacts/refresh",
        { method: "POST", body: {}, quiet: true }
      )
      if (r?.ok && r.contacts?.length) {
        toast("Contacts updated")
        await refreshAll()
      } else if (r?.agent_driven) {
        toast(r.message || "Lookups are not configured on this server. Ask your assistant to refresh this company.")
      } else {
        toast("No new contacts yet")
      }
    } catch {
      toast("Could not refresh contacts")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          Who to contact <Badge variant="secondary">Source: Crustdata</Badge>
        </CardTitle>
        <CardDescription>Research only. Nobody is messaged from here.</CardDescription>
        <CardAction>
          <Button size="sm" variant="outline" disabled={busy} onClick={refresh}>
            {busy ? "Looking…" : "Find contacts"}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {!people.length && (
          <p className="text-sm text-muted-foreground">
            No contacts stored yet. Find contacts looks them up if a Crustdata key is on this server; otherwise store the
            results here after a lookup.
          </p>
        )}
        {people.map((p) => {
          const li = (p.linkedin_url || "").trim()
          const em = (p.work_email || "").trim()
          const meta = [p.location, p.tenure ? `Tenure: ${p.tenure}` : ""].filter(Boolean).join(" · ")
          return (
            <div key={p.id} className="flex flex-col gap-1.5 rounded-xl border bg-background/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{p.name}</div>
                  <div className="text-sm text-foreground/85">{p.title}</div>
                </div>
                <Badge variant="muted">{WHO_KIND[p.role_kind ?? ""] || p.role_kind?.replace(/_/g, " ") || "Contact"}</Badge>
              </div>
              {meta && <div className="text-sm text-muted-foreground">{meta}</div>}
              {em && <div className="text-sm text-muted-foreground">{em}</div>}
              {(li || em) && (
                <div className="flex flex-wrap gap-1.5">
                  {li && (
                    <>
                      <Button asChild size="sm" variant="outline">
                        <ExternalLink href={li}>
                          LinkedIn ↗
                        </ExternalLink>
                      </Button>
                      <CopyButton text={li} label="Copy LinkedIn" />
                    </>
                  )}
                  {em && <CopyButton text={em} label="Copy email" />}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
      {people[0]?.fetched_at && (
        <CardFooter className="text-sm text-muted-foreground">Updated {shortTs(people[0].fetched_at)}</CardFooter>
      )}
    </Card>
  )
}

/* ---------- Custom answers (per job, written for that JD and company) ---------- */
export const caItems = (ca: JobDetail["custom_answers"]): Answer[] => (!ca ? [] : Array.isArray(ca) ? ca : (ca.items ?? []))

// With `copied` / `onCopied` the apply queue tracks which answers have been pasted.
export function CustomAnswersCard({ job, copied, onCopied }: { job: JobDetail; copied?: number[]; onCopied?: (i: number) => void }) {
  const items = caItems(job.custom_answers)
  const ca: CustomAnswers = job.custom_answers && !Array.isArray(job.custom_answers) ? job.custom_answers : {}

  const generate = async (regen: boolean) => {
    if (
      regen &&
      !(await confirmDialog({
        title: "Regenerate custom answers for " + job.company + "?",
        description: "Your edits to this set will be replaced.",
        action: "Regenerate",
        destructive: true,
      }))
    )
      return
    await api("/api/jobs/" + encodeURIComponent(job.ref) + "/custom-answers", { method: "POST", body: { force: true } })
    toast(regen ? "Custom answers regenerated" : "Custom answers generated")
    await refreshAll()
  }

  const save = async (i: number, text: string) => {
    const next = items.map((a) => ({ ...a }))
    next[i] = { ...next[i], a: text, edited: true }
    await patchJob(job.ref, { custom_answers: { ...ca, items: next, edited_at: new Date().toISOString() } }, "Custom answer saved")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          {items.length ? `Custom answers for ${job.company}` : "Custom answers"}
          {!!items.length && <Badge variant="secondary">{items.length} answers</Badge>}
          {ca.source === "auto" && <Badge variant="warning">Auto-drafted from the JD, review before pasting</Badge>}
        </CardTitle>
        <CardDescription>
          {items.length
            ? "Written for this JD and company. Click to edit, saves when you click away."
            : `No custom answers for this job yet. Generate a set written for ${job.company} and this JD.`}
        </CardDescription>
        <CardAction>
          <Button size="sm" variant="outline" onClick={() => generate(!!items.length)}>
            {items.length ? "Regenerate" : "Generate"}
          </Button>
        </CardAction>
      </CardHeader>
      {!!items.length && (
        <CardContent className="flex flex-col gap-2.5">
          {items.map((a, i) => (
            <AnswerCard
              key={a.id ?? i}
              question={a.q}
              answer={a.a}
              needsReview={!!a.needs_review}
              note={a.note}
              badges={
                <>
                  {a.screening && <Badge variant="secondary">form question</Badge>}
                  <Badge variant="secondary">{wordCount(a.a)} words</Badge>
                </>
              }
              onSave={(t) => save(i, t)}
              copied={copied?.includes(i)}
              copyProps={onCopied ? { onCopied: () => onCopied(i) } : undefined}
            />
          ))}
        </CardContent>
      )}
      {ca.generated_at && (
        <CardFooter className="text-sm text-muted-foreground">
          Generated {shortTs(ca.generated_at)}
          {ca.edited_at ? ` · edited ${shortTs(ca.edited_at)}` : ""}
        </CardFooter>
      )}
    </Card>
  )
}
