import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Stretch queue" description="Long-shot roles, kept apart from the main queue." />
      <NotPortedYet legacyHash="#/stretch" />
    </>
  )
}
