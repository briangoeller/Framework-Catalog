#!/usr/bin/env python3
"""Date marks: the rules in schema/dates.md, as checks and as display.

  python3 tools/dates.py      check every entry; exits 1 on any error

build_site.py runs the same checks before it touches docs/. Standard library only.
"""

import datetime
import html
import re
import sys

STATUSES = ("proposed", "sourced", "reviewed")
STATUS_LABELS = {
    "proposed": "dates not checked",
    "sourced": "dates sourced",
    "reviewed": "dates reviewed",
}
_ERA = r"(?:\s?(?:BCE|CE))?"
DOUBTFUL = re.compile(r"~?\d+s?" + _ERA + r"\?")
DISPUTED = re.compile(r"~?\d+s?" + _ERA + r" or ~?\d+s?" + _ERA)
MARK_FIELDS = ("year_or_decade", "primary_sources", "originators", "extended_summary")
OLD_CIRCA = re.compile(r"\b(?:c|ca)\.\s?(?=\d)|\bcirca\s(?=\d)", re.IGNORECASE)


# Disciplines made up mostly of rules and standards that change. An entry here
# with no as_of date is labelled "current status not checked".
LIVING_DISCIPLINES = ("governance and compliance", "cybersecurity")
RECHECK_DAYS = 365
CHECKED_FIELDS = ("originators", "year", "sources")


def parse_as_of(entry):
    return datetime.date.fromisoformat(str(entry["as_of"]))


def as_of_label(entry):
    """Public label. States the date only, so a rebuild never changes the page."""
    if entry.get("as_of"):
        day = parse_as_of(entry)
        return (f'<p class="as-of">Accurate as of {day.day} {day:%B %Y}</p>')
    if entry.get("origin_discipline") in LIVING_DISCIPLINES:
        return '<p class="as-of">Current status not checked</p>'
    return ""


def status_of(entry):
    """An entry with no date_status has not been checked."""
    return entry.get("date_status") or "proposed"


def find_marks(entry):
    """Every marked date. '?' is allowed in four fields, 'or' only in the date field."""
    year = str(entry.get("year_or_decade") or "")
    marks = set(DISPUTED.findall(year))
    for field in MARK_FIELDS:
        marks |= set(DOUBTFUL.findall(str(entry.get(field) or "")))
    return marks


def check_entry(entry):
    """Return (errors, warnings) for one entry."""
    errors, warnings = [], []
    status = status_of(entry)
    notes = entry.get("date_notes") or []
    marks = find_marks(entry)
    conf = entry.get("year_confidence")
    src_conf = entry.get("sources_confidence")
    flagged = entry.get("needs_verification") in (True, "true", "True")

    if status not in STATUSES:
        errors.append(f"date_status '{status}' is not one of {', '.join(STATUSES)}")
    if OLD_CIRCA.search(str(entry.get("year_or_decade") or "")):
        errors.append("year_or_decade uses 'c.' or 'circa'; write ~ before the date")

    noted = set()
    for note in notes:
        date = note.get("date", "")
        noted.add(date)
        if not str(note.get("reason") or "").strip():
            errors.append(f"date note '{date}' has no reason")
        if date not in marks:
            errors.append(f"date note '{date}' matches no marked date")
        if note.get("founding"):
            if date.endswith("?") and not (conf == "low" and flagged):
                errors.append(f"founding date '{date}' is doubtful, so year_confidence "
                              "must be low and needs_verification true")
            if " or " in date and conf == "high":
                errors.append(f"founding date '{date}' is disputed, so year_confidence "
                              "cannot be high")
        if note.get("main_source"):
            if date.endswith("?") and not (src_conf == "low" and flagged):
                errors.append(f"main source '{date}' is doubtful, so sources_confidence "
                              "must be low and needs_verification true")
            if " or " in date and src_conf == "high":
                errors.append(f"main source '{date}' is disputed, so sources_confidence "
                              "cannot be high")
    if DOUBTFUL.search(str(entry.get("primary_sources") or "")) and src_conf == "high":
        errors.append("a source is marked '?', so sources_confidence cannot be high")
    for mark in sorted(marks - noted):
        errors.append(f"marked date '{mark}' has no reason in date_notes")

    if status != "proposed":
        if not entry.get("date_sources"):
            errors.append(f"date_status is {status} but date_sources is empty")
        if any(m.endswith("?") for m in marks):
            errors.append(f"date_status is {status} but a date is still marked '?'")
    if entry.get("as_of"):
        try:
            if parse_as_of(entry) > datetime.date.today() + datetime.timedelta(days=1):
                errors.append("as_of is in the future")
        except ValueError:
            errors.append(f"as_of '{entry['as_of']}' is not a YYYY-MM-DD date")
        if not entry.get("as_of_sources"):
            errors.append("as_of is set but as_of_sources is empty")
    # schema/confidence.md: "high" needs a recorded outside source for that field.
    checked = entry.get("checked_sources") or {}
    for field in CHECKED_FIELDS:
        rating = entry.get(f"{field}_confidence")
        if rating == "high" and not checked.get(field):
            errors.append(f"{field}_confidence is high but checked_sources has no "
                          f"source for {field}")
    for field in sorted(set(checked) - set(CHECKED_FIELDS)):
        errors.append(f"checked_sources has an unknown field '{field}'")
    if checked:
        try:
            datetime.date.fromisoformat(str(entry.get("checked_on")))
        except ValueError:
            errors.append("checked_sources is set but checked_on is not a YYYY-MM-DD date")
    if conf == "low" and not flagged:
        warnings.append("year_confidence is low but needs_verification is false")
    return errors, warnings


