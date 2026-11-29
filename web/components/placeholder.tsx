import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

// Stand-in until the page is ported (phase 3 of the Next.js plan).
export function NotPortedYet({ legacyHash }: { legacyHash: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Not ported yet</CardTitle>
        <CardDescription>
          This page still lives in the original UI at <code className="font-mono">/{legacyHash}</code>.
        </CardDescription>
      </CardHeader>
      <CardContent />
    </Card>
  )
}
