#!/usr/bin/env python3
"""Roles as Markdown files for NixNet Job Command.

The database stays the store. This module turns a role into one Markdown file
(YAML frontmatter for the fields a script reads, sections for the prose) and
reads such a file back, so the tracker can be searched with grep, kept in git,
read by an agent without the API, or brought in from a folder of notes.

    ---
    ref: "J-001"
    company: "Acme Cloud"
    title: "Senior Solutions Engineer"
    status: "Applied"
    date_applied: "2026-01-12"
    ...
    ---

    # Acme Cloud: Senior Solutions Engineer

    ## Summary
    ## Requirements
    ## Gaps
    ## Application notes
    ## Activity
    - 2026-01-12: Applied through Greenhouse.
    ## Interview notes
    ## Original job description

Reading is forgiving. A file needs only a company and a title: a tracker kept
by hand with lowercase statuses (interested, applied, recruiter-screen ...),
salary_min / salary_max and a job_url reads the same way as an export.

Pure functions and the standard library only: nothing here touches the
database, the disk or the network.
"""
import datetime
import json
import re

# Frontmatter keys, in the order they are written. (frontmatter key, job field)
FIELDS = [
    ("ref", "ref"), ("company", "company"), ("title", "role"), ("status", "status"),
    ("location", "location"), ("work_arrangement", "remote"), ("employment_type", "employment_type"),
    ("date_found", "created_at"), ("date_applied", "date_applied"),
    ("next_action", "next_action"), ("next_action_date", "follow_up"), ("hold_reason", "hold_reason"),
    ("job_url", "posting_url"), ("apply_url", "apply_url"), ("source", "source"), ("source_url", "source_url"),
    ("salary", "comp"), ("salary_max", "comp_max"), ("fit_score", "fit_score"), ("tier", "tier"),
    ("ats", "ats"), ("interview_at", "interview_at"), ("receipt_url", "gmail_receipt_url"),
    ("closed_reason", "closed_reason"), ("stretch", "stretch"), ("stretch_reason", "stretch_reason"),
    ("starred", "starred"), ("hot", "hot"), ("tags", "skills"), ("updated_at", "updated_at"),
]
DATE_KEYS = {"date_found", "date_applied", "next_action_date"}
BOOL_KEYS = {"stretch", "starred", "hot"}

# Section heading -> job field. The job description is always last: an advert has headings of its own.
SECTIONS = [("Summary", "fit_notes"), ("Requirements", "requirements"), ("Gaps", "gaps"),
            ("Application notes", "notes"), ("Activity", None), ("Interview notes", "interview_notes"),
            ("Outcome feedback", "feedback")]
JD_HEADING = "Original job description"
SECTION_FIELD = {name.lower(): field for name, field in SECTIONS}
SECTION_FIELD.update({"fit assessment": "gaps", "notes": "notes", "job description": "jd", JD_HEADING.lower(): "jd"})

# Statuses a hand-kept tracker tends to use, and the app's own names.
STATUS_WORDS = {
    "interested": "To apply", "preparing": "To apply", "saved": "To apply", "to apply": "To apply", "to-apply": "To apply",
    "on-hold": "On hold", "on hold": "On hold",
    "applied": "Applied",
    "recruiter-screen": "Recruiter screen", "recruiter screen": "Recruiter screen", "screening": "Recruiter screen",
    "next steps": "Next steps", "next-steps": "Next steps",
    "interviewing": "Interview scheduled", "interview": "Interview scheduled", "interview scheduled": "Interview scheduled",
    "offer": "Offer", "accepted": "Offer",
    "no-response": "No response", "no response": "No response", "ghosted": "No response",
    "rejected": "Rejected", "closed": "Closed", "withdrawn": "Withdrawn",
}
CURRENCY_SIGN = {"GBP": "£", "USD": "$", "EUR": "€"}


# ---------- writing ----------

def _day(v):
    return str(v)[:10] if v else ""


def _scalar(v):
    """One YAML scalar. Strings are double-quoted the JSON way, which YAML reads as written."""
    if v is None or v == "":
        return ""
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    return json.dumps(str(v), ensure_ascii=False)


def _truthy(v):
    return v is True or v == 1 or (isinstance(v, str) and v.strip().lower() in ("true", "1", "yes"))


def slug(text, limit=60):
    s = re.sub(r"[^a-z0-9]+", "-", str(text or "").lower()).strip("-")
    return s[:limit].strip("-") or "role"


