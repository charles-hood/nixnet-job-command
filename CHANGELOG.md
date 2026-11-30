# Changelog

## Unreleased

- Alerts: the title triage rules can come from config (#8). An optional `[alerts]` section in `config.toml` sets the target titles that join the apply queue (`[alerts.main]`, with its own `no_match_reason`), changes or turns off a built-in Stretch rule by name (`junior`, `clearance`, `agency`, `leadership`; `enabled = false`, or an `unless` exception), and adds new Stretch rules. With no section, triage is exactly what it was. A pattern that does not compile is reported at startup and ignored, so it cannot break an ingest. No API change
- Alerts: pay lines in pounds and euros are read from LinkedIn and Built In alerts (`£70K/yr - £90K/yr`), not only dollars, and no longer end up as the location
- Config: on Python 3.9 and 3.10 the built-in reader now applies backslash escapes in double-quoted strings, as `tomllib` does, so a pattern reads the same on every Python. Single-quoted strings are taken as written

## 0.5.1 — 2026-11-30

Thanks to @charles-hood (PRs #4 to #6: dashboard timezone, alert docs, answers without posting text) and @perminder-klair (PR #7, the 0.3.8 security fixes), merged today.

- STAR: a role can be starred so it never gets lost. `starred` is a real boolean on every job (false by default), returned by `GET /api/jobs` and `GET /api/jobs/<ref>`, set with `PATCH /api/jobs/<ref> {"starred": true|false}`, and filterable with `GET /api/jobs?starred=1`
- Starred roles always sort first, above HOT and above the `newest_best` score, in both queue orders, and keep that place through every re-score and `queue_rank` renumbering. Only the web app can move a starred role to Stretch; an API caller with another `X-Actor` gets a 400
- UI: a gold star toggle on every row of the Jobs list, on the job page and on the apply queue card; a ★ Starred page in the nav; a "Starred only" filter on the Jobs list. The Jobs list "fit" filter also redraws on change now
- Fix: a partial PATCH can no longer touch the computed fields `company_paused`, `pause_until` and `pause_reason` (they come from the company skip list and apply limits), and `GET /api/jobs/<ref>` and the PATCH answer now include them, so a single job shows the same pause state as the list

## 0.5.0 — 2026-11-29

A redesign of the UI. Same server, API and database; nothing to migrate.

- Six tabs, each on a number key: today (1), queue (2), pipeline (3), progress (4), answers (5), settings (6). Stretch lives under queue, the job page and Referrals under pipeline, and 1Password identity, company limits, data and feedback under settings
- Today replaces the dashboard: the next role with its answers, contacts and resume checked, a 14-day streak, what needs you, and a first-run setup checklist (profile, goal, identity, first real role, clearing the example roles, first apply session). The checklist ticks the goal and identity steps for anyone who has already applied to a real role, and can be hidden
- ⌘K opens a command bar: jump to a page, find a role, set a goal, or paste a job link. Pasting a link anywhere outside a text box opens Add a role
- The queue is three columns: the steps on the left, answers in the middle (`c` copies the next one), the brief and contacts on the right
- A terminal-style look with bundled Inter, Space Grotesk and JetBrains Mono, so it still works offline
- `/api/stats` reports a `setup` block (example profile, example and real roles, real applications) for the checklist
- Fix: the root `.gitignore` rule `data/` also matched `web/app/data/` and `app/static/data/`, so the Data page's source was never committed and a fresh clone built without it. The rule is now `/data/`

## 0.4.0 — 2026-11-29

A new UI. Same server, same API, same database: nothing to migrate, and `make run` still needs only Python.

- The UI is rebuilt in Next.js (TypeScript, Tailwind, shadcn/ui) from source in `web/`, and ships prebuilt in `app/static/`. Every page and action carries over. Node is needed only to change the UI; see `web/README.md`
- Pages have real addresses: `/queue`, `/jobs`, `/job?ref=J-001` and so on. Old `#/queue`, `#/queue/J-001` and `#/job/J-001` bookmarks redirect
- Company apply limits move from Data & API to their own Limits page
- The Progress card shows daily applications and the running total as two charts instead of one chart with two y-axes, which was easy to misread. Charts have hover tooltips
- Browser `confirm()` and `prompt()` pop-ups are now in-app dialogs. The amber review label reads "Needs review"
- `static_overlay` still replaces individual files such as `logo.svg` and `favicon.svg`, but no longer the UI's scripts or styles, which are now a compiled build. A custom `favicon` setting is applied at runtime
- Server: pages resolve by path (`/queue` serves `queue.html`), unknown paths get the UI's 404 page with status 404, hashed UI assets are cached (`immutable`) while pages and the API stay `no-store`, and `.txt` is served as `text/plain`
- New `dev_origins` setting (or `NJC_DEV_ORIGINS`) for a UI dev server that proxies `/api`: extra origins allowed to write, loopback `http(s)` only. `NJC_STATIC_OVERLAY` sets `static_overlay` from the environment
- CI: server tests on Python 3.9 and 3.13, and a UI job that lints, typechecks and fails when the committed `app/static/` does not match a fresh build

## 0.3.8 — 2026-11-28

Security fixes. Upgrade if you run the app in a browser you also use for the web.

- Cross-site writes are refused. A browser lets any web page send a plain-text POST to `localhost` without asking first, and the server read every body as JSON, so a page you visited could add jobs, change settings or overwrite answers. Writes that carry an `Origin` header must now come from the app's own origin; requests without one (curl, agents, scripts) work as before
- DNS rebinding is blocked. Requests whose `Host` is not localhost, a bind address or a name in the new `allowed_hosts` setting get 403. Add your tailnet or LAN name to `allowed_hosts` if you open the app by name
- Refs may only use letters, digits and `-`, and answer ids also `_` (max 64). Create returns 400 and import lists what it skipped under `rejected`
- The front end escapes every ref and id it writes into the page, and links from job data open only as `http(s):` or `mailto:`, never `javascript:`. Together with the fixes above, this closes a path where a crafted job could run script inside the app

## 0.3.7 — 2026-11-26

- Queue order: new `queue_order` setting. `"manual"` (the default) keeps the stored order. `"newest_best"` ranks every role by fit score plus a freshness bonus on every read, with HOT roles always first, so a new strong role rises and a stale one sinks without hand re-ranking. Unscored roles use a tier stand-in; "posted" dates, LinkedIn relative ages ("2 weeks ago") and the day we found the role are all understood
- The job page shows the live queue number

## 0.3.6 — 2026-11-25

Three community fixes from @charles-hood, merged as PRs #1 to #3. Thank you.

- Config: on Python 3.9 and 3.10 the built-in config reader no longer splits quoted values on commas or cuts them at a `#` (for example `"Portland, OR"` stays one item)
- Alerts: roles read from Dice and Built In emails are labelled "Dice job alert" and "Built In job alert" instead of "LinkedIn job alert"; a `source` sent in the ingest request still wins
- README: the quick start `cd` matches the cloned folder name

## 0.3.5 — 2026-11-25

- The Apply queue and Dashboard no longer list companies you skipped (paused). They were one banner card each and pushed the first role off the screen. Apply-limit banners (for example 3/3 used) still show. A skipped company's roles still leave the queue, the header count still says how many are paused, and Resume company stays on that company's own job page

## 0.3.4 — 2026-11-25

- The space-and-punctuation-ignoring search pass now runs only when the search text itself has a space or punctuation, so a short word such as "neo" no longer matches across word boundaries

## 0.3.3 — 2026-11-25

- Jobs: the status, fit, source and tier dropdowns are no longer remembered between
  visits, so a filter left over from earlier (for example "To apply") can never
  hide a role you applied to. Only the search text and sort order are kept
- Search ignores spaces and punctuation as a second pass, so "neo 4j" and
  "neo-4j" find "Neo4j"

## 0.3.2 — 2026-11-25

- Job alerts now read Dice and Built In emails as well as LinkedIn. Send the email
  text to `POST /api/alerts/ingest`; the app picks the reader from the body
- Two postings with the same title and different links (Dice ids, Built In ids)
  both appear. A title match still means "already tracked" only for roles you
  applied to or closed, roles with the same link, or curated roles that have no
  alert id to compare

## 0.3.1 — 2026-11-25

- Job alerts: a LinkedIn job id is now authoritative. Two postings with the same
  title (one per city) are two roles and both appear; before, the
  company-plus-title rule folded them into one. A title match still counts as
  "already tracked" when the tracked role is one you applied to or closed, has
  the same apply URL, or came from a source with no LinkedIn id to compare

## 0.3.0 — 2026-11-25

Job alerts flow into the app, and a search that dead-ended after you applied is fixed.

- Job-alert intake: `POST /api/alerts/ingest` takes alert email text (LinkedIn
  digests) or already-parsed roles, dedupes against every tracked role in any
  status (LinkedIn job id, apply URL, or company plus near-identical title),
  triages by title into the apply queue or Stretch with a reason (clearance and
  staffing-agency titles go to Stretch), and records
  which emails it has read (`GET /api/alerts/seen`). `dry_run` previews. New
  `alert_seen` table; the old app can still open the database
- Search fix, Apply queue and Stretch: the queue lists only roles still to apply, and the
  search text is remembered between visits, so searching a company you had just
  applied to (for example "acme") showed "No matches" even though the role
  was tracked. Both queues now show an "Also tracked, not in the queue" card
  with every match that already left it (applied, closed, paused or in the other
  queue), each with its status and a link, plus an "Open all in Jobs" button
- Jobs: the status, fit, source and tier filters are remembered too. When they
  hide roles that match your search, a note now says how many and offers
  "Clear filters"
- The queue's no-match page now says which queue it searched

## 0.2.0 — 2026-11-25

Brings the repo up to the private Job Command Center 1.6.1 behavior so one
code base can run a real, already-populated database.

- Hot leads: `hot`, `due_at`, `due_label` fields, a HOT badge, sort-first in the
  queue, searchable, and a due callout on the job and queue cards
- Config: `db_file` (keep an existing database name), `seed_path = "none"`,
  `first_name`, `logo`, `favicon`, `static_overlay`, `default_resume`,
  `resume_note`, `timezone_label`; `index.html` is templated from config
- Answers table works with both `needs_review` and the older `fred_decides`
  column, and the API returns both names, so an existing database needs no
  migration and the old app can still open it for a rollback
- Progress page: the first stat tile now reads "Since <your start date>" instead of a fixed date
- Screenshots regenerated from the fictional example seed
- Tests no longer read a local `config.toml`; new tests for HOT, the legacy
  column and seed-off

## 0.1.0 — 2026-11-25

First public-shaped release of NixNet Job Command, generalized from the
private Job Command Center (v1.6.0) so anyone can run it locally.

- Apply queue, Stretch lane, custom answers, receipt links, company limits
- Progress graph with a daily goal, streak, best day, and a share card
- Who-to-contact cards, duplicate detection, search, and a local answer library
- Profile, proofs, fit rules and daily goal are config- and data-driven
- Example seed (Acme Cloud and friends) so the app runs on first boot
- `make setup`, `make run`, `make test`, plus systemd and launchd examples

