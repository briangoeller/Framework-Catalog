#!/usr/bin/env python3
"""Find research threads in the archetype catalog (jsonl/archetypes/).

A research thread is a pattern in the data worth a person's attention. Each
query below is a fixed, named rule, so the same data always gives the same
threads, and new data surfaces new ones without anyone writing commentary.
The report says what the data shows; interpreting it is left to the reader.

Queries:
  recorded-out-of-order   Historical edges whose written records run backwards:
                          the source figure is first written down after the
                          target. Often an oral tradition recorded late.
  disputed                Edges that carry counter-evidence, and archetypes
                          marked contested.
  unexplained-resemblance Resemblance edges of medium or high confidence with
                          no chain of historical edges joining the two figures.
  one-way-dating          Resemblance pairs where dates rule out influence in
                          one direction, so only the other is possible.
  unsourced-claims        Historical edges asserted with high or medium
                          confidence but no evidence yet.
  multi-archetype         Figures that are instances of two or more archetypes.
  coverage-gaps           Reference regions with no figure at all, and for each
                          archetype the regions it has no figure from yet.

Usage:
  python3 tools/research_threads.py                  # jsonl/archetypes/*.jsonl
  python3 tools/research_threads.py FILE [FILE ...]
  python3 tools/research_threads.py --out threads.md

Standard library only. Run tools/verify_archetypes.py first: this script
assumes the records are valid.
"""

import json
import sys
from collections import defaultdict, deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIR = ROOT / "jsonl" / "archetypes"
REGIONS = json.loads((ROOT / "schema" / "archetypes" / "regions.json").read_text(encoding="utf-8"))["regions"]
STRONG = {"high", "medium"}