def check_all(entries):
    errors, warnings = [], []
    for e in entries:
        errs, warns = check_entry(e)
        errors += [f"{e['name']}: {m}" for m in errs]
        warnings += [f"{e['name']}: {m}" for m in warns]
    return errors, warnings


def display_text(value):
    """Plain-text form: ~80-90 CE is shown as c. 80-90 CE."""
    return re.sub(r"~\s?(?=\d)", "c. ", str(value or ""))


def render_html(entry, value, circa=True):
    """Escape value; give each noted date a dotted underline and its reason."""
    value = str(value or "")
    show = display_text if circa else str
    notes = {n["date"]: n["reason"] for n in entry.get("date_notes") or []}
    if not notes:
        return html.escape(show(value), quote=True)
    pattern = re.compile("|".join(re.escape(d) for d in
                                  sorted(notes, key=len, reverse=True)))
    out, pos = [], 0
    for m in pattern.finditer(value):
        out.append(html.escape(show(value[pos:m.start()]), quote=True))
        out.append('<span class="date-mark" tabindex="0">'
                   + html.escape(show(m.group()), quote=True)
                   + '<span class="date-reason" role="note">'
                   + html.escape(notes[m.group()], quote=True) + "</span></span>")
        pos = m.end()
    out.append(html.escape(show(value[pos:]), quote=True))
    return "".join(out)


def status_label(entry):
    status = status_of(entry)
    if status == "proposed" and (entry.get("checked_sources") or {}).get("year"):
        return '<span class="date-status date-sourced">founding date checked</span>'
    return f'<span class="date-status date-{status}">{STATUS_LABELS[status]}</span>'


if __name__ == "__main__":
    from build_site import load_entries
    entries = load_entries()
    errs, warns = check_all(entries)
    for m in errs:
        print("ERROR   " + m)
    for m in warns:
        print("warning " + m)
    counts = {s: sum(status_of(e) == s for e in entries) for s in STATUSES}
    print(f"{len(entries)} entries: "
          + ", ".join(f"{n} {s}" for s, n in counts.items())
          + f". Errors: {len(errs)}. Warnings: {len(warns)}.")
    living = [e for e in entries if e.get("as_of")
              or e.get("origin_discipline") in LIVING_DISCIPLINES]
    due = [e["name"] for e in living if e.get("as_of") and not errs
           and (datetime.date.today() - parse_as_of(e)).days > RECHECK_DAYS]
    print(f"Current status: {sum(bool(e.get('as_of')) for e in living)} of "
          f"{len(living)} checked. Due for a recheck: {len(due)}.")
    for name in due:
        print("  recheck " + name)
    sys.exit(1 if errs else 0)
