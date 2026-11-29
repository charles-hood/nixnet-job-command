"use client"

import * as React from "react"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { AnswerCard } from "@/components/answer-card"
import { PageHeader } from "@/components/app-shell"
import { promptDialog } from "@/components/dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { api, useAnswers } from "@/lib/api"

const ALL = "__all"

export default function Page() {
  const { data: answers, mutate } = useAnswers()
  const [q, setQ] = React.useState("")
  const [cat, setCat] = React.useState(ALL)
  const cats = [...new Set((answers ?? []).map((a) => a.category))]
  const needle = q.toLowerCase()
  const list = (answers ?? []).filter(
    (a) => (cat === ALL || a.category === cat) && (!needle || (a.question + a.answer).toLowerCase().includes(needle))
  )

  const addAnswer = async () => {
    const question = await promptDialog({ title: "New answer", label: "Question", action: "Add" })
    if (!question?.trim()) return
    await api("/api/answers", { method: "POST", body: { question, answer: "", category: "Custom" } })
    mutate()
  }

  return (
    <>
      <PageHeader
        title="Answer library"
        description="Grounded in your profile. Amber cards need your review. Edit any answer in place; it saves when you click away."
      />
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Search answers"
          placeholder="Search questions and answers…"
          className="min-w-60 flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
        />
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger aria-label="Category" className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>All categories</SelectItem>
              {cats.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={addAnswer}>
          <PlusIcon data-icon="inline-start" />
          New answer
        </Button>
      </div>
      {!answers && <Skeleton className="h-64 w-full" />}
      <div className="flex flex-col gap-2.5">
        {list.map((a) => (
          <AnswerCard
            key={a.id}
            question={a.question}
            answer={a.answer}
            needsReview={!!a.needs_review}
            badges={
              <>
                <Badge variant="secondary">{a.category}</Badge>
                {!!a.used && <Badge variant="secondary">copied {a.used}×</Badge>}
              </>
            }
            copyProps={{ answerId: a.id, used: a.used }}
            onSave={async (text) => {
              await api("/api/answers/" + encodeURIComponent(a.id), { method: "PATCH", body: { answer: text } })
              toast("Saved")
              mutate()
            }}
          />
        ))}
      </div>
    </>
  )
}