def load(paths):
    records = []
    for p in paths:
        with open(p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    records.append(json.loads(line))
    return records


def fmt_year(y):
    return f"{-y} BCE" if y < 0 else f"{y} CE"


class Catalog:
    def __init__(self, records):
        self.by_id = {r["id"]: r for r in records if "id" in r}
        self.edges = [r for r in records if r["type"] == "edge"]
        self.figures = [r for r in records if r["type"] == "figure"]
        self.archetypes = [r for r in records if r["type"] == "archetype"]
        self.first_written = {}
        self.span = {}
        dates = defaultdict(list)
        written = defaultdict(list)
        for r in records:
            if r["type"] != "attestation":
                continue
            for field in ("composed", "witnessed", "refers_to"):
                e = r.get(field)
                if e:
                    dates[r["figure"]].append((e["earliest"], e["latest"]))
            if r.get("witnessed"):
                written[r["figure"]].append((r["witnessed"]["earliest"], r["id"]))
        for fig, ds in dates.items():
            self.span[fig] = (min(d[0] for d in ds), max(d[1] for d in ds))
        for fig in self.by_id:
            if fig not in self.span:
                era = self.by_id[fig].get("era")
                if era:
                    self.span[fig] = (era["earliest"], era["latest"])
        for fig, ws in written.items():
            self.first_written[fig] = min(ws)
        self.historical = defaultdict(set)
        for e in self.edges:
            if e["family"] == "historical":
                self.historical[e["from"]].add(e["to"])
                self.historical[e["to"]].add(e["from"])

    def label(self, rid):
        r = self.by_id.get(rid)
        return r["label"] if r else rid

    def historical_path(self, a, b):
        """Shortest chain of historical edges between a and b, ignoring direction."""
        prev = {a: None}
        q = deque([a])
        while q:
            n = q.popleft()
            if n == b:
                path = []
                while n is not None:
                    path.append(n)
                    n = prev[n]
                return path[::-1]
            for m in self.historical[n]:
                if m not in prev:
                    prev[m] = n
                    q.append(m)
        return None


def recorded_out_of_order(c):
    out = []
    for e in c.edges:
        if e["family"] != "historical" or not e.get("directed"):
            continue
        a, b = c.first_written.get(e["from"]), c.first_written.get(e["to"])
        if a and b and a[0] > b[0]:
            out.append(
                f"`{e['id']}`: {c.label(e['from'])} → {c.label(e['to'])} ({e['relation']}). "
                f"{c.label(e['from'])} is first written down {fmt_year(a[0])} (`{a[1]}`), "
                f"after {c.label(e['to'])} {fmt_year(b[0])} (`{b[1]}`)."
            )
    return out


def disputed(c):
    out = []
    for a in c.archetypes:
        if a.get("contested"):
            out.append(f"Archetype `{a['id']}` ({a['label']}) is marked contested: scholars dispute that the category exists.")
    for e in c.edges:
        ce = e.get("counter_evidence")
        if ce:
            srcs = ", ".join(f"`{x['source']}`" for x in ce)
            out.append(
                f"`{e['id']}`: {c.label(e['from'])} – {c.label(e['to'])} ({e['relation']}, {e['confidence']}) "
                f"has counter-evidence from {srcs}."
            )
    return out


def unexplained_resemblance(c):
    out = []
    for e in c.edges:
        if e["family"] != "resemblance" or e["confidence"] not in STRONG:
            continue
        path = c.historical_path(e["from"], e["to"])
        if path is None:
            out.append(
                f"`{e['id']}`: {c.label(e['from'])} – {c.label(e['to'])} ({e['relation']}, {e['confidence']}) "
                f"with no historical path between them."
            )
    return out


def one_way_dating(c):
    out = []
    for e in c.edges:
        if e["family"] != "resemblance" or e["confidence"] not in STRONG:
            continue
        a, b = e["from"], e["to"]
        sa, sb = c.span.get(a), c.span.get(b)
        if not sa or not sb:
            continue
        a_to_b = sa[0] <= sb[1]
        b_to_a = sb[0] <= sa[1]
        if a_to_b != b_to_a:
            src, dst = (a, b) if a_to_b else (b, a)
            out.append(
                f"`{e['id']}`: dates allow influence only from {c.label(src)} to {c.label(dst)}. "
                f"{c.label(dst)} is dated {fmt_year(c.span[dst][0])} at earliest; "
                f"{c.label(src)} {fmt_year(c.span[src][1])} at latest."
            )
    return out


def unsourced_claims(c):
    out = []
    for e in c.edges:
        if e["family"] == "historical" and e["confidence"] in STRONG and not e.get("evidence"):
            out.append(
                f"`{e['id']}`: {c.label(e['from'])} → {c.label(e['to'])} ({e['relation']}) "
                f"is {e['confidence']} confidence with no evidence."
            )
    return out


def multi_archetype(c):
    out = []
    for f in c.figures:
        arch = [i["archetype"] for i in f.get("instance_of", [])]
        if len(arch) > 1:
            out.append(f"`{f['id']}` ({f['label']}) is an instance of {', '.join(c.label(a) for a in arch)}.")
    return out


def coverage_gaps(c):
    out = []
    label = {r["id"]: r["label"] for r in REGIONS}
    used = defaultdict(set)
    for f in c.figures:
        for i in f.get("instance_of", []):
            used[i["archetype"]].add(f.get("culture_region"))
    anywhere = set().union(*used.values()) if used else set()
    empty = [r for r in REGIONS if r["id"] not in anywhere]
    if empty:
        out.append("No figure from: " + ", ".join(f"{r['label']} ({r['group']})" for r in empty) + ".")
    else:
        out.append(f"Every one of the {len(REGIONS)} reference regions has at least one figure.")
    per = defaultdict(int)
    for f in c.figures:
        per[f.get("culture_region")] += 1
    counts = sorted(((per[r["id"]], label[r["id"]]) for r in REGIONS), key=lambda x: (x[0], x[1]))
    out.append("Figures per region, fewest first (shows where the data is thin): "
               + "; ".join(f"{lab} {n}" for n, lab in counts) + ".")
    for a in c.archetypes:
        missing = [r for r in REGIONS if r["id"] not in used[a["id"]]]
        have = len(REGIONS) - len(missing)
        cradles = [label[r["id"]] for r in missing if r["group"] == "cradle"]
        line = f"`{a['id']}` ({a['label']}): figures from {have} of {len(REGIONS)} regions."
        if cradles:
            line += f" Missing cradles: {', '.join(cradles)}."
        out.append(line)
    return out


QUERIES = [
    ("recorded-out-of-order", "Recorded out of order", recorded_out_of_order,
     "Historical edges where the source is written down after the target. Usually a sign that a tradition is older than its first record."),
    ("disputed", "Disputed claims", disputed,
     "Claims with evidence on both sides, and categories whose existence is disputed."),
    ("unexplained-resemblance", "Unexplained resemblance", unexplained_resemblance,
     "Medium or high resemblance with no chain of historical edges between the figures: independent invention, or a missing link."),
    ("one-way-dating", "Influence possible only one way", one_way_dating,
     "Dates are first records, not origins. A late-recorded oral tradition can be older than these dates suggest."),
    ("unsourced-claims", "Claims waiting for evidence", unsourced_claims,
     "Historical claims asserted with confidence but no cited evidence yet."),
    ("multi-archetype", "Figures in more than one archetype", multi_archetype,
     "Overlaps that may show two archetypes are not cleanly separate."),
    ("coverage-gaps", "Coverage gaps by region", coverage_gaps,
     "A gap means no figure has been entered yet, or the evidence has not survived. It is not evidence that the archetype was absent."),
]


def build_report(records):
    c = Catalog(records)
    lines = ["# Research threads", ""]
    lines.append(f"Generated from {len(c.figures)} figures and {len(c.edges)} edges. "
                 "Each section is a fixed query; see tools/research_threads.py.")
    total = 0
    for key, title, fn, about in QUERIES:
        found = fn(c)
        total += len(found)
        lines += ["", f"## {title} ({len(found)})", "", f"{about} Query: `{key}`.", ""]
        lines += [f"- {x}" for x in found] if found else ["None found."]
    return "\n".join(lines) + "\n", total


def main(argv):
    out = None
    if "--out" in argv:
        i = argv.index("--out")
        out = Path(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
    paths = [Path(p) for p in argv] if argv else sorted(DEFAULT_DIR.glob("*.jsonl"))
    if not paths:
        print(f"No files found in {DEFAULT_DIR.relative_to(ROOT)}/.")
        return 0
    report, total = build_report(load(paths))
    if out:
        out.write_text(report, encoding="utf-8")
        print(f"Wrote {total} threads to {out}")
    else:
        print(report, end="")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
