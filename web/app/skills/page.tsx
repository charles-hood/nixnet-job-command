"use client"

import Link from "next/link"

import { PageHeader } from "@/components/app-shell"
import { CopyButton } from "@/components/job-bits"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useProfile, useSkills } from "@/lib/api"
import type { Skill } from "@/lib/types"

const mono = "font-mono text-xs text-mint"

const SHELVES: { kind: Skill["kind"]; title: string; blurb: string }[] = [
  {
    kind: "find",
    title: "Find and track roles",
    blurb: "These read a link, a job board or your job mail and add what is worth your time. They never start an application.",
  },
  {
    kind: "prepare",
    title: "Prepare an application",
    blurb: "These fill the form and stop on the final review page. You read it, and you click submit.",
  },
  { kind: "tool", title: "Tools the skills use", blurb: "Guides for other programs on your machine." },
]

function SkillRow({ skill }: { skill: Skill }) {
  const command = "/" + skill.name
  return (
    <li className="flex flex-col gap-1.5 border-t border-border pt-3 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-sm text-mint">{command}</code>
        <CopyButton text={command} label="COPY" size="xs" variant="ghost" />
      </div>
      <p>{skill.summary}</p>
      {skill.when && <p className="text-sm text-muted-foreground">{skill.when}</p>}
    </li>
  )
}

function Setup({ exampleProfile }: { exampleProfile: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Before you start</CardTitle>
        <CardDescription>A skill is a set of instructions for a coding agent such as Claude Code or Codex. The app does not run them; your agent does.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li>
            Keep this app running. The skills read and write your roles through its API.{" "}
            <Badge variant="secondary">running</Badge>
          </li>
          <li>
            Fill in <code className={mono}>profile.json</code> and your <Link href="/rules" className="underline underline-offset-4">profile rules</Link>
            . A skill stops if it finds the example profile.{" "}
            {exampleProfile ? <Badge variant="warning">still the example</Badge> : <Badge variant="secondary">done</Badge>}
          </li>
          <li>
            Start your agent in this repository’s folder. It finds the skills in <code className={mono}>.claude/skills/</code> and{" "}
            <code className={mono}>.agents/skills/</code> by itself.
          </li>
          <li>
            Give the agent a way to drive the browser you are signed in to. The board and form skills need it; the link, email and Hacker News
            skills do not.
          </li>
          <li>
            Type a command below, or ask in plain words: “track this link”, “check Indeed”, “check my job email”, “prepare my next application”.
          </li>
        </ol>
      </CardContent>
    </Card>
  )
}

export default function Page() {
  const { data } = useSkills()
  const { data: profile } = useProfile()
  return (
    <>
      <PageHeader title="Agent skills" description="What your coding agent can do with this app, and what to type to make it happen." />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="flex flex-col gap-3.5">
          <Setup exampleProfile={!!profile?.example_profile} />
          {!data.skills.length && (
            <Alert variant="warning">
              <AlertDescription>
                <span>
                  No skills were found in <code className={mono}>{data.dir}</code>. They ship with the repository; this install does not have that
                  folder.
                </span>
              </AlertDescription>
            </Alert>
          )}
          {SHELVES.map((shelf) => {
            const skills = data.skills.filter((s) => s.kind === shelf.kind)
            if (!skills.length) return null
            return (
              <Card key={shelf.kind}>
                <CardHeader>
                  <CardTitle>{shelf.title}</CardTitle>
                  <CardDescription>{shelf.blurb}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-3">
                    {skills.map((s) => (
                      <SkillRow key={s.name} skill={s} />
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
          <Card>
            <CardHeader>
              <CardTitle>What no skill does</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex list-disc flex-col gap-1.5 pl-5">
                <li>Submit an application. The form is filled and left on the review page.</li>
                <li>Accept terms, a privacy notice or a declaration, or answer a demographic question for you.</li>
                <li>Send a message, a reply, a connection request or an email.</li>
                <li>Solve a CAPTCHA or type a password.</li>
                <li>Say something about you that your profile, your resume or you did not supply.</li>
              </ul>
            </CardContent>
          </Card>
          <p className="text-sm text-muted-foreground">
            <code className={mono}>docs/skills.md</code> has an example for each skill. The skills are plain files in{" "}
            <code className={mono}>{data.dir}</code>, and the rules they all follow are in <code className={mono}>AGENTS.md</code>. The words
            “the candidate” in a description mean you.
          </p>
        </div>
      )}
    </>
  )
}
