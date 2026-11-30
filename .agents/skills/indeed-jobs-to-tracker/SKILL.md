---
name: indeed-jobs-to-tracker
description: Search Indeed in the candidate's own browser, shortlist roles that fit their profile, read each full advert, and add the worthwhile ones to NixNet Job Command without applying. Use when the user asks to find, check or scan jobs on Indeed, or pastes an Indeed search URL. Use job-link-to-tracker for a single job link.
---

# Indeed jobs to tracker

Scan Indeed, read the strongest adverts in full, and add one role per worthwhile vacancy. Do not apply, click "Apply now", or send a message.

## 1. Load the rules

Read the repository's `AGENTS.md` ("Job-search work") and call `GET /api/profile`. The `fit` block, the rules and the confirmed facts drive the screening: the pay floor, the locations, and the skills the candidate has said no to.

## 2. Browser

Use the candidate's own browser. Read `docs/ats-notes.md` for Indeed first. The short version:

- A scripted request gets a bot-check page. Open search pages and job pages in the tab and read them there.
- After quick page loads Indeed may ask for verification. Wait a few seconds and load again. If it stays, or a CAPTCHA appears, stop and ask the user. Never solve one.
- Leave about six seconds between searches.

## 3. Collect

If the user pasted a search URL, open it. Otherwise build searches from the profile: its kinds of role as queries, its locations as places, on the candidate's country's Indeed site (`uk.indeed.com`, `www.indeed.com` and so on).

A broad query such as "engineer" returns mostly unrelated trades, so run several targeted ones and read a second page (`&start=10`) where the first was useful.

From each results page take the job key (`jk`), title, company, location and pay of every card whose title could fit. One advert is often listed under several keys, and one role under two titles: keep one of each.

Ask the app about each: `GET /api/lookup?url=https://<site>/viewjob?jk=<jk>&company=<company>&role=<title>`. Skip what is `tracked`. For a company in `same_company`, read the tracked role and skip the new one if it is the same vacancy.

## 4. Read and screen

Pick the eight to fifteen most promising titles and read each advert at `https://<site>/viewjob?jk=<jk>`. Drop a role, with the reason in your report, when:

- it is not a live vacancy (a "register your interest" listing, a talent pool);
- its core stack is one the profile does not support;
- its location is ruled out;
- the advert is a generic duty list with no stack;
- its pay is clearly below the profile's floor.

Keep a role with one gap the candidate could clear, such as an unconfirmed clearance, more office days than they prefer, or a secondary language. Write the gap down.

## 5. Add the roles

For each kept role, `POST /api/jobs` with the fields from the table in `AGENTS.md`:

- `posting_url`: `https://<site>/viewjob?jk=<jk>`. The job key is what identifies the posting, so keep it in the link.
- `source`: "Indeed (job key <jk>), '<query>' in <place>, read <date>".
- `ats`: "Indeed", or the employer's own form when the advert sends you there.
- A day rate goes in `comp`; leave `comp_max` out.
- A closing date or an email route goes in `next_action` and `follow_up`.
- Below 70: `"stretch": true` with a `stretch_reason`.

Add an activity line to each. Then check every job key with `GET /api/lookup`: each should return the one role you added. Close the tab you opened.

## 6. Report

A table sorted by score: role and ref, pay, location and arrangement, main gap, closing date. Under it, the roles you skipped with a short reason, then the questions only the candidate can answer. State that nothing was applied for.
