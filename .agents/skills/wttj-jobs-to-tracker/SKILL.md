---
name: wttj-jobs-to-tracker
description: Review the candidate's matches on Welcome to the Jungle (formerly Otta) in their own signed-in browser, read the adverts that fit their profile, and add the worthwhile roles to NixNet Job Command without applying. Use when the user asks to check Welcome to the Jungle, WTTJ or Otta, or pastes a link to its jobs pages. Use job-boards-to-tracker to run several boards in one go.
---

# Welcome to the Jungle jobs to tracker

Read the candidate's matches on Welcome to the Jungle and add one role per worthwhile vacancy. Never apply, save a job, or change the matching preferences.

Follow "Scanning a job board" in the repository's `AGENTS.md`, after reading "Job-search work" there and calling `GET /api/profile`. This file adds only what is particular to this board. Read its entry in `docs/ats-notes.md` first.

## Where to look

- The board needs a sign-in and finished matching onboarding. Open search is closed to signed-out visitors: the jobs pages send them to a "Match me to jobs" page. If you land there, stop and tell the candidate; onboarding is theirs to do.
- Signed in, read the matches feed at `app.welcometothejungle.com`. The feed is already filtered by the preferences the candidate set on the site, so it can differ from the profile in the app: screen against the profile, not against the board's own match label.
- Each match opens a job page with the stack, the pay band, the office policy and the company's size and funding. Read that page; the card leaves most of it out.

## Adding

- `posting_url`: the job page on Welcome to the Jungle. When the page links to the employer's own ATS, put that in `apply_url` and name the form in `ats`.
- `source`: "Welcome to the Jungle matches, read <date>".
- The board's match score is a discovery signal. Score the role yourself.
