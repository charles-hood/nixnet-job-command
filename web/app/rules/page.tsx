"use client"

import * as React from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/app-shell"
import { confirmDialog } from "@/components/dialogs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api, refreshAll, useProfile } from "@/lib/api"
import type { ProfileFact, ProfileRule } from "@/lib/types"

const mono = "font-mono text-xs text-mint"

// The app keeps only the entries added here. The ones from profile.json are edited in that file.
function mine<T extends { source: string }>(items: T[]) {
  return items
    .filter((i) => i.source === "app")
    .map((i) => {
      const rest: Partial<T> = { ...i }
      delete rest.source
      return rest
    })
}

function Source({ source }: { source: string }) {
  return source === "app" ? null : <Badge variant="secondary">{source}</Badge>
}

function Rules({ rules }: { rules: ProfileRule[] }) {
  const [rule, setRule] = React.useState("")
  const [never, setNever] = React.useState("")
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rule.trim() && !never.trim()) return
    await api("/api/profile/rules", { method: "POST", body: { rule: rule.trim(), never_say: never } })
    setRule("")
    setNever("")
    toast("Rule added")
    await refreshAll()
  }
  const remove = async (r: ProfileRule) => {
    if (!(await confirmDialog({ title: "Remove this rule?", description: r.rule, action: "Remove", destructive: true }))) return
    await api("/api/settings", { method: "POST", body: { profile_rules: mine(rules.filter((x) => x !== r)) } })
    toast("Rule removed")
    await refreshAll()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rules</CardTitle>
        <CardDescription>
          Standing instructions for anything written in your name. A phrase under “never say” is checked: a drafted answer
          that uses it is marked Needs review.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {rules.length ? (
          <ul className="flex flex-col gap-3">
            {rules.map((r, i) => (
              <li key={i} className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span>{r.rule}</span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    {r.never_say.map((p) => (
                      <Badge key={p} variant="warning">
                        never say: {p}
                      </Badge>
                    ))}
                    {r.added && <span>added {r.added}</span>}
                    <Source source={r.source} />
                  </span>
                </div>
                {r.source === "app" && (
                  <Button variant="ghost" size="sm" onClick={() => remove(r)}>
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No rules yet.</p>
        )}
        <form onSubmit={add} className="flex flex-col gap-2 border-t pt-4">
          <Textarea
            aria-label="Rule"
            placeholder="Use the title Lead Developer for the Acme role."
            value={rule}
            onChange={(e) => setRule(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Never say (comma separated)"
              placeholder="Never say, comma separated: CTO, Chief Technology Officer"
              className="min-w-64 flex-1"
              value={never}
              onChange={(e) => setNever(e.target.value)}
            />
            <Button type="submit" variant="outline" disabled={!rule.trim() && !never.trim()}>
              Add rule
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function Facts({ facts }: { facts: ProfileFact[] }) {
  const [q, setQ] = React.useState("")
  const [a, setA] = React.useState("")
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!q.trim() || !a.trim()) return
    await api("/api/profile/facts", { method: "POST", body: { q: q.trim(), a: a.trim() } })
    setQ("")
    setA("")
    toast("Saved, confirmed today")
    await refreshAll()
  }
  const remove = async (f: ProfileFact) => {
    if (!(await confirmDialog({ title: "Remove “" + f.q + "”?", action: "Remove", destructive: true }))) return
    await api("/api/settings", { method: "POST", body: { profile_facts: mine(facts.filter((x) => x !== f)) } })
    toast("Removed")
    await refreshAll()
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Confirmed answers</CardTitle>
        <CardDescription>
          Short facts forms keep asking for, with the day you confirmed each. An agent uses these instead of guessing, and
          asks you when one is missing. Saving a question again replaces its answer.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Question</TableHead>
              <TableHead>Answer</TableHead>
              <TableHead>Confirmed</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {facts.map((f, i) => (
              <TableRow key={i}>
                <TableCell className="align-top whitespace-normal">{f.q}</TableCell>
                <TableCell className="align-top whitespace-normal">
                  {f.a}
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </TableCell>
                <TableCell className="align-top font-mono text-xs">
                  {f.confirmed || "–"} <Source source={f.source} />
                </TableCell>
                <TableCell className="text-right align-top">
                  {f.source === "app" && (
                    <Button variant="ghost" size="sm" onClick={() => remove(f)}>
                      Remove
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <form onSubmit={add} className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Input aria-label="Question" placeholder="Notice period" className="min-w-48 flex-1" value={q} onChange={(e) => setQ(e.target.value)} />
          <Input aria-label="Answer" placeholder="Two weeks" className="min-w-48 flex-1" value={a} onChange={(e) => setA(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!q.trim() || !a.trim()}>
            Save answer
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default function Page() {
  const { data } = useProfile()
  return (
    <>
      <PageHeader
        title="Profile rules"
        description="What may be said in an application, and the answers you have already confirmed. Agents read this before they write anything."
      />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="flex flex-col gap-3.5">
          {data.example_profile && (
            <Alert variant="warning">
              <AlertDescription>
                <span>
                  These come from the example profile. Copy <code className={mono}>profile.example.json</code> to{" "}
                  <code className={mono}>profile.json</code> and make them yours.
                </span>
              </AlertDescription>
            </Alert>
          )}
          <Rules rules={data.rules} />
          <Facts facts={data.facts} />
          <p className="text-sm text-muted-foreground">
            Entries marked <Badge variant="secondary">profile.json</Badge> live in that file, under <code className={mono}>rules</code>{" "}
            and <code className={mono}>facts</code>. Agents read everything with <code className={mono}>GET /api/profile</code> and
            check a draft with <code className={mono}>POST /api/profile/check</code>.
          </p>
        </div>
      )}
    </>
  )
}
