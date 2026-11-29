import { PageHeader } from "@/components/app-shell"
import { NotPortedYet } from "@/components/placeholder"

export default function Page() {
  return (
    <>
      <PageHeader title="Answer library" description="Grounded in your profile. Amber cards need your review." />
      <NotPortedYet legacyHash="#/answers" />
    </>
  )
}
