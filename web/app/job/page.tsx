"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

// /job?ref=J-001. Refs only exist at runtime, so this is one static page that reads the
// ref in the browser instead of a /job/[ref] route (static export can't pre-build those).
function JobPage() {
  const ref = useSearchParams().get("ref") ?? ""
  return (
    <>
      <PageHeader title={ref ? `Job ${ref}` : "Job"} />
      <NotPortedYet legacyHash={`#/job/${encodeURIComponent(ref)}`} />
    </>
  )
}

export default function Page() {
  return (
    <Suspense>
      <JobPage />
    </Suspense>
  )
}
