# Tools

Scripts that operate on the catalog data. None of these are part of the build itself — they're audit and verification utilities.

## `verify.py`

Tier 1 mechanical scanner. Checks JSON validity, schema completeness, field-length sanity, confidence-flag distribution, AI-tone markers, primary-sources format, and repeated phrasing across entries.

It does **not** verify facts. Hallucination detection requires either a cross-model second pass (Tier 3) or human verification against authoritative sources (Tier 4).

### Run it

```
python3 tools/verify.py jsonl/batch_*.jsonl
```

Or against a sample:

```
python3 tools/verify.py jsonl/batch_01.jsonl jsonl/batch_22.jsonl jsonl/batch_44.jsonl
```

Output is a printed report. No external dependencies; pure standard library.

### Baseline (50-entry sample, May 2026)

- Parse errors: 0
- Schema completeness issues: 0
- AI-tone hits: minimal (~6% of entries contain any flagged marker)
- Confidence flag distribution: `originators_confidence` 100% high, others 96% high — flagged as suspiciously uniform; calibration audit pending in pass III
- Extended summary length: 0/50 within methodology range of 500–800 chars (median 1018; bloated rather than wrong)

Re-run after pass III edits to confirm the bloat is reduced and confidence distribution looks more credible.

## `verify_archetypes.py`

Checks the archetype catalog records defined in `schema/archetypes/`. It is separate from `verify.py` because the record types and rules are different.

- **Schema layer:** validates each record against its JSON Schema. Needs `pip install jsonschema`; without it this layer is skipped with a warning.
- **Cross-record layer (standard library only):** unique ids, every reference resolves, date ranges run forward, no self-loops or duplicate edges, `framework_refs` name real entries in `jsonl/`, and a historical edge cannot run backwards in time (the source figure's earliest attested date may not be later than the target's latest).

```
python3 tools/verify_archetypes.py                       # all of jsonl/archetypes/
python3 tools/verify_archetypes.py schema/archetypes/examples/worked-example.jsonl
```

Exits 1 on any error, so it can gate CI later. Warnings (such as a historical edge with no dates to check) exit 0. `schema/archetypes/examples/invalid-example.jsonl` is a fixture that should produce 7 errors.

Like `verify.py`, it does not verify facts: a record that passes is consistent, not true.

## `build_graph.py`

Builds the interactive lineage graph for the static site. Reads `parent_of`, `child_of`, `siblings` and `derived_from` from every JSONL entry (with the manifest override applied, via `build_site.load_entries`) and writes:

- `docs/data/graph.json`: nodes, typed edges, unresolved names, summary stats
- `docs/graph.html` + `docs/static/graph.js`: the view (sources in `tools/graph/`)
- `docs/static/d3.v7.min.js`: vendored D3 7.9.2 (ISC licence, `tools/graph/d3.LICENSE`)

```
python3 tools/build_graph.py
```

Edge model: `parent_of`/`child_of` merge into one parent → child edge; `derived_from` becomes source → derived; `siblings` is undirected. Each edge records which entry asserted it, so links listed by only one side are shown dashed as "one-sided". A reference that matches only an entry's alias (not its name) is linked but flagged "alias match". References that match nothing are listed, not drawn.

To preview locally, serve the folder (the page fetches JSON, so opening the file directly won't work): `python3 -m http.server -d docs`.
