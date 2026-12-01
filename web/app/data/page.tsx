"use client"

import * as React from "react"
import { toast } from "sonner"

import { AddJobForm } from "@/components/add-job"
import { PageHeader } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api, refreshAll } from "@/lib/api"

function ImportJson() {
  const [text, setText] = React.useState("")
  const go = async () => {
    try {
      const r = await api<{ added: number; updated: number }>("/api/import", { method: "POST", body: text })
      toast(`Added ${r.added}, updated ${r.updated}`)
      await refreshAll()
    } catch {}
  }
  return (
    <Field>
      <FieldLabel htmlFor="import-json">Paste JSON</FieldLabel>
      <FieldDescription>
        Paste {'{"jobs":[…]}'} (an export or a crawl refresh). Existing jobs keep your edits; only empty and crawled fields
        refresh.
      </FieldDescription>
      <Textarea id="import-json" value={text} onChange={(e) => setText(e.target.value)} className="min-h-24 font-mono text-xs" />
      <Button variant="outline" className="self-start" onClick={go} disabled={!text.trim()}>
        Import
      </Button>
    </Field>
  )
}

interface MdExport {
  dir: string
  roles: number
  written: number
  removed: number
}
interface MdImport {
  add: number
  update: number
  skipped: { name: string; why: string }[]
}

