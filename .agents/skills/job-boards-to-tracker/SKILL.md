---
name: job-boards-to-tracker
description: Scan startup and curated job boards (Welcome to the Jungle/Otta, Wellfound, Cord, Haystack, the Hacker News "Who is hiring?" thread) in the candidate's own browser, read the adverts that fit their profile, and add the worthwhile roles to NixNet Job Command without applying or messaging anyone. Use when the user asks to check those boards, scan "the other job boards" or "startup boards", or pastes a search URL from one of them. Use indeed-jobs-to-tracker for Indeed, linkedin-top-applicant-tracker for LinkedIn, and job-link-to-tracker for a single link.
---

# Job boards to tracker

Scan the boards, read the strongest adverts in full, and add one role per worthwhile vacancy. Never apply, and never click Apply, Request intro or Message, accept a conversation, or change a profile setting.

## 1. Load the rules

Read the repository's `AGENTS.md` ("Job-search work") and call `GET /api/profile`. The profile's `fit` block (pay floor, locations, kinds of role) and its rules and facts are the screen: what the candidate will not do, where they will not work, which skills are a confirmed "no".

## 2. Browser

Before you open a board that needs a sign-in, ask the user which boards to run and whether they are signed in. Do not probe for it. Hacker News needs no sign-in.

Use the candidate's own signed-in browser, in a new tab. If a board shows a login wall, a CAPTCHA or a bot check that one short wait and one retry do not clear, skip that board, note it in the report and carry on. Leave a few seconds between page loads.

## 3. Boards

Run every board unless the user names some. Take the role terms and locations from the profile, or from the URL the user pasted. `docs/ats-notes.md` has what is known about each board's layout.

| Board | Where to look |
|---|---|
| Welcome to the Jungle (Otta) | The signed-in matches page. Open search is closed to signed-out visitors. |
| Wellfound | `https://wellfound.com/role/l/<role>/<country>`. Check the posted age and the location of each listing first. |
| Cord | The signed-in discover feed and the inbox. Note inbound messages that are unanswered; do not reply. |
| Haystack | The signed-in jobs search and inbox. Cards have no page of their own. |
| Hacker News "Who is hiring?" | The current thread through the public Algolia API. Filter top-level comments by location and stack. |

For each board, collect `title | company | location | pay | link`, then ask the app about each one: `GET /api/lookup?url=<link>&company=<company>&role=<title>`. Skip what is `tracked`. For a company in `same_company`, read the tracked role: it may be the same vacancy found earlier on another board.

## 4. Read and screen

Read the promising adverts in full, ten to twenty across all boards. Drop a role, with the reason in your report, when:

- its core stack or specialism is one the profile does not support;
- its location or work authorisation rules it out;
- its pay is clearly below the profile's floor;
- its level is wrong, or the advert is too vague to judge.

A role with one gap the candidate could clear is kept, with the gap written down.

## 5. Add the roles

For each kept role, `POST /api/jobs` with the fields from the table in `AGENTS.md`:

- `source`: the board, the search or feed, and the date read, for example "Wellfound UK software engineer list, read 2026-01-12".
- `posting_url`: the board's link for the job, or the Hacker News comment permalink.
- A day rate goes in `comp`; leave `comp_max` out.
- A closing date, or an intro or email route, goes in `next_action` and `follow_up`.
- Below 70: `"stretch": true` with a `stretch_reason`.

Add an activity line to each saying where it was found and that nothing was applied for. Then check each link with `GET /api/lookup`: it should return exactly the role you added. Close the tab you opened.

## 6. Report

One table sorted by score: board, role and ref, pay, location and arrangement, main gap, closing date. Under it, the boards you skipped and why, the roles you dropped with short reasons, and the questions only the candidate can answer. State that nothing was applied for or replied to.

## 7. Keep the notes right

When a board has moved, changed layout or blocked you, correct its entry in `docs/ats-notes.md` and date it.
