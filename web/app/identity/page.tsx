"use client"

import { PageHeader } from "@/components/app-shell"
import { CopyButton } from "@/components/job-bits"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { display, useSettings, useStats } from "@/lib/api"

export default function Page() {
  const { data: settings } = useSettings()
  const { data: stats } = useStats()
  const d = display(stats)
  const I = settings?.identity ?? { status: "", identities: [], fields: [], steps: [] }

  return (
    <>
      <PageHeader
        title="1Password identities"
        description={`Vault ${d.vaultName}. One main Identity, plus variants where application forms differ. Nothing here is a password.`}
      />
      {!settings ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {I.status && (
            <Alert variant="warning" className="mb-3.5">
              <AlertDescription>
                <span>
                  <b>Status:</b> {I.status}
                </span>
              </AlertDescription>
            </Alert>
          )}
          <div className="grid items-start gap-3.5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Identity: {I.identities[0]?.name || d.legalName}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    {I.fields.map((f, i) => (
                      <TableRow key={i}>
                        <TableCell className="w-2/5 align-top whitespace-normal text-muted-foreground">
                          {f.label}
                          {f.section && <div className="text-xs">{f.section}</div>}
                        </TableCell>
                        <TableCell className="whitespace-normal">{f.value}</TableCell>
                        <TableCell className="w-20 text-right">{f.value && <CopyButton text={f.value} />}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <div className="flex flex-col gap-3.5">
              <Card>
                <CardHeader>
                  <CardTitle>Identities to create</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {I.identities.map((x) => (
                    <div key={x.name}>
                      <b>{x.name}</b>
                      <div className="text-sm text-muted-foreground">{x.use}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Steps</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="flex list-decimal flex-col gap-1.5 pl-5">
                    {I.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  )
}
