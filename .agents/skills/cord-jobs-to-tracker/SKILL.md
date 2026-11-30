---
name: cord-jobs-to-tracker
description: Review Cord's discover feed and inbox in the candidate's own signed-in browser, read the roles that fit their profile, record unanswered messages from companies, and add the worthwhile roles to NixNet Job Command without replying or sending a request. Use when the user asks to check Cord, or pastes a cord.com link. Use job-boards-to-tracker to run several boards in one go.
---

# Cord jobs to tracker

Read Cord's feed and the candidate's inbox there, and add one role per worthwhile vacancy. Cord works by messaging: never send a message request, reply, accept or decline a conversation, or change the profile.

Follow "Scanning a job board" in the repository's `AGENTS.md`, after reading "Job-search work" there and calling `GET /api/profile`. This file adds only what is particular to this board. Read its entry in `docs/ats-notes.md` first.

## Where to look

- Cord needs a sign-in. Signed out, the home page shows "Sign in": stop and ask the candidate.
- The job feed is `https://cord.com/candidate/discover`. Each role opens a page with the stack, the pay, the remote policy and how quickly the hiring contact usually answers.
- The inbox is `https://cord.com/candidate/messages`. Read it every run. A company that wrote first is the strongest lead on this board.
- The banner that counts companies who accepted a message request is a running total from the day the account was opened. Go by the dates on the messages.

## Adding

- `posting_url`: the role's page in the discover feed.
- `source`: "Cord discover feed, read <date>", or "Cord inbox, message of <date>" for a role a company wrote about.
- For an unanswered message from a company: add or update the role, set `next_action` to "Reply to <name> at <company> on Cord" with a `follow_up` date, and add an activity line with the date of the message and what it said in a sentence. Store the sender with `POST /api/jobs/<ref>/contacts`. The candidate writes the reply.

## Report

Lead the report with the unanswered messages, oldest first, before the table of new roles.
