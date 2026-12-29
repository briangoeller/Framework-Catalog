# Framework Catalog

A cross-disciplinary catalog of frameworks, and of the theories, standards, bodies of knowledge, tools, practices, and techniques around them: 769 entries across 33 disciplines. 746 come from the v4.2 manifest (555 from v4 and 191 from Manifest II), 10 are archetype-theory entries added in December 2026, and 13 were added in December 2026 to fill gaps found by sorting the catalog by shape and purpose. A separate archetype catalog lives in `jsonl/archetypes/`.

Live site: https://briangoeller.github.io/Framework-Catalog/

## Repository layout

```
.
├── jsonl/        Enriched entries: the source of truth for content
│   └── archetypes/   Archetype catalog records
├── manifest/     Carry-forward CSVs: authoritative for the seven core fields
├── schema/       JSON Schemas; schema/archetypes/ defines the archetype catalog records;
│                 dates.md sets how uncertain dates are marked;
│                 confidence.md sets what each rating means;
│                 definition.md defines a framework and each `type`;
│                 gravities.md lists the ten needs that place entries on the globe
├── analysis/     Tests run on outside data, each with its protocol and results
├── tools/        Build, check and report scripts, with the site's templates and styles
├── relay/        The small server behind the Finder page; holds no secrets (see its README)
└── docs/         The generated site, served by GitHub Pages. Never edit by hand
```

## Source of truth

- **JSONL files** are the source of truth for enriched entry content.
- **The manifest CSV** is authoritative for the seven carry-forward fields: `name`, `aliases`, `type`, `origin_discipline`, `rigor_band`, `band_notes`, `one_line_summary`. The build applies this override. The entries in `batch_46`, `batch_47` and `batch_48` are not in the manifest, so their JSONL supplies all fields.
- **`docs/`** is generated from these files and can be rebuilt at any time.

## Rebuild the site

Run all five, in this order, from the repository root. `build_site.py` deletes and recreates `docs/`, so the others must follow it.

```
python3 tools/build_site.py
python3 tools/build_graph.py
python3 tools/build_globe.py
python3 tools/build_archetypes.py
python3 tools/build_finder.py
```

If you added an entry, give it a gravity in `manifest/gravities.csv` (see `schema/gravities.md`). After any change to entries, links or gravities, run `python3 tools/globe/layout.py` before `build_globe.py`, which stops with a reminder if you forget.

Then commit the changed `docs/` files. To change the site's look, edit `tools/templates/base.html` or `tools/static/`, not `docs/`. See `tools/README.md` for each script.

## Status

Pass II enrichment is complete. Pass III is under way: every entry has been checked once, and work on the links between entries continues (rules in `schema/lineage.md`). A "high" confidence rating means the field was checked against an outside source; see `schema/confidence.md`. 12 entries are flagged `needs_verification`.
