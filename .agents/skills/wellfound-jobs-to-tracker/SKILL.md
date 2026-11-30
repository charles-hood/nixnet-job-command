---
name: wellfound-jobs-to-tracker
description: Search Wellfound (formerly AngelList Talent) in the candidate's own signed-in browser, read the startup adverts that fit their profile, and add the worthwhile roles to NixNet Job Command without applying. Use when the user asks to check Wellfound or AngelList jobs, or pastes a Wellfound search or role URL. Use job-boards-to-tracker to run several boards in one go.
---

# Wellfound jobs to tracker

Scan Wellfound's role lists and add one role per worthwhile vacancy. Never click Apply, and never send a note to a founder or recruiter.

Follow "Scanning a job board" in the repository's `AGENTS.md`, after reading "Job-search work" there and calling `GET /api/profile`. This file adds only what is particular to this board. Read its entry in `docs/ats-notes.md` first.

## Where to look

- Role lists live at `https://wellfound.com/role/l/<role>/<place>`, for example `/role/l/software-engineer/united-kingdom` or `/role/l/frontend-engineer/london`. Build them from the profile's kinds of role and locations. A role slug the site does not know redirects to the generic list for the place, so check the page heading before you trust the results.
- Read the posted age and the location on each card before anything else. Many listings are months old, and many need work authorisation for another country. Leave out cards older than a few weeks unless the candidate asks for them.
- A job link needs its slug: `/jobs/<id>-<title-slug>` works, `/jobs/<id>` alone returns 404. Keep the full link.
- A long job page can come back cut short when you read it with a script. Read the page text in parts, or look for the lines that carry the stack, the years, the office policy and the pay.

## Adding

- `posting_url`: the full job link with its slug.
- `source`: "Wellfound <role> in <place>, read <date>".
- Pay is often a wide band plus equity. Put it in `comp` as written; `comp_max` is the top of the salary band, without the equity.
- Note the company's stage and size in `fit_notes` when the page gives them: on this board they are part of the decision.
