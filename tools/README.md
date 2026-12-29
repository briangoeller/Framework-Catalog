# Tools

Scripts that build the site and check the catalog data.

## `build_site.py`

Builds the index and entry pages in `docs/` from the JSONL and the manifest. Uses the page template in `tools/templates/` and the stylesheet and filter script in `tools/static/`. Standard library only.

```
python3 tools/build_site.py && python3 tools/build_graph.py && python3 tools/build_globe.py && python3 tools/build_archetypes.py && python3 tools/build_finder.py
```

It deletes and recreates `docs/`, so always run the other four after it. If a template or static file is missing, it stops before deleting anything.

## `build_finder.py`

Builds `docs/finder.html`, where someone describes a situation and an AI picks entries that may help. Page, script, prompts and rules are in `tools/finder/`; the server that calls Claude is in `relay/`. Test the rules at no cost with `node tools/finder/test.mjs`. `--private DIR` makes a copy that runs on the viewer's own Claude account.

## `dates.py`

Checks the date marks and date fields against the rules in `schema/dates.md`: every doubtful or disputed date has a reason, and confidence ratings agree with the marks. It also enforces `schema/confidence.md`: a "high" rating needs a recorded source. `build_site.py` runs the same checks and stops before changing `docs/` if any fail.

```
python3 tools/dates.py
```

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
- **Cross-record layer (standard library only):** unique ids, every reference resolves, date ranges run forward, no self-loops or duplicate edges, `framework_refs` name real entries in `jsonl/`, every figure's and survey's `culture_region` is in `schema/archetypes/regions.json`, every theory's `framework_ref` names a catalog entry, edge ends have the record types their family allows, an intellectual edge cannot run backwards in time, and a historical edge cannot run backwards in time (the source figure's earliest attested date may not be later than the target's latest).

```
python3 tools/verify_archetypes.py                       # all of jsonl/archetypes/
python3 tools/verify_archetypes.py schema/archetypes/examples/worked-example.jsonl
```

Exits 1 on any error, so it can gate CI later. Warnings (such as a historical edge with no dates to check) exit 0. `schema/archetypes/examples/invalid-example.jsonl` is a fixture that should produce 11 errors.

Like `verify.py`, it does not verify facts: a record that passes is consistent, not true.

## `research_threads.py`

Lists research threads in the archetype catalog: patterns in the data worth a person's attention. Each section is a fixed, named query, so the same data always gives the same threads, and new records surface new threads without anyone writing commentary. The report says what the data shows and leaves the reading to you.

| Query | Finds |
| --- | --- |
| `recorded-out-of-order` | Historical edges whose source is written down after its target, often an oral tradition recorded late |
| `disputed` | Edges with counter-evidence, and archetypes marked contested |
| `unexplained-resemblance` | Medium or high resemblance with no chain of historical edges between the figures |
| `one-way-dating` | Resemblance pairs where dates rule out influence in one direction |
| `unsourced-claims` | Confident historical edges with no evidence yet |
| `multi-archetype` | Figures that are instances of two or more archetypes |
| `coverage-gaps` | Figures per reference region, and the cradle regions each archetype has no figure from yet |
| `theory-lineage` | For each theory, the earlier theories it draws on, traced back to its oldest roots |
| `theory-evidence` | The regions of the figures each theory cites, and how widely the archetypes it adopts are attested |
| `theory-born-categories` | Archetypes a theory coined, with any dispute; tests of that theory on them are circular |
| `theory-tests` | Each theory prediction counted against the data, flagged when the theory defined the category |
| `outside-tests` | What recorded tests on outside data say about each theory |

```
python3 tools/research_threads.py                    # print the report
python3 tools/research_threads.py --out threads.md   # save it
```

Run `verify_archetypes.py` first; this script assumes the records are valid. Standard library only.

## `build_graph.py`

Builds the lineage graph data for the static site. Reads `parent_of`, `child_of`, `siblings` and `derived_from` from every JSONL entry (with the manifest override applied, via `build_site.load_entries`) and writes:

- `docs/data/graph.json`: nodes, typed edges, unresolved names, summary stats

The globe page shows these links.

```
python3 tools/build_graph.py
```

Edge model: `parent_of`/`child_of` merge into one parent → child edge; `derived_from` becomes source → derived; `siblings` is undirected. Each edge records which entry asserted it, so links listed by only one side are counted as "one-sided". A reference that matches only an entry's alias (not its name) is linked but flagged "alias match". References that match nothing are listed as unresolved.

## `build_globe.py` and `globe/layout.py`

Build the globe (`docs/globe.html`), which shows every entry and link. Each entry sits on one of ten continents, by the gravity it has in `manifest/gravities.csv`. The page source is `tools/globe/globe.html`. `docs/graph.html`, the address of the old lineage graph, sends visitors to the globe.

```
python3 tools/globe/layout.py    # only after entries, links or gravities change
python3 tools/build_globe.py     # every build
```

`layout.py` works out coastlines, borders and positions and saves them in `tools/globe/layout.json`. It needs `numpy`, `scipy`, `networkx` and `contourpy`. `build_globe.py` uses the standard library only, and stops if an entry has no gravity or the layout is out of date. Continent centers are fixed in `layout.py`, so new links reshape a continent without moving it.

It also copies the vendored D3 7.9.2 (ISC licence, `tools/globe/d3.LICENSE`) that the globe and the archetype explorer use. Deep links work: `globe.html#OODA%20Loop`.

To preview locally, serve the folder (the page fetches JSON, so opening the file directly won't work): `python3 -m http.server -d docs`.

## `build_archetypes.py`

Builds the archetype explorer (`docs/archetypes.html`) from `jsonl/archetypes/`. It writes `docs/data/archetypes.json`, with figures carrying their attestations and names and edges carrying their cited sources and the research threads, and copies the page and script from `tools/archetypes/`.

```
python3 tools/verify_archetypes.py && python3 tools/build_archetypes.py
```

The page shows archetypes as boxes and figures as dots. Historical links are solid blue, with an arrow when directed. Resemblances are dashed orange. Thicker means higher confidence, and faded or hollow means `proposed`. Click anything to see its evidence. "By date" places figures on a time axis at their earliest attested date. The side panel lists the research threads, with links into the graph. Deep links work: `archetypes.html#fig:akan.anansi`.

`build_site.py` deletes and recreates `docs/`, which removes the globe and explorer pages. After running it, run `build_graph.py`, `build_globe.py` and `build_archetypes.py` again.

