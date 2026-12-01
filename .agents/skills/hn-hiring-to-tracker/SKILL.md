---
name: hn-hiring-to-tracker
description: Read the current Hacker News "Ask HN: Who is hiring?" thread through its public API, pick out the posts that fit the candidate's profile, and add the worthwhile roles to NixNet Job Command without emailing anyone. Use when the user asks to check Hacker News hiring, HN Who's Hiring or the monthly hiring thread. Use job-boards-to-tracker to run several boards in one go.
---

# Hacker News "Who is hiring?" to tracker

Read this month's thread and add one role per worthwhile post. Never email a poster, and never comment.

Follow "Scanning a job board" in the repository's `AGENTS.md`, after reading "Job-search work" there and calling `GET /api/profile`. This file adds only what is particular to this board. No sign-in and no browser are needed: both addresses below are public.

## Where to look

1. Find the thread: `https://hn.algolia.com/api/v1/search_by_date?query=%22Ask%20HN%3A%20Who%20is%20hiring%22&tags=story,author_whoishiring&hitsPerPage=1`. Check the title names the current month. Early in a month the newest thread can still be last month's: say which one you read.
2. Fetch every comment: `https://hn.algolia.com/api/v1/items/<thread id>`. The reply is large, so filter it in a script and do not read it whole.
3. Keep top-level comments only; replies are questions and chatter. By convention the first line is `Company | Role | Location | Remote or on-site | Pay`.
4. Filter on the first few hundred characters for the candidate's locations (and words such as "remote", "worldwide" or their region), and on the whole comment for the stack in their profile. Drop a post that limits remote work to a country they are not in.

## Adding

- One comment often lists several roles. Add the ones that fit, each as its own role, and name the role in `source`.
- `posting_url`: the comment's permalink, `https://news.ycombinator.com/item?id=<comment id>`. The `id` is what identifies the post, so keep it.
- `source`: "Hacker News Who is hiring? (<month year>), read <date>".
- `jd`: the comment text. When it links to a full advert, read that too, put the link in `apply_url` and add the advert to `jd`.
- A post usually gives a contact address or a founder's name. Put the route in `next_action` ("Email <address> with a resume"), and store a named person with `POST /api/jobs/<ref>/contacts`. Nothing is sent.
- Pay is often missing. Leave `comp` out and write it down as a question for the candidate.
