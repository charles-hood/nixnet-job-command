#!/usr/bin/env python3
"""The agent skills that ship with the repo, read for the UI.

A skill is a folder under .agents/skills/ holding a SKILL.md whose frontmatter has a
name and a description. This lists them so the Skills page can show a person what
their agent can do and what to type. It only reads those files.
"""
import os
import re

import markdown as MD

SKILLS_DIR = os.path.join(".agents", "skills")
MAX_BYTES = 200000
# A description says what the skill does, then when to use it. The second part starts at one of these.
_WHEN = re.compile(r"\s(?=(?:Use (?:when|for|this)\b|Do not use\b))")


def kind(name):
    """Which shelf a skill sits on: 'find' adds roles, 'prepare' fills forms, 'tool' is anything else."""
    if name.endswith("-prepare"):
        return "prepare"
    if name.endswith("-tracker"):
        return "find"
    return "tool"


def split_description(text):
    """("what it does", "when to use it"). The second is empty when the description does not say."""
    text = " ".join(str(text or "").split())
    parts = _WHEN.split(text, 1)
    return parts[0].strip(), (parts[1].strip() if len(parts) > 1 else "")


def list_skills(repo_dir):
    """[{"name", "summary", "when", "kind", "path"}], by kind, the general skills first. Empty when the folder is missing."""
    root = os.path.join(repo_dir, SKILLS_DIR)
    out = []
    try:
        names = sorted(os.listdir(root))
    except OSError:
        return out
    for folder in names:
        path = os.path.join(root, folder, "SKILL.md")
        try:
            with open(path, encoding="utf-8") as f:
                fm, _ = MD.parse_frontmatter(f.read(MAX_BYTES))
        except (OSError, UnicodeDecodeError):
            continue
        name = fm.get("name")
        if not isinstance(name, str) or not re.match(r"^[a-z0-9][a-z0-9\-]{0,63}$", name):
            continue
        desc = fm.get("description")
        summary, when = split_description(desc if isinstance(desc, str) else "")
        out.append({"name": name, "summary": summary, "when": when, "kind": kind(name),
                    "path": "/".join((".agents", "skills", folder, "SKILL.md"))})
    order = {"find": 0, "prepare": 1, "tool": 2}
    # The general ones (job-link, job-email, the job-boards sweep) before the one-site ones.
    out.sort(key=lambda s: (order[s["kind"]], not s["name"].startswith("job-"), s["name"]))
    return out
