import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Referrals and sources" description="Who sent what, and how it's going." />
      <NotPortedYet legacyHash="#/referrals" />
    </>
  )
}
