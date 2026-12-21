# Archetype schema

JSON Schemas (draft 2020-12) for the archetype catalog. This data set is separate from, and adds to, the 747 framework entries in `jsonl/`: nothing in the existing catalog changes.

The design is explained in the proposal doc, [Archetype schema extension proposal](https://claude.ai/artifact/3k84r5N443ewgrQSdeTBeU). This README is the short reference.

## Record types

Every record is one JSON object per line (JSONL) with a `type` field naming its schema.

| `type` | Schema | What it is | Id prefix |
| --- | --- | --- | --- |
| `archetype` | `archetype.schema.json` | Abstract, cross-cultural pattern (the Trickster). No culture or date. | `arch:` |
| `figure` | `figure.schema.json` | Culture-bound instance (Hermes, Loki). Carries culture, reference region, era. | `fig:` |
| `attestation` | `attestation.schema.json` | One dated appearance of a figure in a primary witness. The only record that sets dates. | `att:` |
| `name` | `name.schema.json` | A native-language name with structured etymology and root. | `name:` |
| `edge` | `edge.schema.json` | A typed, evidence-backed claim between two figures or archetypes. | `edge:` |
| `source` | `source.schema.json` | An edition, translation or study that other records cite. | `src:` |
| `motif` | `motif.schema.json` | Lookup record for a Thompson motif or ATU tale type. | `tmi:` / `atu:` |
| `theory` | `theory.schema.json` | A theory about archetypes (Jung, Frazer). Its parent is a framework-catalog entry; this record holds only its dates, mechanism and testable predictions. | `thy:` |
| `survey` | `survey.schema.json` | A recorded search that looked for an archetype in a stated body of material and did not find it. | `svy:` |
| `test` | `test.schema.json` | A statistical test on outside data, with its limits and what it says about each theory. | `tst:` |

Shared pieces (era, language, place, confidence, status, evidence) are in `common.schema.json`.

## Rules the schemas enforce

- **Status and evidence.** `status` is `proposed`, `sourced` or `reviewed`. Anything Claude proposes without a citation is `proposed`. A record or edge cannot be `sourced` or `reviewed` without at least one source.
- **Confidence** is one of four levels:
  - `high`: scholarly consensus, cited.
  - `medium`: argued in peer-reviewed work, but contested.
  - `low`: single source, or proposed by Claude.
  - `speculative`: a research lead only.
- **Edge families never mix.**
  - `historical` edges (`derived-from`, `borrowed-from`, `syncretized-with`, `literary-reception`, `cognate-name`) connect figures, run from the earlier to the later (`directed: true`), and may not carry a similarity `score`. The one exception is `shared-tradition`: two versions of one tradition where it is unclear which came first. It is undirected.
  - `resemblance` edges (`shares-motif`, `structural-parallel`, `functional-analogue`, `name-similarity`) are undirected and must say which `method` found them. A `shares-motif` edge must list the shared codes. A `name-similarity` edge can only be `low` or `speculative` confidence.
  - `classification` edges (`instance-of`, `sub-archetype-of`) point at an archetype.
  - `intellectual` edges (`builds-on`, `borrows-term-from`, `uses-material-from`, `critiques`, `popularizes`) connect two theories. They always run from the earlier theory to the later one, and the relation names what the later one does with the earlier. They record how ideas travelled between scholars and never count as historical links between figures.
  - `theory-claim` edges run from a theory to an archetype (`coins`, `adopts`, `redefines`, `rejects`) or to a figure (`cites-as-evidence`). They record what a theory says, not evidence inside the data.
- **Theories sit under the framework catalog.** Every `theory` names its catalog entry in `framework_ref`, and the checker rejects a name that is not in `jsonl/`. The catalog entry holds the summary and criticisms; the theory record adds a `mechanism` (why the pattern recurs) and `predicts` (what the data should then show).
- **Theory-made categories are marked.** An archetype's `coined_by` names the theory that introduced the category. A test of that theory against its own category is circular, and the research report will flag it.
- **Dispositions describe, they do not classify.** A figure's optional `disposition` says how it characteristically acts, as conditional tendencies ("when the waters are held back, kills the serpent"), with a `bearer` (person, being, group, object, place, age or event), a one-line `summary`, short `traits` words that can be counted, and the `basis` sources it reads from. It is an interpretation, so it carries its own `status`, and it is never used to decide `instance_of`.
- **Absence needs a search.** A region with no figure means "not entered yet". Only a `survey` record, which names its source and what it searched, says an archetype was looked for and not found.
- **Tests are evidence about theories only.** A `test` record names its analysis folder in `analysis/`, and each finding says whether it is `consistent-with` a theory, `counts-against` it, or leaves it `undecided`. It never creates a link between figures.
- **Dates are ranges.** An era is `earliest` and `latest` as signed integer years (negative = BCE) plus the `basis` they rest on. An attestation must have a `composed` date, a `witnessed` date (oldest surviving copy), or both. It can also have `refers_to`, the date of the events it reports, when those are earlier than the text (Livy writing about 204 BCE).
- **Inferred dates are labelled.** When a tradition must be older than its first record because a dated tradition derives from it, its date uses `basis: inferred-from-transmission` and says how in `note`. Oral traditions recorded late are the usual case.
- **Index codes** are stored exactly as printed, as strings: `tmi:S51.1` for a Thompson motif, `atu:510A` for an ATU tale type. Attestations list both kinds in one `motifs` field.

Checks that need more than one record, such as resolving ids or confirming that a historical edge runs forward in time, are in `tools/verify_archetypes.py`. See `tools/README.md`.

## Reference regions

`regions.json` lists 18 broad regions, each with an `id`, `label`, `group` (`cradle`, `continuous-tradition` or `other`) and `continent` (the region's main continent, which the archetype explorer groups by; the file's description names the three regions that straddle continents). Every figure must name one in `culture_region`; the checker rejects any other value. The list is coarse on purpose: it exists so coverage can be counted, not to locate a figure precisely. Use `region` for places such as cult centres.

## Example

`examples/invalid-example.jsonl` is a deliberately broken fixture for the checker.

`examples/worked-example.jsonl` holds a Trickster archetype, Hermes, Mercury and Loki, one attestation, one name, a historical edge and a resemblance edge. Its dates and claims are unverified placeholders marked `proposed`.

## Seed archetypes

The first data set covered Flood hero, Trickster, Dying-and-rising figure, Great Mother and Culture hero, each chosen to put a different strain on the model. The second added Sky father, Dragon-slayer, Persecuted heroine, Divine twins, World tree and Creator serpent so the seeds reach every reference region. See `jsonl/archetypes/README.md`.

## Index references

- Thompson, Stith. *Motif-Index of Folk-Literature*, revised and enlarged edition, 6 vols. 1955 to 1958.
- Uther, Hans-Jörg. *The Types of International Folktales*. FF Communications 284 to 286, 2004.

Both indexes over-represent European and Eurasian material, so a missing code is not evidence that a motif is absent.
