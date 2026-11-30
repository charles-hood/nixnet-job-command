---
name: job-boards-to-tracker
description: Run the job-board skills together as one sweep (Indeed, LinkedIn Top Applicant, Welcome to the Jungle/Otta, Wellfound, Cord, Haystack and the Hacker News "Who is hiring?" thread) and give one combined report of the roles added to NixNet Job Command. Use when the user asks to check all the job boards, do a job sweep or a daily job search, or names more than one board. For a single board use that board's own skill; for a single link use job-link-to-tracker.
---

# Job boards sweep

Run several board skills one after another and report once. This skill decides which boards run and in what order, and joins the results. Each board's own skill says how to read that board; do not repeat or replace its steps here.

Nothing is applied for, nobody is messaged, and no profile setting is changed on any board.

## 1. Load the rules once

Read the repository's `AGENTS.md` ("Job-search work" and "Scanning a job board") and call `GET /api/profile`. Every board uses the same profile, so do this once for the sweep.

## 2. Agree the boards

| Board | Skill | Needs a sign-in |
|---|---|---|
| Hacker News "Who is hiring?" | `hn-hiring-to-tracker` | no |
| Indeed | `indeed-jobs-to-tracker` | no |
| LinkedIn Top Applicant | `linkedin-top-applicant-tracker` | yes |
| Welcome to the Jungle (Otta) | `wttj-jobs-to-tracker` | yes |
| Wellfound | `wellfound-jobs-to-tracker` | yes |
| Cord | `cord-jobs-to-tracker` | yes |
| Haystack | `haystack-jobs-to-tracker` | yes |

Run the boards the user named. If they named none, ask one question before you open anything: which boards, and which of those they are signed in to. Leave out a board they are not signed in to and say so in the report. Do not probe for a sign-in.

## 3. Run them

For each board, read its `SKILL.md` and follow it from "Where to look" to the point where the roles are added and checked. Skip its own report: keep the rows for the combined one.

- Run the boards in the order of the table, one at a time. The boards share one browser, and each one adds its roles before the next starts, so `GET /api/lookup` catches a vacancy that two boards both carry.
- Hacker News needs no browser. If you can run a second agent, it may read that thread while the browser boards run; it must still look every role up immediately before adding it.
- A board that blocks you, shows a CAPTCHA or wants a login is stopped, not retried later in the sweep. Carry on with the next one.
- Keep to each board's own limit on how many adverts to read. If the user set a limit for the whole sweep, share it out, strongest boards for this candidate first.

## 4. Check across boards

When every board is done, `GET /api/jobs?status=To%20apply` and read the roles added today. Two roles at one company with near-identical titles are probably one vacancy: keep the one with the employer's own link, and set the other to `Closed` with `closed_reason` "Duplicate of <ref>". Nothing is deleted.

## 5. Report

One report for the sweep:

- a line per board: run, skipped or blocked, with how many adverts were read and how many roles were added;
- one table of every role added, sorted by score: board, role and ref, pay, location and arrangement, main gap, closing date;
- messages from companies that are waiting for a reply (Cord, Haystack), oldest first;
- roles dropped, with short reasons, grouped by board;
- the questions only the candidate can answer;
- a plain statement that nothing was applied for and nobody was messaged.
