"use client"

// Promise-based confirm and prompt dialogs, replacing window.confirm / window.prompt from the
// original UI. <DialogHost /> is mounted once in the layout.
import * as React from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type Request =
  | { kind: "confirm"; title: string; description?: React.ReactNode; action?: string; destructive?: boolean; resolve: (v: boolean) => void }
  | { kind: "prompt"; title: string; description?: React.ReactNode; label: string; action?: string; initial?: string; resolve: (v: string | null) => void }

let push: ((r: Request) => void) | null = null

export function confirmDialog(o: { title: string; description?: React.ReactNode; action?: string; destructive?: boolean }) {
  return new Promise<boolean>((resolve) => (push ? push({ kind: "confirm", ...o, resolve }) : resolve(false)))
}

export function promptDialog(o: { title: string; description?: React.ReactNode; label: string; action?: string; initial?: string }) {
  return new Promise<string | null>((resolve) => (push ? push({ kind: "prompt", ...o, resolve }) : resolve(null)))
}

export function DialogHost() {
  const [req, setReq] = React.useState<Request | null>(null)
  const [value, setValue] = React.useState("")
  React.useEffect(() => {
    push = (r) => {
      setValue(r.kind === "prompt" ? (r.initial ?? "") : "")
      setReq(r)
    }
    return () => {
      push = null
    }
  }, [])

  const finish = (ok: boolean) => {
    if (!req) return
    if (req.kind === "confirm") req.resolve(ok)
    else req.resolve(ok ? value : null)
    setReq(null)
  }

  return (
    <AlertDialog open={!!req} onOpenChange={(o) => !o && finish(false)}>
      <AlertDialogContent>
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault()
            finish(true)
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{req?.title}</AlertDialogTitle>
            {req?.description && <AlertDialogDescription>{req.description}</AlertDialogDescription>}
          </AlertDialogHeader>
          {req?.kind === "prompt" && (
            <Field>
              <FieldLabel htmlFor="dialog-prompt">{req.label}</FieldLabel>
              <Input id="dialog-prompt" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
            </Field>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant={req?.kind === "confirm" && req.destructive ? "destructive" : "default"}
              onClick={(e) => {
                e.preventDefault()
                finish(true)
              }}
            >
              {req?.action ?? "OK"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
