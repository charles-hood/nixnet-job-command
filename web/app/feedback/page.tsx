"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"

import { PageHeader } from "@/components/app-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { api, useFeedback } from "@/lib/api"
import { jobHref, shortTs } from "@/lib/jobs"

const KINDS = [
  ["idea", "App idea"],
  ["bug", "Bug"],
  ["interview", "Interview debrief"],
  ["answer", "Answer wording"],
] as const

export default function Page() {
  const { data, mutate } = useFeedback()
  const [kind, setKind] = React.useState("idea")
  const [ref, setRef] = React.useState("")
  const [text, setText] = React.useState("")

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    await api("/api/feedback", { method: "POST", body: { kind, text, ref: ref.trim() || null } })
    toast("Thanks, saved")
    setText("")
    setRef("")
    mutate()
  }

  return (
    <>
      <PageHeader
        title="Feedback"
        description="Ideas for the app, notes on how an application or interview went, or anything you want to remember. The notes stay in your local database and are available through the API."
      />
      <Card>
        <CardContent>
          <form onSubmit={save} className="flex flex-col gap-3">
            <FieldGroup className="flex flex-row flex-wrap gap-3">
              <Field className="w-auto">
                <FieldLabel htmlFor="fb-kind">Kind</FieldLabel>
                <Select value={kind} onValueChange={setKind}>
                  <SelectTrigger id="fb-kind" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {KINDS.map(([v, l]) => (
                        <SelectItem key={v} value={v}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              <Field className="w-56">
                <FieldLabel htmlFor="fb-ref">Job ref (optional)</FieldLabel>
                <Input id="fb-ref" placeholder="e.g. J-003" value={ref} onChange={(e) => setRef(e.target.value)} />
              </Field>
            </FieldGroup>
            <Field>
              <FieldLabel htmlFor="fb-text">Note</FieldLabel>
              <Textarea id="fb-text" placeholder="What should change?" value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            <Button type="submit" className="self-start">
              Save feedback
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="mt-3.5 flex flex-col gap-2.5">
        {(data ?? []).map((f) => (
          <Card key={f.id} size="sm">
            <CardHeader className="flex flex-row items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">{f.kind}</Badge>
              {f.ref && (
                <Link href={jobHref(f.ref)} className="text-success hover:underline">
                  {f.ref}
                </Link>
              )}
              <span className="ml-auto">{shortTs(f.ts)}</span>
            </CardHeader>
            <CardContent className="whitespace-pre-wrap">{f.text}</CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}
