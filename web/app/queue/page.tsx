import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Apply queue" description="The next role to apply for, with its answers ready to paste." />
      <NotPortedYet legacyHash="#/queue" />
    </>
  )
}
