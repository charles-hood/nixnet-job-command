import Link from "next/link"

import { PageHeader } from "@/components/app-shell"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="There's no page at this address." />
      <Button asChild>
        <Link href="/">Back to the dashboard</Link>
      </Button>
    </>
  )
}
