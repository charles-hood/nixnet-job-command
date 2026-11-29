"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { MenuIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useStats } from "@/lib/api"
import { legacyHashToPath, NAV } from "@/lib/nav"
import { cn } from "@/lib/utils"

function NavLinks({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const pathname = usePathname()
  const current = pathname === "/job" ? "/jobs" : pathname
  return (
    <nav className={className}>
      {NAV.map((n) => (
        <Button
          key={n.href}
          asChild
          variant="ghost"
          size="sm"
          className={cn("justify-start text-muted-foreground", current === n.href && "bg-accent text-foreground")}
        >
          <Link href={n.href} onClick={onNavigate} aria-current={current === n.href ? "page" : undefined}>
            {n.label}
          </Link>
        </Button>
      ))}
    </nav>
  )
}

function TodayPill() {
  const { data } = useStats()
  if (!data) return null
  return (
    <div className="text-sm whitespace-nowrap text-muted-foreground" title="Applied today vs. goal">
      Today: <b className="text-success">{data.applied_today}</b> / {data.goal} applied · streak{" "}
      <b className="text-success">{data.streak}</b>
    </div>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data } = useStats()
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  // Keep old bookmarks (#/queue, #/job/J-001) working.
  React.useEffect(() => {
    const to = legacyHashToPath(window.location.hash)
    if (to) router.replace(to)
  }, [router])

  // Branding is a runtime setting (config `app_name`, `favicon`); the old index.html got these
  // from server-side placeholders.
  React.useEffect(() => {
    if (data?.app_name) document.title = data.app_name
  }, [data?.app_name])
  React.useEffect(() => {
    if (!data?.favicon) return
    document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']").forEach((l) => (l.href = data.favicon))
  }, [data?.favicon])

  return (
    <>
      <header data-app-header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="flex items-center gap-4 px-5 pt-2.5 pb-2.5 md:pb-1">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap text-foreground">
            {/* The logo is a runtime setting served by the backend, so a plain img. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data?.logo || "/logo.svg"} alt="" className="size-9" />
            <span className="flex flex-col leading-tight">
              <b>{data?.app_name ?? "NixNet Job Command"}</b>
              <small className="text-xs text-muted-foreground">{data?.brand ?? "nixfred"}</small>
            </span>
          </Link>
          <div className="ml-auto hidden sm:block">
            <TodayPill />
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="ml-auto sm:ml-0 md:hidden" aria-label="Menu">
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <NavLinks className="flex flex-col gap-1 px-4" onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>
        <NavLinks className="hidden gap-1 overflow-x-auto px-4 pb-2 md:flex" />
      </header>
      <main className="mx-auto max-w-7xl px-5 pt-6 pb-20">{children}</main>
    </>
  )
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-5 flex flex-col gap-1">
      <h1 className="text-2xl font-bold" id="pageTop" tabIndex={-1}>
        {title}
      </h1>
      {description && <p className="text-muted-foreground">{description}</p>}
    </div>
  )
}
