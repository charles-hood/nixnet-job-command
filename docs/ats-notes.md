# Notes on application sites

What agents and people have learned about individual job sites and application forms while preparing applications with this app. Each note carries the date it was seen, because sites change. When a site behaves differently, correct the note and date it.

None of this is a way around a site's rules. An agent prepares the form and stops at review; the candidate submits. If a site blocks automation, hand that step to the candidate.

## Any form

- Read every visible field before filling the first one. Required fields are not always marked the same way.
- Check each value after you enter it, and again on the review page. A field can show a value the form never registered.
- Three different input methods for one field, then stop and ask the candidate.
- Use the file input for the resume. Clicking Upload or Browse opens a native picker that an agent cannot drive.
- If the candidate takes over, read the page before you act again. Record which answers they completed themselves: you did not see them, so they are not confirmed facts.

## Ashby (`jobs.ashbyhq.com`)

- Each field sits in `.ashby-application-form-field-entry`, and a required label has a class containing `_required_` (2026-10).
- A correct `.value` does not prove the form registered it. If Submit answers "Missing entry for required field", nothing was sent: re-enter the field through the native value setter and dispatch `input` and `change` events, click toggles at screen coordinates, and type any field still rejected (2026-10).
- A fetch of the advert returns a JavaScript shell. Read it in the browser.

## Dover (`jobs.dover.com`)

- The form carries a hidden Cloudflare Turnstile. An agent's click on Apply gives no confirmation and no error; the candidate's own click works. The final click is theirs anyway (2026-11).

## LinkedIn

- The Easy Apply dialog is a modal over the job page. Reading the page text returns the job page, not the modal: read the modal itself. The progress bar shows `n/N` pages; some jobs use one scrolling page with no Review step, and that page is the review page (2026-11).
- LinkedIn prefills answers saved from earlier forms. Check each one against the profile.
- When the browser window is hidden behind another window, LinkedIn draws lists lazily and cards stay blank. Bring the window forward (2026-11).
- Leave "Follow company" and "Mark as top choice" alone. Closing a part-filled dialog offers Save or Discard: Save keeps the draft for the candidate.
- A "You'd be a top applicant" badge is a ranking by LinkedIn, not evidence of fit.

## Indeed

- A scripted request for a search page or a job page gets a bot-check page. Read both by opening them in the browser (2026-11).
- "Additional Verification Required" can appear after quick page loads. Wait a few seconds and load again. If it stays, or a CAPTCHA appears, stop and ask the candidate.
- One advert is often listed under several job keys, and one role under two titles. The job key (`jk=`) in the link is what identifies a posting.
- `#jobDescriptionText` is sometimes missing on a job page. Read the page text instead.

## Wellfound

- A job link needs its slug: `/jobs/<id>` alone returns 404, `/jobs/<id>-<title-slug>` works (2026-11).
- Many listings are old or need work authorisation for another country. Check the posted age and the location before reading further.

## Welcome to the Jungle (Otta)

- Open search is gone for signed-out visitors; results come from the signed-in matches page after onboarding (2026-11).

## Cord

- The banner counting accepted message requests is cumulative. Check message dates instead.
- Track inbound messages that have not been answered. Do not reply or send a request.

## Haystack

- Cards are not links and a role has no page of its own. Use the search address as the link and name the card in the notes. The lookup treats a shared link as the same role only when the company or the title also matches.

## Hacker News "Who is hiring?"

- `https://hn.algolia.com/api/v1/search_by_date?query=%22Ask%20HN%3A%20Who%20is%20hiring%22&tags=story,author_whoishiring&hitsPerPage=1` gives the current thread; `https://hn.algolia.com/api/v1/items/<id>` returns every comment. Both are public.
- Use the comment's permalink (`https://news.ycombinator.com/item?id=<comment id>`) as the posting link, and note any contact address the poster gives.
