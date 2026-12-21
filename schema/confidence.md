# Confidence ratings

Each entry rates three fields: `originators_confidence`, `year_confidence` and `sources_confidence`.

| Rating | Meaning |
| --- | --- |
| `high` | The field's main claim was checked against an outside source, and the source is recorded. |
| `medium` | Not yet checked, or only partly confirmed. It does not mean the claim is known to be wrong. |
| `low` | Doubtful, or a placeholder. |

The main claim is the main originator, the founding date, or the main source. Smaller details in the same field may still be unchecked.

## Fields

- `checked_on`: the date (`YYYY-MM-DD`) of the most recent check.
- `checked_sources`: the sources used, listed by field. Include only the fields that were checked.

```json
"checked_on": "2026-12-21",
"checked_sources": {"year": ["https://example.org/history"], "sources": ["https://example.org/catalog"]}
```

- A field rated `high` must have a source in `checked_sources`. `tools/dates.py` reports an error otherwise, and the site will not build.
- Reading an entry and noticing nothing wrong is not a check.
- Confirming the current version (`as_of` in `dates.md`) does not confirm the originators or the founding date.
- A new entry starts at `medium` or lower.
- A `medium` rating alone does not set `needs_verification`. Use that flag for a specific doubt.
