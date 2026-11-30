"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, refreshAll } from "@/lib/api"

export function GoalInput({ goal, id = "goal" }: { goal: number; id?: string }) {
  const [v, setV] = React.useState(String(goal))
  return (
    <form
      className="flex items-center justify-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const n = +v
        if (!n || n < 1) return toast("Set a goal of at least 1")
        await api("/api/settings", { method: "POST", body: { daily_goal: n, setup_goal: true } })
        toast("Goal saved")
        await refreshAll()
      }}
    >
      <Label htmlFor={id} className="text-sm font-normal text-muted-foreground">
        Daily goal
      </Label>
      <Input id={id} type="number" min={1} max={60} className="w-20" value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" size="sm" variant="outline">
        Save
      </Button>
    </form>
  )
}
