#!/usr/bin/env python3
"""Build the lineage graph for the static site.

Reads the four lineage fields of every entry (parent_of, child_of, siblings,
derived_from), turns them into one typed graph, and writes:

  docs/data/graph.json      nodes, edges, unresolved references, summary stats
  docs/graph.html           interactive network view (copied from tools/graph/)
  docs/static/graph.js      view logic
  docs/static/d3.v7.min.js  vendored D3 7.9.2 (ISC licence, see tools/graph/)

Run from the repo root, after (or instead of) build_site.py:
  python3 tools/build_graph.py

Pure stdlib. Reuses load_entries() so the manifest override is applied exactly
as on the entry pages.

Edge model
----------
  hierarchy   parent -> child. "A parent_of B" and "B child_of A" are the same
              edge. `asserted_by` records which side(s) state it, so one-sided
              claims (only the parent or only the child mentions it) are visible.
  derived     source -> derived. "B derived_from A" becomes A -> B.
  sibling     undirected. Stored once with the names in sorted order;
              `asserted_by` records whether one or both entries list the other.

Name resolution
---------------
  1. exact name, case-insensitive          -> match "exact"
  2. an entry's alias, case-insensitive    -> match "alias" (a guess, flagged)
  3. otherwise                             -> listed under "unresolved"
"""

import json
import shutil
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_site import load_entries  # noqa: E402
from dates import display_text  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "tools" / "graph"
OUT_DIR = REPO_ROOT / "docs"

LINEAGE_FIELDS = ["parent_of", "child_of", "siblings", "derived_from"]


def split_refs(value):
    return [s.strip() for s in str(value or "").split(";") if s.strip()]


def split_aliases(value):
    # Aliases are free text; both ";" and "," occur as separators.
    out = []
    for chunk in str(value or "").replace(",", ";").split(";"):
        chunk = chunk.strip()
        if chunk:
            out.append(chunk)
    return out


def build_resolver(entries):
    by_name = {e["name"].lower(): e["name"] for e in entries}
    by_alias = defaultdict(set)
    for e in entries:
        for a in split_aliases(e.get("aliases")):
            if a.lower() not in by_name:
                by_alias[a.lower()].add(e["name"])

    def resolve(ref):
        key = ref.lower()
        if key in by_name:
            return by_name[key], "exact"
        if key in by_alias and len(by_alias[key]) == 1:
            return next(iter(by_alias[key])), "alias"
        return None, None

    return resolve


def build_graph(entries):
    resolve = build_resolver(entries)
    edges = {}  # (type, a, b) -> edge dict
    unresolved = []

    def add(etype, a, b, asserted_by, field, raw, match):
        if a == b:
            return
        if etype == "sibling":
            a, b = sorted((a, b))
        key = (etype, a, b)
        edge = edges.setdefault(key, {
            "type": etype, "source": a, "target": b,
            "asserted_by": [], "fields": [], "alias_match": False,
        })
        if asserted_by not in edge["asserted_by"]:
            edge["asserted_by"].append(asserted_by)
        if field not in edge["fields"]:
            edge["fields"].append(field)
        if match == "alias":
            edge["alias_match"] = True
            edge.setdefault("alias_refs", []).append(raw)

    for e in entries:
        me = e["name"]
        for field in LINEAGE_FIELDS:
            for ref in split_refs(e.get(field)):
                other, match = resolve(ref)
                if other is None:
                    unresolved.append({"from": me, "field": field, "ref": ref})
                    continue
                if field == "parent_of":
                    add("hierarchy", me, other, me, field, ref, match)
                elif field == "child_of":
                    add("hierarchy", other, me, me, field, ref, match)
                elif field == "derived_from":
                    add("derived", other, me, me, field, ref, match)
                elif field == "siblings":
                    add("sibling", me, other, me, field, ref, match)

    edge_list = sorted(edges.values(),
                       key=lambda d: (d["type"], d["source"], d["target"]))
    for d in edge_list:
        d["reciprocal"] = len(d["asserted_by"]) == 2

    info = {e["name"]: e for e in entries}
    degree = Counter()
    for d in edge_list:
        degree[d["source"]] += 1
        degree[d["target"]] += 1
        d["cross_discipline"] = (
            info[d["source"]].get("origin_discipline")
            != info[d["target"]].get("origin_discipline"))

    nodes = []
    for e in entries:
        nodes.append({
            "id": e["name"],
            "slug": e["_slug"],
            "discipline": e.get("origin_discipline", ""),
            "type": e.get("type", ""),
            "band": e.get("rigor_band", ""),
            "year": display_text(e.get("year_or_decade", "")),
            "summary": e.get("one_line_summary", ""),
            "needs_verification": e.get("needs_verification") in (True, "true", "True"),
            "degree": degree[e["name"]],
        })

    components = connected_components([n["id"] for n in nodes], edge_list)
    comp_of = {}
    for i, comp in enumerate(components):
        for name in comp:
            comp_of[name] = i
    for n in nodes:
        n["component"] = comp_of[n["id"]]

    by_type = Counter(d["type"] for d in edge_list)
    stats = {
        "nodes": len(nodes),
        "edges": len(edge_list),
        "edges_by_type": dict(by_type),
        "one_sided_by_type": dict(Counter(
            d["type"] for d in edge_list
            if d["type"] in ("hierarchy", "sibling") and not d["reciprocal"])),
        "cross_discipline_edges": sum(d["cross_discipline"] for d in edge_list),
        "isolated_nodes": sum(1 for n in nodes if n["degree"] == 0),
        "components_with_2plus": sum(1 for c in components if len(c) > 1),
        "largest_component": max(len(c) for c in components),
        "unresolved_refs": len(unresolved),
        "alias_matched_edges": sum(d["alias_match"] for d in edge_list),
    }
    return {"nodes": nodes, "edges": edge_list,
            "unresolved": unresolved, "stats": stats}


def connected_components(names, edges):
    parent = {n: n for n in names}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for d in edges:
        ra, rb = find(d["source"]), find(d["target"])
        if ra != rb:
            parent[ra] = rb
    groups = defaultdict(list)
    for n in names:
        groups[find(n)].append(n)
    return sorted(groups.values(), key=len, reverse=True)


def main():
    entries = load_entries()
    graph = build_graph(entries)

    (OUT_DIR / "data").mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "static").mkdir(parents=True, exist_ok=True)
    with open(OUT_DIR / "data" / "graph.json", "w", encoding="utf-8") as f:
        json.dump(graph, f, ensure_ascii=False, separators=(",", ":"))

    shutil.copy(SRC_DIR / "graph.html", OUT_DIR / "graph.html")
    shutil.copy(SRC_DIR / "graph.js", OUT_DIR / "static" / "graph.js")
    shutil.copy(SRC_DIR / "d3.v7.min.js", OUT_DIR / "static" / "d3.v7.min.js")

    s = graph["stats"]
    print(f"Graph: {s['nodes']} nodes, {s['edges']} edges {s['edges_by_type']}")
    print(f"  one-sided (hierarchy/sibling): {s['one_sided_by_type']}")
    print(f"  cross-discipline edges: {s['cross_discipline_edges']}")
    print(f"  isolated nodes: {s['isolated_nodes']}; "
          f"components (2+ nodes): {s['components_with_2plus']}; "
          f"largest: {s['largest_component']}")
    print(f"  unresolved refs: {s['unresolved_refs']}; "
          f"alias-matched edges: {s['alias_matched_edges']}")


if __name__ == "__main__":
    main()
