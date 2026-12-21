#!/usr/bin/env python3
"""Checks for the archetype catalog records (schema/archetypes/).

Two layers:
  1. Schema: each record is validated against its JSON Schema. Needs the
     `jsonschema` package; if it is missing this layer is skipped with a warning.
  2. Cross-record (standard library only):
     - ids are unique
     - every reference resolves (figures, archetypes, attestations, sources)
     - era ranges have earliest <= latest
     - a directed historical edge cannot run backwards in time: the source
       figure's earliest attested date must not be later than the target's
       latest (dates from composed, witnessed and refers_to)
     - evidence attestations belong to one of the edge's two figures
     - no self-loops; no duplicate edges
     - archetype framework_refs name real entries in jsonl/
     - figure and survey culture_region is a region in schema/archetypes/regions.json
     - a test's theories, archetypes, sources and analysis folder exist
     - every theory names a real framework-catalog entry (its parent)
     - an intellectual edge cannot run backwards in time (theory eras)
     - edge ends have the record types their family allows

It does not verify facts. A record that passes is well-formed and internally
consistent, not true.

Usage:
  python3 tools/verify_archetypes.py                 # jsonl/archetypes/*.jsonl
  python3 tools/verify_archetypes.py FILE [FILE ...]

Exit code 1 if any error is found; warnings alone exit 0.
"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_DIR = ROOT / "schema" / "archetypes"
DEFAULT_GLOB = ROOT / "jsonl" / "archetypes"
FRAMEWORK_DIR = ROOT / "jsonl"

REGION_IDS = {r["id"] for r in json.loads((SCHEMA_DIR / "regions.json").read_text(encoding="utf-8"))["regions"]}

RECORD_TYPES = ["archetype", "figure", "attestation", "name", "edge", "source", "motif", "theory", "survey", "test"]

# Record types allowed at each end of an edge, by family: (from, to)
EDGE_ENDS = {
    "intellectual": (["theory"], ["theory"]),
    "theory-claim": (["theory"], ["archetype", "figure"]),
}
DEFAULT_ENDS = (["figure", "archetype"], ["figure", "archetype"])


class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def error(self, where, msg):
        self.errors.append((where, msg))

    def warn(self, where, msg):
        self.warnings.append((where, msg))


def load_records(paths, rep):
    records = []
    for path in paths:
        with open(path, encoding="utf-8") as f:
            for line_num, line in enumerate(f, 1):
                line = line.strip()
                if not line:
                    continue
                where = f"{path.name}:{line_num}"
                try:
                    rec = json.loads(line)
                except json.JSONDecodeError as e:
                    rep.error(where, f"invalid JSON: {e}")
                    continue
                if not isinstance(rec, dict) or rec.get("type") not in RECORD_TYPES:
                    rep.error(where, f"unknown or missing 'type' (expected one of {RECORD_TYPES})")
                    continue
                records.append((where, rec))
    return records


def schema_layer(records, rep):
    try:
        from jsonschema import Draft202012Validator
        from referencing import Registry, Resource
    except ImportError:
        rep.warn("schema", "jsonschema not installed; schema checks skipped (pip install jsonschema)")
        return
    schemas = {p.name: json.loads(p.read_text(encoding="utf-8")) for p in SCHEMA_DIR.glob("*.schema.json")}
    registry = Registry().with_resources(
        [(s["$id"], Resource.from_contents(s)) for s in schemas.values()]
    )
    validators = {}
    for t in RECORD_TYPES:
        validators[t] = Draft202012Validator(schemas[f"{t}.schema.json"], registry=registry)
    for where, rec in records:
        for err in validators[rec["type"]].iter_errors(rec):
            path = "/".join(str(p) for p in err.absolute_path) or "(record)"
            rep.error(where, f"schema: {path}: {err.message}")


def framework_names():
    names = set()
    for p in FRAMEWORK_DIR.glob("*.jsonl"):
        with open(p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    try:
                        names.add(json.loads(line).get("name", ""))
                    except json.JSONDecodeError:
                        pass
    return names


def era_bounds(era):
    if isinstance(era, dict) and isinstance(era.get("earliest"), int) and isinstance(era.get("latest"), int):
        return era["earliest"], era["latest"]
    return None


def cross_layer(records, rep):
    by_id = {}
    for where, rec in records:
        rid = rec.get("code") if rec["type"] == "motif" else rec.get("id")
        if not rid:
            continue
        if rid in by_id:
            rep.error(where, f"duplicate id {rid} (first at {by_id[rid][0]})")
        else:
            by_id[rid] = (where, rec)

    def kind_of(rid):
        hit = by_id.get(rid)
        return hit[1]["type"] if hit else None

    def ref(where, rid, expected, label):
        if rid is None:
            return
        k = kind_of(rid)
        if k is None:
            rep.error(where, f"{label} '{rid}' does not resolve to any record")
        elif k not in expected:
            rep.error(where, f"{label} '{rid}' is a {k}, expected {' or '.join(expected)}")

    def check_evidence(where, items, label):
        for ev in items or []:
            ref(where, ev.get("source"), ["source"], f"{label}.source")
            for a in ev.get("attestations", []):
                ref(where, a, ["attestation"], f"{label}.attestations")

    def check_era(where, era, label):
        b = era_bounds(era)
        if b and b[0] > b[1]:
            rep.error(where, f"{label}: earliest {b[0]} is after latest {b[1]}")

    # Attested date span per figure, from attestations only
    attested = defaultdict(list)
    for where, rec in records:
        if rec["type"] == "attestation":
            for field in ("composed", "witnessed", "refers_to"):
                b = era_bounds(rec.get(field))
                if b:
                    attested[rec.get("figure")].append(b)

    def span(fig_id):
        spans = attested.get(fig_id)
        if spans:
            return min(s[0] for s in spans), max(s[1] for s in spans), "attestations"
        hit = by_id.get(fig_id)
        b = era_bounds(hit[1].get("era")) if hit else None
        if b:
            return b[0], b[1], "figure era"
        return None

    fw_cache = []

    def fw_names_once():
        if not fw_cache:
            fw_cache.append(framework_names())
        return fw_cache[0]

    seen_edges = Counter()

    for where, rec in records:
        t = rec["type"]
        if t == "archetype":
            for s in rec.get("sources", []):
                ref(where, s, ["source"], "sources")
            ref(where, rec.get("coined_by"), ["theory"], "coined_by")
            if rec.get("framework_refs"):
                for n in rec["framework_refs"]:
                    if n not in fw_names_once():
                        rep.warn(where, f"framework_refs '{n}' is not an entry name in jsonl/")
        elif t == "figure":
            check_era(where, rec.get("era"), "era")
            if rec.get("culture_region") and rec["culture_region"] not in REGION_IDS:
                rep.error(where, f"culture_region '{rec['culture_region']}' is not in schema/archetypes/regions.json")
            for i, inst in enumerate(rec.get("instance_of", [])):
                ref(where, inst.get("archetype"), ["archetype"], f"instance_of[{i}].archetype")
                check_evidence(where, inst.get("evidence"), f"instance_of[{i}].evidence")
            fe = era_bounds(rec.get("era"))
            sp = attested.get(rec.get("id"))
            if fe and sp:
                lo, hi = min(s[0] for s in sp), max(s[1] for s in sp)
                if lo < fe[0] or hi > fe[1]:
                    rep.warn(where, f"era {fe[0]}..{fe[1]} does not cover its attestations ({lo}..{hi})")
        elif t == "attestation":
            ref(where, rec.get("figure"), ["figure"], "figure")
            ref(where, rec.get("source"), ["source"], "source")
            check_era(where, rec.get("composed"), "composed")
            check_era(where, rec.get("witnessed"), "witnessed")
            check_era(where, rec.get("refers_to"), "refers_to")
        elif t == "name":
            ref(where, rec.get("figure"), ["figure"], "figure")
            for i, step in enumerate(rec.get("etymology", [])):
                ref(where, step.get("source"), ["source"], f"etymology[{i}].source")
            ref(where, (rec.get("root") or {}).get("source"), ["source"], "root.source")
        elif t == "theory":
            check_era(where, rec.get("era"), "era")
            for s in rec.get("sources", []):
                ref(where, s, ["source"], "sources")
            n = rec.get("framework_ref")
            if n is not None and n not in fw_names_once():
                rep.error(where, f"framework_ref '{n}' is not an entry name in jsonl/ (a theory needs its catalog entry first)")
            for i, pr in enumerate(rec.get("predicts", []) or []):
                ref(where, pr.get("archetype"), ["archetype"], f"predicts[{i}].archetype")
                for r in pr.get("regions", []) or []:
                    if r not in REGION_IDS:
                        rep.error(where, f"predicts[{i}].regions '{r}' is not in schema/archetypes/regions.json")
                if pr.get("kind") in ("present-in-regions", "absent-from-regions") and not pr.get("regions"):
                    rep.error(where, f"predicts[{i}]: {pr['kind']} needs regions")
        elif t == "survey":
            ref(where, rec.get("archetype"), ["archetype"], "archetype")
            ref(where, rec.get("source"), ["source"], "source")
            if rec.get("culture_region") and rec["culture_region"] not in REGION_IDS:
                rep.error(where, f"culture_region '{rec['culture_region']}' is not in schema/archetypes/regions.json")
        elif t == "test":
            for s in rec.get("data_sources", []):
                ref(where, s, ["source"], "data_sources")
            for a in rec.get("archetypes", []) or []:
                ref(where, a, ["archetype"], "archetypes")
            for i, fi in enumerate(rec.get("findings", [])):
                ref(where, fi.get("theory"), ["theory"], f"findings[{i}].theory")
            if rec.get("analysis") and not (ROOT / rec["analysis"]).is_dir():
                rep.error(where, f"analysis '{rec['analysis']}' is not a folder in this repo")
        elif t == "motif":
            if rec.get("parent"):
                ref(where, rec["parent"], ["motif"], "parent")
        elif t == "edge":
            f, to, fam, rel = rec.get("from"), rec.get("to"), rec.get("family"), rec.get("relation")
            ends = EDGE_ENDS.get(fam, DEFAULT_ENDS)
            ref(where, f, ends[0], "from")
            ref(where, to, ends[1], "to")
            check_evidence(where, rec.get("evidence"), "evidence")
            check_evidence(where, rec.get("counter_evidence"), "counter_evidence")
            if f == to:
                rep.error(where, "edge connects a record to itself")
            key = (rel, f, to) if rec.get("directed") else (rel, *sorted([str(f), str(to)]))
            seen_edges[key] += 1
            if seen_edges[key] == 2:
                rep.warn(where, f"duplicate edge {rel} between {f} and {to}")
            for ev in rec.get("evidence", []) or []:
                for a in ev.get("attestations", []):
                    hit = by_id.get(a)
                    if hit and hit[1]["type"] == "attestation" and hit[1].get("figure") not in (f, to):
                        rep.warn(where, f"evidence attestation '{a}' attests neither {f} nor {to}")
            if fam == "historical" and rec.get("directed") and kind_of(f) == "figure" and kind_of(to) == "figure":
                sf, st = span(f), span(to)
                if sf is None or st is None:
                    missing = f if sf is None else to
                    rep.warn(where, f"historical edge: no dates for {missing}, time order not checked")
                elif sf[0] > st[1]:
                    rep.error(
                        where,
                        f"historical edge runs backwards in time: {f} is first dated {sf[0]} "
                        f"({sf[2]}), after {to}'s latest date {st[1]} ({st[2]})",
                    )

        if t == "edge" and rec.get("family") == "intellectual" and kind_of(rec.get("from")) == "theory" and kind_of(rec.get("to")) == "theory":
            ef = era_bounds(by_id[rec["from"]][1].get("era"))
            et = era_bounds(by_id[rec["to"]][1].get("era"))
            if ef and et and ef[0] > et[1]:
                rep.error(
                    where,
                    f"intellectual edge runs backwards in time: {rec['from']} begins {ef[0]}, "
                    f"after {rec['to']} ends {et[1]}",
                )

    # Motif codes used but not in the lookup table: informational only
    used = set()
    for _, rec in records:
        used.update(rec.get("motifs", []) or [])
        used.update(rec.get("shared_motifs", []) or [])
        for tr in rec.get("diagnostic_traits", []) or []:
            if tr.get("motif"):
                used.add(tr["motif"])
    missing = sorted(c for c in used if kind_of(c) != "motif")
    if missing:
        rep.warn("motifs", f"{len(missing)} code(s) used without a motif record: {', '.join(missing[:10])}")


def main(argv):
    if argv:
        paths = [Path(p) for p in argv]
    else:
        paths = sorted(DEFAULT_GLOB.glob("*.jsonl"))
        if not paths:
            print(f"No files found in {DEFAULT_GLOB.relative_to(ROOT)}/. Pass files to check.")
            return 0
    rep = Report()
    records = load_records(paths, rep)
    schema_layer(records, rep)
    cross_layer(records, rep)

    counts = Counter(rec["type"] for _, rec in records)
    print("=" * 72)
    print("ARCHETYPE RECORD CHECK")
    print("=" * 72)
    print(f"Files: {len(paths)}   Records: {len(records)}   "
          + "  ".join(f"{t}={counts[t]}" for t in RECORD_TYPES if counts[t]))
    status = Counter(rec.get("status", "-") for _, rec in records if rec["type"] != "source")
    print("Status: " + ", ".join(f"{k}={v}" for k, v in status.most_common()))
    print(f"\nErrors: {len(rep.errors)}")
    for where, msg in rep.errors:
        print(f"  [{where}] {msg}")
    print(f"\nWarnings: {len(rep.warnings)}")
    for where, msg in rep.warnings:
        print(f"  [{where}] {msg}")
    return 1 if rep.errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