// One .md file per role: frontmatter for the fields, sections for the notes and the job description.
function Markdown() {
  const [last, setLast] = React.useState<MdExport | null>(null)
  const [busy, setBusy] = React.useState(false)
  const picker = React.useRef<HTMLInputElement>(null)
  const exportAll = async () => {
    setBusy(true)
    try {
      const r = await api<MdExport>("/api/export/markdown", { method: "POST", body: {} })
      setLast(r)
      toast(`${r.roles} roles written as Markdown`)
    } catch {
    } finally {
      setBusy(false)
    }
  }
  const importFiles = async (list: FileList | null) => {
    if (!list?.length) return
    setBusy(true)
    try {
      const all = Array.from(list).filter((f) => f.name.toLowerCase().endsWith(".md"))
      const files = await Promise.all(all.map(async (f) => ({ name: f.webkitRelativePath || f.name, text: await f.text() })))
      let add = 0
      let update = 0
      let skipped = 0
      for (let i = 0; i < files.length; i += 100) {
        const r = await api<MdImport>("/api/import/markdown", { method: "POST", body: { files: files.slice(i, i + 100) } })
        add += r.add
        update += r.update
        skipped += r.skipped.length
      }
      toast(`Added ${add}, matched ${update} already tracked${skipped ? `, skipped ${skipped}` : ""}`)
      await refreshAll()
    } catch {
    } finally {
      setBusy(false)
      if (picker.current) picker.current.value = ""
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportAll} disabled={busy}>
          Write Markdown files
        </Button>
        <Button variant="outline" onClick={() => picker.current?.click()} disabled={busy}>
          Import .md files…
        </Button>
        <input
          ref={picker}
          type="file"
          accept=".md,text/markdown"
          multiple
          className="sr-only"
          aria-label="Markdown files to import"
          onChange={(e) => importFiles(e.target.files)}
        />
      </div>
      {last && (
        <p className="text-sm text-muted-foreground">
          {last.roles} roles in <code className="font-mono text-xs text-success">{last.dir}</code> ({last.written} written,{" "}
          {last.removed} old files removed).
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Each file is one role, in a folder named after its status. Importing a file that describes a role you already track
        updates it and keeps your edits; anything else is added. Nothing is deleted.
      </p>
    </div>
  )
}

const C = ({ children }: { children: React.ReactNode }) => <code className="font-mono text-xs text-success">{children}</code>

const API_ROWS: [React.ReactNode, React.ReactNode][] = [
  [<C key="c">GET /api/jobs</C>, <>All jobs (add <C>?status=Applied</C>, <C>?full=1</C>, <C>?stretch=1</C>)</>],
  [<C key="c">GET /api/jobs/J-001</C>, "One job with answers, JD, screenshots, history, and Who to contact"],
  [
    <C key="c">PATCH /api/jobs/J-001</C>,
    <>
      Any field, e.g. <C>{'{"status":"Applied","gmail_receipt_url":"…"}'}</C> or{" "}
      <C>{'{"status":"Closed","closed_reason":"Not accepting applications"}'}</C>. Undo a close with{" "}
      <C>{'{"undo_close":true}'}</C>. Move a role with <C>POST /api/jobs/J-001/stretch</C> and{" "}
      <C>{'{"stretch":true,"stretch_reason":"…"}'}</C>. Send header <C>X-Actor: assistant</C> so the timeline shows who
      changed it.
    </>,
  ],
  [<C key="c">POST /api/jobs</C>, "Create a job (ref auto-assigned)"],
  [
    <C key="c">POST /api/jobs/J-001/activity</C>,
    <>
      Add a dated note to the role&apos;s activity log: <C>{'{"text":"Recruiter called","date":"2026-01-31"}'}</C> (date is
      optional). <C>GET</C> lists it. Entries are never edited or deleted
    </>,
  ],
  [
    <C key="c">POST /api/no-response/sweep</C>,
    <>
      Move Applied roles with nothing heard for <C>no_response_days</C> (config) to No response now. It also runs by itself
      once a day; 0 turns it off
    </>,
  ],
  [<C key="c">GET /api/jobs/J-001/ics</C>, "Interview calendar file"],
  [<C key="c">GET /api/stats</C>, "Counts, per-day, funnel, streak"],
  [<C key="c">GET /api/progress</C>, "Daily application counts since your progress start date, with running totals and streak"],
  [<><C>GET|POST /api/answers</C>, <C>PATCH /api/answers/:id</C></>, "Answer library"],
  [
    <C key="c">GET /api/profile</C>,
    <>
      The profile, the rules for what may be said, and the answers already confirmed. Read it before writing anything for a
      form. <C>POST /api/profile/check</C> with <C>{'{"text":"…"}'}</C> lists any phrase the rules forbid;{" "}
      <C>POST /api/profile/facts</C> (<C>{'{"q":"…","a":"…"}'}</C>) and <C>POST /api/profile/rules</C> save new ones
    </>,
  ],
  [<C key="c">POST /api/jobs/J-001/custom-answers</C>, <>Generate or regenerate custom answers for one job (<C>{'{"force":true}'}</C>)</>],
  [<C key="c">POST /api/custom-answers/generate</C>, "Generate custom answers for every non-closed job that is missing them"],
  [
    <C key="c">GET /api/lookup?url=…&amp;company=…&amp;role=…</C>,
    <>
      Is this role already tracked? <C>match</C> is the tracked role for that posting, and <C>same_company</C> lists every
      role at that company. Ask before adding
    </>,
  ],
  [<C key="c">GET /api/duplicates</C>, <>Audit near-duplicate jobs (add <C>?later=1</C> for Applied-or-later only)</>],
  [<C key="c">GET|POST /api/feedback</C>, "Feedback"],
  [
    <C key="c">POST /api/alerts/ingest</C>,
    <>
      Job-alert emails in, roles out: parse, dedupe against every tracked role, triage to the queue or Stretch (<C>dry_run</C>{" "}
      to preview). <C>GET /api/alerts/seen</C> lists emails already read
    </>,
  ],
  [<C key="c">POST /api/import</C>, "Merge jobs and answers, never deletes"],
  [<C key="c">GET /api/export.csv|json</C>, "Exports"],
  [
    <C key="c">GET /api/export.md?ref=J-001</C>,
    <>
      One role as a Markdown file (leave out <C>ref</C> for every role in one download). <C>POST /api/export/markdown</C>{" "}
      writes one file per role into the Markdown folder (<C>markdown_dir</C> in config)
    </>,
  ],
  [
    <C key="c">POST /api/import/markdown</C>,
    <>
      <C>{'{"files":[{"name":"applied/acme.md","text":"…"}]}'}</C>: one role per file. Add <C>dry_run</C> to preview and{" "}
      <C>overwrite</C> to let the file win. <C>python3 builder/markdown_tool.py import &lt;folder&gt;</C> sends a whole folder
    </>,
  ],
  [<C key="c">GET /api/history</C>, "Every change, newest first"],
  [<C key="c">GET /api/company-policy</C>, "Skips, apply limits, and computed caps"],
  [<C key="c">POST /api/company-skips</C>, <>Pause a company (<C>{'{"company":"Acme","until":"2026-12-18"}'}</C>). <C>until</C> is optional.</>],
  [<C key="c">POST /api/company-skips/resume</C>, "Clear a manual company skip"],
  [<C key="c">POST /api/company-apply-limits</C>, <>Add or update one company cap, or replace the table with <C>{'{"limits":[…]}'}</C></>],
]

export default function Page() {
  return (
    <>
      <PageHeader
        title="Data and API"
        description="Your data lives in a local SQLite database (njc.db in the data directory). Screenshots are files beside it. Nothing is ever hard-deleted."
      />
      <div className="grid items-start gap-3.5 lg:grid-cols-2">
        <div className="flex flex-col gap-3.5">
          <Card>
            <CardHeader>
              <CardTitle>Export</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild>
                <a href="/api/export.csv">Download CSV</a>
              </Button>
              <Button asChild variant="outline">
                <a href="/api/export.json">Download JSON (everything)</a>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Markdown files</CardTitle>
              <CardDescription>Your roles as plain files, to search, keep in git, or bring in from a folder of notes.</CardDescription>
            </CardHeader>
            <CardContent>
              <Markdown />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Add a job by hand</CardTitle>
            </CardHeader>
            <CardContent>
              <AddJobForm />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Import JSON</CardTitle>
            </CardHeader>
            <CardContent>
              <ImportJson />
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>JSON API</CardTitle>
            <CardDescription>Everything the app does goes through these endpoints, so your agents can do it too.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                {API_ROWS.map(([ep, what], i) => (
                  <TableRow key={i}>
                    <TableCell className="align-top whitespace-normal">{ep}</TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">{what}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
