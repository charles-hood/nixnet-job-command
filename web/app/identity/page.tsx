import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="1Password identity" description="The portable identity sheet for application forms." />
      <NotPortedYet legacyHash="#/identity" />
    </>
  )
}