def file_name(job):
    """applied/J-001-acme-cloud-senior-solutions-engineer.md: a folder per status, the ref first so names are unique."""
    return "%s/%s-%s-%s.md" % (slug(job.get("status") or "To apply"), job.get("ref") or "new", slug(job.get("company"), 40), slug(job.get("role"), 60))


def job_to_md(job):
    """One role as Markdown. `job` is the full job dict, with `activity` when there is a log."""
    lines = ["---"]
    for key, field in FIELDS:
        v = job.get(field)
        if key in DATE_KEYS:
            v = _day(v)
        if key in BOOL_KEYS:
            if not _truthy(v):
                continue
            v = True
        if key == "tags":
            tags = [str(t) for t in v] if isinstance(v, list) else []
            lines.append("tags: " + json.dumps(tags, ensure_ascii=False))
            continue
        if key == "job_url" and not v:
            v = job.get("apply_url")
        if key == "apply_url" and (not v or v == (job.get("posting_url") or job.get("apply_url"))):
            continue
        if v in (None, "") and key not in ("ref", "company", "title", "status", "location", "date_found", "date_applied",
                                           "next_action", "next_action_date", "job_url", "source", "salary", "fit_score"):
            continue
        lines.append(("%s: %s" % (key, _scalar(v))).rstrip())
    lines += ["---", "", "# %s: %s" % (job.get("company") or "", job.get("role") or ""), ""]
    for name, field in SECTIONS:
        if field is None:
            body = "\n".join("- %s: %s" % (e.get("date") or "", " ".join(str(e.get("text") or "").split()))
                             for e in sorted(job.get("activity") or [], key=lambda e: (e.get("date") or "", e.get("id") or 0)))
        else:
            body = str(job.get(field) or "").strip()
        if not body and name in ("Requirements", "Gaps", "Outcome feedback"):
            continue
        lines += ["## " + name, ""] + ([body, ""] if body else [])
    lines += ["## " + JD_HEADING, ""]
    jd = str(job.get("jd") or "").strip()
    if jd:
        lines += [jd, ""]
    return "\n".join(lines)


# ---------- reading ----------

