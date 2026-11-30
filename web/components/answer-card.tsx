"use client"

import * as React from "react"

import { CopyButton } from "@/components/job-bits"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

// One question and answer with a COPY button. With `onSave` the answer is editable and saves when
// you click away, like the original UI. Amber cards need your review before you paste them.
export function AnswerCard({
  question,
  answer,
  needsReview,
  badges,
  note,
  onSave,
  copyProps,
  copied,
  className,
}: {
  question: React.ReactNode
  answer: string
  needsReview?: boolean
  badges?: React.ReactNode
  note?: React.ReactNode
  onSave?: (text: string) => Promise<void> | void
  copyProps?: Partial<React.ComponentProps<typeof CopyButton>>
  copied?: boolean
  className?: string
}) {
  const [text, setText] = React.useState(answer)
  // Take a fresh value from the server unless the user is mid-edit.
  const editing = React.useRef(false)
  React.useEffect(() => {
    if (!editing.current) setText(answer)
  }, [answer])

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-3.5",
        needsReview ? "border-warning/40 bg-warning/5" : copied ? "border-mint/30 bg-accent/30" : "bg-background/40",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 font-semibold">
          {needsReview && <Badge variant="warning">NEEDS REVIEW</Badge>}
          <span>{question}</span>
          {badges}
          {copied && <span className="font-mono text-[11px] font-normal text-mint">✓ copied</span>}
        </div>
        <CopyButton text={() => text} {...copyProps} />
      </div>
      {note && <div className="text-sm text-warning">{note}</div>}
      {onSave ? (
        <Textarea
          aria-label="Answer"
          value={text}
          onFocus={() => (editing.current = true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={async () => {
            editing.current = false
            if (text !== answer) await onSave(text)
          }}
          className="min-h-0 resize-none border-transparent bg-transparent px-0 py-0 text-[0.95rem] dark:bg-transparent focus-visible:border-ring focus-visible:px-2 focus-visible:py-1.5"
        />
      ) : (
        <div className="whitespace-pre-wrap text-foreground/85">{text}</div>
      )}
    </div>
  )
}
