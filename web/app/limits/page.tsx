import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Company limits" description="Caps on how many roles to apply for at one company." />
      <NotPortedYet legacyHash="#/data" />
    </>
  )
}
