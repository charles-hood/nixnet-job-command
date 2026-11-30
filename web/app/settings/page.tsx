"use client"

import Link from "next/link"

import { PageHeader } from "@/components/app-shell"
import { GoalInput } from "@/components/goal-input"
import { SetupChecklist } from "@/components/setup-checklist"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { display, useStats } from "@/lib/api"
import { SETTINGS_PAGES } from "@/lib/nav"

export default function Page() {
  const { data: stats } = useStats()
  const d = display(stats)
  return (
    <>
      <PageHeader title="Settings" description="Your setup, the identity that fills forms, company limits, and your data." />
      <div className="flex flex-col gap-5">
        <SetupChecklist where="settings" />

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Daily goal</CardTitle>
              <CardDescription>The meter in the top bar and the ring on Progress count toward this.</CardDescription>
            </CardHeader>
            <CardContent>{stats && <GoalInput key={stats.goal} goal={stats.goal} id="settings-goal" />}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Name, work history and proof points come from <code className="font-mono text-xs text-mint">profile.json</code>. Edit it
                and restart the app.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-[8rem_1fr] gap-y-1.5 font-mono text-[13px]">
              <span className="text-muted-foreground">name</span>
              <span>{d.displayName}</span>
              <span className="text-muted-foreground">legal name</span>
              <span>{d.legalName}</span>
              <span className="text-muted-foreground">resume</span>
              <span>{d.defaultResume}</span>
              <span className="text-muted-foreground">vault</span>
              <span>{d.vaultName}</span>
            </CardContent>
          </Card>
        </div>

        <nav aria-label="Settings pages" className="grid gap-3 sm:grid-cols-2">
          {SETTINGS_PAGES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="group flex flex-col gap-1 rounded-xl border bg-card p-5 transition-colors hover:border-mint/40 hover:bg-accent/40"
            >
              <span className="flex items-center gap-2 font-heading text-lg font-semibold">
                {p.label}
                <span className="font-mono text-mint opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">
                  →
                </span>
              </span>
              <span className="text-sm text-muted-foreground">{p.blurb}</span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  )
}
