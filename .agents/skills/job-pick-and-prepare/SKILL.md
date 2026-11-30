---
name: job-pick-and-prepare
description: Choose the strongest role waiting in NixNet Job Command and prepare its live application up to the final review page, for the candidate to read and submit. Use when the user asks which tracked job to apply for, wants an application prepared, or asks for the pick-to-review workflow. Use a sourcing skill instead when new roles must be found.
---

# Pick a role and prepare its application

Take one tracked vacancy from comparison to a verified form waiting on its review page. Every claim has a source. **You never submit.** The candidate reads the review page and clicks submit.

## 1. Load the rules

Read the repository's `AGENTS.md` ("Job-search work") and call `GET /api/profile`. Then `GET /api/jobs?status=To%20apply` for the queue. The list is already in queue order, with starred and HOT roles first; a role with `company_paused` is waiting on a company limit or skip, so leave it.

## 2. Pick one role

Read the top of the queue in full (`GET /api/jobs/<ref>`) and compare on:

- must-have fit and unsupported requirements;
- work arrangement, location, pay, employment type and availability;
- how well the role matches the candidate's strongest evidence;
- how fresh the vacancy is, and any obvious blocker.

Choose one role, not a shortlist, unless the user asks for alternatives. Say why it wins and name any condition. Higher pay does not outweigh an unsupported legal, contracting, clearance, stack or attendance requirement. If the user named the role, that is the choice: check it and say what you found.

Recommending a role does not start its application. Go on to the live form only when the user asks you to prepare it.

## 3. Check the vacancy is still live

Open the role's `apply_url` in the candidate's own signed-in browser and confirm the title and the employer or recruiter match the tracked role. If the vacancy has gone, `PATCH` the role to `Closed` with `closed_reason: "Not accepting applications"`, add an activity line, and pick again.

## 4. Prepare the form

Read `docs/ats-notes.md` for the site you are on. Then:

1. Read every visible field and requirement before you fill anything.
2. Check prefilled values against the profile, and correct stale ones.
3. Upload the resume the profile names (`default_resume`, or the role's `resume_version`) through the file input. Confirm the file name shown and any size limit.
4. Use the role's `custom_answers` and the answer library (`GET /api/answers`) for long answers. Fit each to the question, keep its facts exact, and run it through `POST /api/profile/check`. An answer marked `needs_review` needs the candidate's eyes before it is used.
5. Answer screening questions only from the profile's facts. For a required unknown, ask the candidate, use their wording, and save a reusable answer with `POST /api/profile/facts`.
6. Leave voluntary demographic questions blank.
7. Leave optional signals alone: "top choice", recruiter messages, follows, alerts, profile updates.
8. Three different attempts at one field, then stop and ask the candidate to fill it. Report the field and what you tried.

Go forward until the final review page. Check every visible value, the chosen resume and every screening answer against its source.

## 5. Stop at review

Leave the browser on the review page. Give the candidate a compact summary of what will be sent:

- contact details and the resume file name;
- every screening answer, with its source;
- optional boxes left unticked;
- any consent, declaration or data-use notice the page shows, which is theirs to accept.

Tell them the form is ready for them to read and submit. Do not click Submit, Apply or Send, and do not accept the notice.

## 6. Record what happened

Now, before the candidate submits:

- `POST /api/jobs/<ref>/activity`: the platform, the resume used, the answers entered, what was left blank, and that the form is waiting on the review page.
- `PATCH /api/jobs/<ref>` with `resume_version`, and `next_action: "Read the review page and submit"`.

After the candidate says they submitted, read the page. Only when the site shows its own confirmation:

1. `PATCH /api/jobs/<ref>` with `status: "Applied"`, a `follow_up` date about two weeks out and a `next_action`. The app sets `date_applied`.
2. Add an activity line quoting the site's confirmation. Say which answers the candidate completed themselves: you did not see them, so they are not confirmed facts.
3. Save a confirmation screenshot to the role if you can, and the receipt link when the email arrives.

A spinner, a closed dialog or a changed page is not a confirmation. Read the page again; never submit to find out. If the application was cancelled or blocked, leave the status as it is and record only what happened.

## 7. Report

Say whether the form is waiting at review or was submitted by the candidate, which resume and answers are on it, what was left untouched, and the ref. Leave the browser on the clearest review or confirmation screen, and close only tabs you opened.
