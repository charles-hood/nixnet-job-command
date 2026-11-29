import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Progress" description="Applications per day and the running total." />
      <NotPortedYet legacyHash="#/progress" />
    </>
  )
}
