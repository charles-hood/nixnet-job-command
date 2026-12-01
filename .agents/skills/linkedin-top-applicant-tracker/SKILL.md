---
name: linkedin-top-applicant-tracker
description: Review LinkedIn's Top Applicant jobs in the candidate's own browser against their profile, and add strong roles that are not already tracked to NixNet Job Command. Use for requests to check, shortlist, track or add matching LinkedIn Top Applicant jobs.
---

# LinkedIn Top Applicant tracker

Find credible matches in LinkedIn's Top Applicant collection and add them as roles. LinkedIn's ranking is a discovery signal, not evidence of fit.

## 1. Load the rules

Read the repository's `AGENTS.md` ("Job-search work") and call `GET /api/profile`. This phase is done when you know the candidate's criteria, the rules, and the fields a role takes.

## 2. Open the collection

Open `https://www.linkedin.com/jobs/collections/top-applicant/` in the candidate's own signed-in browser. Read `docs/ats-notes.md` for LinkedIn first.

Keep the review read-only. Open listings to read them; leave Apply, Save, Dismiss, feedback, Follow and Message alone. If LinkedIn wants a login the session cannot give, stop and say so.

## 3. Review enough results

- Review at least the first four pages of results, or every page if there are fewer.
- Go further while the latest page still holds several fresh, plausible matches.
- For each plausible listing, read the full description, the pay, location, work arrangement, employment type, posting age, applicant count, named contact and how to apply.
- Skip expired listings, talent-database adverts and anything that is not a live vacancy.

Ask the app about each plausible listing: `GET /api/lookup?url=https://www.linkedin.com/jobs/view/<id>/&company=<company>&role=<title>`. If it is `tracked`, update that role with newer verified details and an activity line, and keep its status.

## 4. Judge the real match

Check must-have technologies, seniority, scope, domain experience, location, commute, work authorisation, sponsorship, pay, contract type and availability against the profile. A missing must-have counts against a role even when LinkedIn says "Top Applicant".

Write unknown prerequisites down as checks: a limited company, a clearance, a cloud platform the profile does not confirm, an office schedule.

Score with the bands in `AGENTS.md`. Add roles scoring 70 or more, unless the user asks for a wider net; then the rest go to Stretch with a reason.

## 5. Add the roles

For each match, `POST /api/jobs` with the fields from the table in `AGENTS.md`:

- `posting_url`: `https://www.linkedin.com/jobs/view/<id>/`, and `linkedin_job_id`: the id, so job alerts for the same posting are recognised later.
- `source`: "LinkedIn Top Applicant, read <date>". `ats`: "LinkedIn" for Easy Apply, otherwise the employer's form.
- `fit_notes`: the concrete fit, pay, arrangement, competition and concerns. `gaps`: the unresolved checks.
- A day rate goes in `comp`; leave `comp_max` out.

If the listing names a recruiter or hiring manager, store them with `POST /api/jobs/<ref>/contacts`. Add an activity line saying it was found here and that no application was started.

## 6. Verify and report

Confirm each new role with `GET /api/jobs/<ref>` and that `GET /api/lookup` returns it for its link.

Lead with the strongest new role. List what was added and updated, with refs, and name the blockers and conditions. State that no application was submitted and nothing was sent on LinkedIn.
