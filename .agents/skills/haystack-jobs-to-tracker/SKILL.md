---
name: haystack-jobs-to-tracker
description: Search Haystack (haystackapp.io) in the candidate's own signed-in browser, read the roles that fit their profile, and add the worthwhile ones to NixNet Job Command without applying or replying. Use when the user asks to check Haystack, or pastes a haystackapp.io link. Use job-boards-to-tracker to run several boards in one go.
---

# Haystack jobs to tracker

Read Haystack's job search and inbox, and add one role per worthwhile vacancy. Never click Apply, Decline or a paid-plan button, and never reply in the inbox.

Follow "Scanning a job board" in the repository's `AGENTS.md`, after reading "Job-search work" there and calling `GET /api/profile`. This file adds only what is particular to this board. Read its entry in `docs/ats-notes.md` first.

## Where to look

- Haystack needs a sign-in. The feed is `https://haystackapp.io/app/jobs` and the inbox is `https://haystackapp.io/app/inbox`.
- The default feed is filtered by the titles, the country and the pay the candidate saved on the site. Start there. `?q=<term>` searches by keyword but can drop the saved location and return roles from other countries, so check the location on every card it returns. If the default feed fails to load, a keyword search is the fallback.
- Cards are not links, and a role has no page of its own. Read the cards from the page text, then press the card's title to open the details panel, which holds the full advert.
- The feed mostly shows roles that are also on other boards. Look every company up before you read further.

## Adding

- `posting_url`: the address of the search or feed you found the card on. It is shared by every card on the page, so name the card in `source`: "Haystack feed, card '<title> at <company>', read <date>". The lookup treats a shared link as the same role only when the company or the title also matches, so send all three.
- When the details panel links to the employer's own posting, put that in `apply_url`: it is the better link to keep.
- An unanswered message in the inbox goes on the role as `next_action` with a `follow_up` date and an activity line. The candidate writes the reply.
