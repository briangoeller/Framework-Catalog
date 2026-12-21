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
- `~` and "or" go in `year_or_decade` only. `?` may also be used in `primary_sources`, `originators` and `extended_summary`, as in `Coerver, W. (1981?).` Mark the date everywhere it appears in those fields.
- `~` and `?` come from ISO 8601-2 (Extended Date/Time Format). That standard writes `~` after the date; the catalog writes it before.

## Fields

All three are optional.

- `date_status`: whether the dates in `year_or_decade` have been checked. If absent, the entry counts as `proposed`.
  - `proposed`: not checked.
  - `sourced`: every date has been looked up and `date_sources` says where. No date may still carry `?`.
  - `reviewed`: a person has confirmed the dates.
- `date_sources`: a list of the sources used.
- `date_notes`: one item for each `?` or "or" date, with `date` (exactly as written), `reason`, `founding: true` if it is the framework's founding date, and `main_source: true` if the doubt is about the framework's main source.

```json
"date_notes": [{"date": "1981?", "reason": "Title not found in any library record.", "founding": true, "main_source": true}]
```

## Effect on confidence

`year_confidence` rates the founding date only.

- Founding date marked `?`: `low`, and `needs_verification` is true.
- Founding date disputed: `medium` at most.
- `~` has no effect. An approximate date can be well established.

`sources_confidence` follows the same pattern.

- Main source marked `?`: `low`, and `needs_verification` is true.
- Main source disputed, or any other source marked `?`: `medium` at most.

## Accurate as of

`date_status` covers when things happened. It cannot show that a rule or standard has since been replaced. Two more optional fields do that.

- `as_of`: the date (`YYYY-MM-DD`) someone last confirmed, from an outside source, that the entry describes the current version.
- `as_of_sources`: a list of the sources used.

Set `as_of` only after checking current status. Confirming a historical date is not enough. The site shows "Accurate as of 21 December 2026". Entries in governance and compliance or cybersecurity with no `as_of` show "Current status not checked".

`tools/dates.py` lists entries whose `as_of` is more than a year old, so they can be rechecked.

## Check

```
python3 tools/dates.py
```