def _unquote(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == v[-1] == '"':
        try:
            return json.loads(v)
        except ValueError:
            return v[1:-1]
    if len(v) >= 2 and v[0] == v[-1] == "'":
        return v[1:-1].replace("''", "'")
    return v


def parse_frontmatter(text):
    """The small part of YAML a tracker file uses: `key: value`, quoted strings, a value continued on indented
    lines, `[a, b]` lists and `- item` lists. Returns ({key: str | list}, body)."""
    text = (text or "").lstrip("﻿")
    m = re.match(r"^---[ \t]*\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|$)", text, re.S)
    if not m:
        return {}, text
    data, key = {}, None
    for raw in m.group(1).splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        indented = raw[:1] in (" ", "\t")
        line = raw.strip()
        if line.startswith("- ") or line == "-":
            if key is not None:
                if not isinstance(data.get(key), list):
                    data[key] = []
                item = _unquote(line[1:])
                if item != "":
                    data[key].append(item)
            continue
        km = None if indented else re.match(r"^([A-Za-z_][A-Za-z0-9_\-]*)\s*:(.*)$", line)
        if km:
            key, v = km.group(1), km.group(2).strip()
            if v.startswith("[") and v.endswith("]"):
                try:
                    items = json.loads(v)
                except ValueError:
                    items = [_unquote(x) for x in v[1:-1].split(",")]
                data[key] = [str(x) for x in items if str(x).strip()] if isinstance(items, list) else []
            else:
                data[key] = _unquote(v)
            continue
        if indented and key is not None and isinstance(data.get(key), str):
            # A long value folded onto the next line.
            joined = (data[key] + " " + line).strip()
            data[key] = _unquote(joined) if joined[:1] in "\"'" else joined
    return data, text[m.end():]


def split_sections(body):
    """{section name in lowercase: text}. Everything after the job-description heading belongs to it."""
    out, name, buf = {}, None, []
    lines = (body or "").splitlines()
    for i, line in enumerate(lines):
        m = re.match(r"^##\s+(.+?)\s*#*\s*$", line)
        if m:
            if name is not None:
                out[name] = "\n".join(buf).strip()
            name, buf = m.group(1).strip().lower(), []
            if SECTION_FIELD.get(name) == "jd":
                out[name] = "\n".join(lines[i + 1:]).strip()
                return out
            continue
        if name is not None:
            buf.append(line)
    if name is not None:
        out[name] = "\n".join(buf).strip()
    return out


def _date(v):
    try:
        return datetime.date.fromisoformat(str(v).strip()[:10]).isoformat()
    except (TypeError, ValueError):
        return ""


def _number(v):
    try:
        n = float(str(v).replace(",", "").strip())
    except (TypeError, ValueError):
        return None
    return int(n) if n == int(n) else n


def status_from(word):
    w = str(word or "").strip()
    return STATUS_WORDS.get(w.lower().replace("_", "-")) or STATUS_WORDS.get(w.lower().replace("-", " ").replace("_", " ")) or ""


def parse_activity(text, fallback_date=""):
    """`- 2026-01-12: Applied through Greenhouse.` lines. A note with no date takes the fallback."""
    out, cur = [], None
    for raw in (text or "").splitlines():
        line = raw.strip()
        m = re.match(r"^[-*]\s+(\d{4}-\d{2}-\d{2})\s*[:\-–]\s*(.+)$", line)
        if m and _date(m.group(1)):
            cur = {"date": m.group(1), "text": m.group(2).strip()}
            out.append(cur)
        elif re.match(r"^[-*]\s+\S", line):
            cur = {"date": fallback_date, "text": line[1:].strip()}
            out.append(cur)
        elif line and cur is not None:
            cur["text"] += " " + line        # a wrapped line of the same note
        elif not line:
            cur = None
    return [e for e in out if e["text"]]


def md_to_job(text, name=""):
    """A job dict from one Markdown file, or None when it names no company and role. Unknown values are left out,
    never guessed. `name` (the file's path) fills what the file leaves unsaid: its folder is a status."""
    fm, body = parse_frontmatter(text)
    sec = split_sections(body)
    company = str(fm.get("company") or "").strip()
    role = str(fm.get("title") or fm.get("role") or "").strip()
    if not (company and role):
        h1 = re.search(r"^#\s+(.+?)\s*[:·]\s+(.+?)\s*$", body or "", re.M)
        if h1:
            company, role = company or h1.group(1).strip(), role or h1.group(2).strip()
    if not (company and role):
        return None
    job = {"company": company, "role": role}
    parts = [p for p in str(name or "").replace("\\", "/").split("/") if p]
    folder = parts[-2] if len(parts) > 1 else ""
    raw_status = str(fm.get("status") or "").strip()
    status = status_from(raw_status) or status_from(folder)
    if status:
        job["status"] = status
    if raw_status and raw_status != status:
        job["source_status"] = raw_status
    if name:
        job["source_file"] = str(name)
    ref = str(fm.get("ref") or "").strip()
    if ref:
        job["ref"] = ref

    def put(field, value):
        if value not in (None, "", []):
            job[field] = value

    put("location", fm.get("location"))
    put("remote", fm.get("work_arrangement") or fm.get("remote"))
    put("employment_type", fm.get("employment_type"))
    put("created_at", _date(fm.get("date_found")))
    put("date_applied", _date(fm.get("date_applied")))
    put("next_action", fm.get("next_action"))
    put("follow_up", _date(fm.get("next_action_date") or fm.get("follow_up")))
    put("hold_reason", fm.get("hold_reason"))
    url, apply_url = str(fm.get("job_url") or fm.get("posting_url") or "").strip(), str(fm.get("apply_url") or "").strip()
    put("posting_url", url or apply_url)
    put("apply_url", apply_url or url)
    put("source", fm.get("source"))
    put("source_url", fm.get("source_url") or fm.get("source_email_url"))
    put("ats", fm.get("ats"))
    put("tier", fm.get("tier"))
    put("interview_at", fm.get("interview_at"))
    put("gmail_receipt_url", fm.get("receipt_url") or fm.get("gmail_receipt_url"))
    put("closed_reason", fm.get("closed_reason"))
    put("stretch_reason", fm.get("stretch_reason"))
    for key in BOOL_KEYS:
        if _truthy(fm.get(key)):
            job[key] = True
    tags = fm.get("tags") if isinstance(fm.get("tags"), list) else fm.get("skills")
    put("skills", [str(t) for t in tags] if isinstance(tags, list) else None)
    contact = ", ".join(str(fm.get(k)).strip() for k in ("contact_name", "contact_email") if str(fm.get(k) or "").strip())
    put("contacts", contact)

    # Pay: a ready-made string, or a minimum and maximum with a currency.
    lo, hi = _number(fm.get("salary_min")), _number(fm.get("salary_max"))
    comp = str(fm.get("salary") or fm.get("comp") or "").strip()
    if not comp and (lo or hi):
        sign = CURRENCY_SIGN.get(str(fm.get("salary_currency") or "").strip().upper(), "")
        code = "" if sign else (" " + str(fm.get("salary_currency")).strip() if str(fm.get("salary_currency") or "").strip() else "")
        amounts = [n for n in (lo, hi) if n]
        comp = " – ".join("%s%s" % (sign, format(n, ",")) for n in (amounts if lo != hi else amounts[:1])) + code
    put("comp", comp)
    put("comp_max", hi if hi else _number(fm.get("comp_max")))

    # Fit: a 0-100 score, or an interest mark out of 10.
    score, interest = _number(fm.get("fit_score")), _number(fm.get("interest"))
    if score is None and interest is not None and 0 <= interest <= 10:
        score = int(round(interest * 10))
        job["interest"] = interest
    put("fit_score", score)

    for heading, text_ in sec.items():
        field = SECTION_FIELD.get(heading)
        if field is None and heading != "activity" and text_:
            # A section this app has no place for is kept, under its heading, in the notes.
            job["notes"] = (job.get("notes", "") + "\n\n## " + heading.capitalize() + "\n" + text_).strip()
        elif field and text_:
            job[field] = (job[field] + "\n\n" + text_) if job.get(field) else text_
    fallback = _date(fm.get("last_activity")) or job.get("date_applied") or job.get("created_at") or ""
    log = parse_activity(sec.get("activity"), fallback)
    if log:
        job["activity"] = log
    return job


# ---------- matching an imported file to a role already tracked ----------

# Query keys that say where a click came from, not which posting it is.
TRACKING_KEYS = re.compile(r"^(utm_.*|trk.*|tracking.*|ref|refid|referr?er|source|src|from|gclid|fbclid|mc_[a-z]+|_hs.*|li[a-z]*|ebp|position|pagenum)$", re.I)


def _norm_url(u):
    """A posting's address without tracking. The query is kept where it names the posting:
    indeed.com/viewjob?jk=abc and news.ycombinator.com/item?id=1 are different roles."""
    u = str(u or "").strip()
    if not u:
        return ""
    base, _, rest = u.partition("#")[0].partition("?")
    keep = sorted(p for p in rest.split("&") if p and not TRACKING_KEYS.match(p.split("=", 1)[0]))
    return (base.rstrip("/") + ("?" + "&".join(keep) if keep else "")).lower()


def _norm_words(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower()).strip()


def match_existing(job, jobs):
    """The ref of the tracked role this file describes, or "". Its own ref, the same source file, the same
    posting at the same company or under the same title, or the same company and title when one of the two has
    no link to compare."""
    by_ref = {j.get("ref"): j for j in jobs}
    if job.get("ref") and job["ref"] in by_ref:
        return job["ref"]
    base = str(job.get("source_file") or "").replace("\\", "/").rsplit("/", 1)[-1]
    urls = {_norm_url(job.get("posting_url")), _norm_url(job.get("apply_url"))} - {""}
    who = (_norm_words(job.get("company")), _norm_words(job.get("role")))
    same_name = same_url = same_role = ""
    for j in jobs:
        if base and str(j.get("source_file") or "").replace("\\", "/").rsplit("/", 1)[-1] == base:
            same_name = same_name or j.get("ref")
        theirs = {_norm_url(j.get("posting_url")), _norm_url(j.get("apply_url"))} - {""}
        them = (_norm_words(j.get("company")), _norm_words(j.get("role")))
        # A shared link is the same role only when the company or the title agrees too: a board with no page
        # per posting gives every role the address of its search.
        if urls & theirs and (who[0] == them[0] or who[1] == them[1]):
            same_url = same_url or j.get("ref")
        # Two postings of one title (one per city, or a repost) are two roles: a title match needs one side without a link.
        if who == them and not (urls and theirs):
            same_role = same_role or j.get("ref")
    return same_name or same_url or same_role or ""
