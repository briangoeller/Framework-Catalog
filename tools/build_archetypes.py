#!/usr/bin/env python3
"""Build the archetype explorer for the static site.

Reads jsonl/archetypes/*.jsonl and writes:

  docs/data/archetypes.json   archetypes, theories (with the origin
                              discipline of their catalog entry), figures
                              (with their attestations and names), edges
                              (with cited sources), culture regions,
                              research threads
  docs/archetypes.html        the explorer page (copied from tools/archetypes/)
  docs/static/archetypes.js   view logic
  docs/static/d3.v7.min.js    vendored D3 (shared with the lineage graph)

Run from the repo root, after build_site.py (which clears docs/):
  python3 tools/build_archetypes.py

Run tools/verify_archetypes.py first: this script assumes valid records.
Standard library only.
"""

import hashlib
import json
import shutil
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import research_threads  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "jsonl" / "archetypes"
SRC_DIR = REPO_ROOT / "tools" / "archetypes"
REGIONS = REPO_ROOT / "schema" / "archetypes" / "regions.json"
CATALOG_DIR = REPO_ROOT / "jsonl"


def catalog_disciplines():
    """Map catalog entry name -> origin_discipline, for theory ordering."""
    out = {}
    for path in sorted(CATALOG_DIR.glob("*.jsonl")):
        with open(path, encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    r = json.loads(line)
                    if r.get("name"):
                        out[r["name"]] = r.get("origin_discipline")
    return out
OUT_DIR = REPO_ROOT / "docs"


def build(records):
    by_type = defaultdict(list)
    for r in records:
        by_type[r["type"]].append(r)
    sources = {s["id"]: s for s in by_type["source"]}
    cat = research_threads.Catalog(records)

    atts = defaultdict(list)
    for a in by_type["attestation"]:
        atts[a["figure"]].append(a)
    names = defaultdict(list)
    for n in by_type["name"]:
        names[n["figure"]].append(n)

    figures = []
    for f in by_type["figure"]:
        span = cat.span.get(f["id"])
        figures.append(dict(
            f,
            archetypes=[i["archetype"] for i in f.get("instance_of", [])],
            attestations=atts[f["id"]],
            names=names[f["id"]],
            span=list(span) if span else None,
        ))

    edges = [e for e in by_type["edge"]]
    degree = Counter()
    for e in edges:
        degree[e["from"]] += 1
        degree[e["to"]] += 1
    for f in figures:
        f["degree"] = degree[f["id"]]

    threads = []
    for key, title, fn, about in research_threads.QUERIES:
        threads.append({"key": key, "title": title, "about": about, "items": fn(cat)})

    stats = {
        "archetypes": len(by_type["archetype"]),
        "theories": len(by_type["theory"]),
        "figures": len(figures),
        "attestations": len(by_type["attestation"]),
        "edges_by_family": dict(Counter(e["family"] for e in edges)),
        "status": dict(Counter(r.get("status") for r in records if r["type"] in ("figure", "edge"))),
        "sources": len(sources),
    }
    disciplines = catalog_disciplines()
    theories = [dict(t, origin_discipline=disciplines.get(t.get("framework_ref")))
                for t in cat.theories]
    with open(REGIONS, encoding="utf-8") as f:
        regions = json.load(f)["regions"]
    return {
        "archetypes": by_type["archetype"],
        "theories": theories,
        "regions": regions,
        "figures": figures,
        "edges": edges,
        "sources": sources,
        "motifs": {m["code"]: m for m in by_type["motif"]},
        "threads": threads,
        "stats": stats,
    }


def main():
    paths = sorted(DATA_DIR.glob("*.jsonl"))
    if not paths:
        print(f"No files in {DATA_DIR.relative_to(REPO_ROOT)}/; nothing to build.")
        return 0
    data = build(research_threads.load(paths))
    (OUT_DIR / "data").mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "static").mkdir(parents=True, exist_ok=True)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (OUT_DIR / "data" / "archetypes.json").write_text(payload, encoding="utf-8")
    script = (SRC_DIR / "archetypes.js").read_text(encoding="utf-8")
    (OUT_DIR / "static" / "archetypes.js").write_text(script, encoding="utf-8")
    # GitHub Pages lets browsers cache files for ten minutes, so after a deploy
    # a browser could pair the new page with the old script. Stamping the
    # script URL with a hash of the script and data makes every build fetch
    # fresh copies; the script passes the stamp on to its data request.
    version = hashlib.sha256((script + payload).encode("utf-8")).hexdigest()[:10]
    page = (SRC_DIR / "archetypes.html").read_text(encoding="utf-8")
    stamped = page.replace('src="static/archetypes.js"', f'src="static/archetypes.js?v={version}"')
    if stamped == page:
        raise SystemExit("archetypes.html no longer loads static/archetypes.js; cannot add the version stamp")
    (OUT_DIR / "archetypes.html").write_text(stamped, encoding="utf-8")
    shutil.copy(REPO_ROOT / "tools" / "graph" / "d3.v7.min.js", OUT_DIR / "static" / "d3.v7.min.js")
    s = data["stats"]
    print(f"Archetypes: {s['archetypes']} archetypes, {s['figures']} figures, "
          f"{s['attestations']} attestations, edges {s['edges_by_family']}, "
          f"{sum(len(t['items']) for t in data['threads'])} research threads")
    return 0


if __name__ == "__main__":
    sys.exit(main())
