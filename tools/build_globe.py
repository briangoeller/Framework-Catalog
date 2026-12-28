#!/usr/bin/env python3
"""Build the globe page. Run from the repo root, after build_site.py and build_graph.py.

Writes:
  docs/globe.html            the page (source in tools/globe/)
  docs/graph.html            sends old lineage graph links to the globe
  docs/data/globe.json       continents, entries and links
  docs/static/d3.v7.min.js   vendored D3 7.9.2 (ISC licence, see tools/globe/)

Positions come from tools/globe/layout.json. If entries, links or gravities have
changed since it was made, this stops and says to rerun tools/globe/layout.py.
Standard library only.
"""

import csv
import hashlib
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_graph import build_graph  # noqa: E402
from build_site import load_entries  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "tools" / "globe"
OUT_DIR = REPO_ROOT / "docs"
GRAVITY_FILE = REPO_ROOT / "manifest" / "gravities.csv"

GRAVITIES = ["Understand", "Decide", "Allocate", "Organize", "Contend",
             "Change", "Make", "Protect", "Value", "Express"]


def load_gravities(names):
    """entry name -> gravity, in file order. Stops on any gap or unknown name."""
    with open(GRAVITY_FILE, encoding="utf-8", newline="") as f:
        rows = [(r["name"], r["gravity"]) for r in csv.DictReader(f)]
    found = dict(rows)
    problems = [f"no gravity for: {n}" for n in names if n not in found]
    problems += [f"not in the catalog: {n}" for n in found if n not in names]
    problems += [f"unknown gravity: {n}: {g}" for n, g in rows if g not in GRAVITIES]
    if len(found) != len(rows):
        problems.append("an entry is listed twice")
    if problems:
        sys.exit(f"{GRAVITY_FILE.relative_to(REPO_ROOT)}:\n  " + "\n  ".join(problems))
    return found


def linked_pairs(graph):
    return sorted({tuple(sorted((d["source"], d["target"]))) for d in graph["edges"]})


def fingerprint(gravities, pairs):
    text = json.dumps([sorted(gravities.items()), pairs], ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def load_map():
    """What the layout needs: gravities, linked pairs, disciplines."""
    entries = load_entries()
    gravities = load_gravities({e["name"] for e in entries})
    return (gravities, linked_pairs(build_graph(entries)),
            {e["name"]: e["origin_discipline"] for e in entries})


def main():
    graph = build_graph(load_entries())
    gravities = load_gravities({n["id"] for n in graph["nodes"]})
    layout = json.loads((SRC_DIR / "layout.json").read_text(encoding="utf-8"))
    if layout["fingerprint"] != fingerprint(gravities, linked_pairs(graph)):
        sys.exit("The globe layout is out of date. Run: python3 tools/globe/layout.py")

    at = {name: [lon, lat] for name, lon, lat in layout["at"]}
    index = {n["id"]: i for i, n in enumerate(graph["nodes"])}
    kinds = {"hierarchy": "h", "derived": "d", "sibling": "s"}
    data = {
        "land": layout["land"],
        "entries": [{
            "n": n["id"], "g": GRAVITIES.index(gravities[n["id"]]), "t": n["type"],
            "d": n["discipline"], "b": n["band"], "y": n["year"], "s": n["summary"],
            "u": n["slug"], "f": int(n["needs_verification"]), "at": at[n["id"]],
        } for n in graph["nodes"]],
        "edges": [[index[d["source"]], index[d["target"]], kinds[d["type"]]]
                  for d in graph["edges"]],
    }
    (OUT_DIR / "data").mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "static").mkdir(parents=True, exist_ok=True)
    with open(OUT_DIR / "data" / "globe.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    shutil.copy(SRC_DIR / "globe.html", OUT_DIR / "globe.html")
    shutil.copy(SRC_DIR / "graph.html", OUT_DIR / "graph.html")
    shutil.copy(SRC_DIR / "d3.v7.min.js", OUT_DIR / "static" / "d3.v7.min.js")
    print(f"Globe: {len(index)} entries, {len(linked_pairs(graph))} linked pairs, "
          f"{len(layout['land'])} continents")


if __name__ == "__main__":
    main()
