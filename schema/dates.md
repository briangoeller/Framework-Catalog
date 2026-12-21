# Dates: marks and checks

How the framework catalog shows that a date is approximate, doubtful, disputed or simply unchecked. `tools/dates.py` enforces these rules, and `build_site.py` stops if any is broken.

## Marks on a date

| Situation | Write | Site shows |
| --- | --- | --- |
| **Approximate:** no exact date exists | `~80-90 CE` | c. 80-90 CE |
| **Doubtful:** there is a specific reason to doubt it, and it could not be confirmed | `1981?` | dotted underline, with the reason |
| **Disputed:** sources disagree | `1908 or 1910` | dotted underline, with the reason |

- A wrong date gets no mark. Correct it.
- Decades, centuries and ranges stay plain. "1970s" already states its precision.
- An unchecked date gets no `?`. Use `?` only with a specific reason.
- Marks go in `year_or_decade`. `?` may also be used in `primary_sources`, as in `Coerver, W. (1981?).`
- `~` and `?` come from ISO 8601-2 (Extended Date/Time Format). That standard writes `~` after the date; the catalog writes it before.

## Fields

All three are optional.

- `date_status`: whether the dates in `year_or_decade` have been checked. If absent, the entry counts as `proposed`.
  - `proposed`: not checked.
  - `sourced`: every date has been looked up and `date_sources` says where. No date may still carry `?`.
  - `reviewed`: a person has confirmed the dates.
- `date_sources`: a list of the sources used.
- `date_notes`: one item for each `?` or "or" date, with `date` (exactly as written), `reason`, and `founding: true` if it is the framework's founding date.

```json
"date_notes": [{"date": "1981?", "reason": "Title not found in any library record.", "founding": true}]
```

## Effect on confidence

`year_confidence` rates the founding date only.

- Founding date marked `?`: `low`, and `needs_verification` is true.
- Founding date disputed: `medium` at most.
- `~` has no effect. An approximate date can be well established.

## Check

```
python3 tools/dates.py
```
