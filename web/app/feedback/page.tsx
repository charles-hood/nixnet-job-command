import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Feedback" description="Ideas, bugs and interview debriefs, kept in your local database." />
      <NotPortedYet legacyHash="#/feedback" />
    </>
  )
}
