"use client"

// ⌘K command bar. Type to jump anywhere, find a role, or run a short command:
//   paste a link      → add that role
//   add               → add a role by hand
//   goal 6            → set today's goal
//   anything else     → matching roles, pages, and "search the pipeline for …"
import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { draftFromUrl, looksLikeUrl, openAddJob } from "@/components/add-job"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { api, refreshAll, useJobs } from "@/lib/api"
import { jobHref, jobMatches } from "@/lib/jobs"
import { NAV, SETTINGS_PAGES } from "@/lib/nav"
import { cn } from "@/lib/utils"

interface Item {
  id: string
  group: string
  label: React.ReactNode
  hint?: string
  run: () => void
}

let openFn: ((q?: string) => void) | null = null
export function openCommandBar(q?: string) {
  openFn?.(q)
}

const PAGES = [
  ...NAV.map((n) => ({ href: n.href, label: n.label, words: n.label })),
  { href: "/stretch", label: "stretch queue", words: "stretch queue weak fit" },
  { href: "/referrals", label: "referrals", words: "referrals warm leads friends" },
  ...SETTINGS_PAGES.map((p) => ({ href: p.href, label: p.label.toLowerCase(), words: p.label.toLowerCase() + " settings" })),
]

export function CommandBar() {
  const router = useRouter()
  const { data: jobs } = useJobs()
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState("")
  const [sel, setSel] = React.useState(0)
  const listRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    openFn = (initial) => {
      setQ(initial ?? "")
      setSel(0)
      setOpen(true)
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        openFn?.()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => {
      openFn = null
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  const close = () => setOpen(false)
  const go = (href: string) => {
    close()
    router.push(href)
  }

  const items: Item[] = React.useMemo(() => {
    const t = q.trim()
    const low = t.toLowerCase()
    const out: Item[] = []
    if (looksLikeUrl(t)) {
      const d = draftFromUrl(t)
      out.push({
        id: "add-url",
        group: "add",
        label: (
          <>
            Add role from this link{d.company ? <span className="text-muted-foreground"> · {d.company}</span> : null}
          </>
        ),
        hint: d.ats ?? "link",
        run: () => {
          close()
          openAddJob(d)
        },
      })
      return out
    }
    const goal = low.match(/^goal\s+(\d{1,2})$/)
    if (goal) {
      const n = +goal[1]
      out.push({
        id: "goal",
        group: "command",
        label: `Set today's goal to ${n}`,
        hint: "goal",
        run: async () => {
          close()
          if (n < 1) return toast("Set a goal of at least 1")
          await api("/api/settings", { method: "POST", body: { daily_goal: n, setup_goal: true } })
          toast("Goal set to " + n)
          await refreshAll()
        },
      })
    }
    if (!low || "add a role job new".includes(low) || low.startsWith("add"))
      out.push({
        id: "add",
        group: "command",
        label: "Add a role",
        hint: "add",
        run: () => {
          close()
          openAddJob()
        },
      })
    for (const p of PAGES)
      if (!low || p.words.includes(low))
        out.push({ id: "p" + p.href, group: "go to", label: p.label, hint: p.href, run: () => go(p.href) })
    if (low && jobs) {
      for (const j of jobs.filter((x) => jobMatches(x, t)).slice(0, 6))
        out.push({
          id: "j" + j.ref,
          group: "roles",
          label: (
            <>
              <b>{j.company}</b> <span className="text-muted-foreground">{j.role}</span>
            </>
          ),
          hint: j.ref + " · " + j.status.toLowerCase(),
          run: () => go(jobHref(j.ref)),
        })
      out.push({
        id: "search",
        group: "roles",
        label: <>Search the pipeline for &ldquo;{t}&rdquo;</>,
        hint: "pipeline",
        run: () => {
          try {
            localStorage.setItem("jobsFilter", JSON.stringify({ q: t }))
          } catch {}
          go("/jobs")
        },
      })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, jobs])

  const active = Math.min(sel, Math.max(0, items.length - 1))
  React.useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])

  let lastGroup = ""
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Command bar</DialogTitle>
        <DialogDescription className="sr-only">Jump to a page, find a role, or paste a job link to add it.</DialogDescription>
        <div className="flex items-center gap-3 border-b px-4">
          <span className="font-mono font-bold text-mint" aria-hidden="true">
            &gt;
          </span>
          <input
            autoFocus
            aria-label="Command"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
            aria-activedescendant={items[active] ? "cmd-" + items[active].id : undefined}
            className="h-14 flex-1 bg-transparent font-mono text-[15px] outline-none placeholder:text-muted-foreground"
            placeholder="paste a job link, or type: queue · add · goal 6 · acme"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSel(0)
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setSel((s) => Math.min(items.length - 1, s + 1))
              } else if (e.key === "ArrowUp") {
                e.preventDefault()
                setSel((s) => Math.max(0, s - 1))
              } else if (e.key === "Enter") {
                e.preventDefault()
                items[active]?.run()
              }
            }}
          />
          <kbd className="rounded border border-input px-1.5 font-mono text-[11px] text-muted-foreground">esc</kbd>
        </div>
        <div ref={listRef} id="cmd-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!items.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches. Try a company name.</p>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? it.group : null
            lastGroup = it.group
            return (
              <React.Fragment key={it.id}>
                {head && <div className="px-3 pt-2 pb-1 font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{head}</div>}
                <div
                  id={"cmd-" + it.id}
                  data-i={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setSel(i)}
                  onClick={it.run}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
                    i === active ? "bg-accent text-foreground" : "text-foreground/90"
                  )}
                >
                  <span className={cn("font-mono text-mint", i === active ? "opacity-100" : "opacity-0")} aria-hidden="true">
                    ▸
                  </span>
                  <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  {it.hint && <span className="shrink-0 font-mono text-xs text-muted-foreground">{it.hint}</span>}
                </div>
              </React.Fragment>
            )
          })}
        </div>
        <div className="flex gap-4 border-t px-4 py-2 font-mono text-[11px] text-muted-foreground">
          <span>↑↓ move</span>
          <span>⏎ run</span>
          <span className="ml-auto">tip: paste a job link anywhere in the app to add it</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
