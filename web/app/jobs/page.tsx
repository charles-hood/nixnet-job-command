import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Jobs" description="Every tracked role." />
      <NotPortedYet legacyHash="#/jobs" />
    </>
  )
}
