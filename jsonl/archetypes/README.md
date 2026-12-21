# Archetype seed data

First records for the archetype catalog. The schema is in `schema/archetypes/` and the checker is `tools/verify_archetypes.py`.

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `flood-hero.jsonl` | Flood hero | Ziusudra, Atrahasis, Utnapishtim, Noah, Deucalion, Manu | A strong textual chain from Sumerian to Babylonian to Hebrew and Greek |
| `trickster.jsonl` | Trickster | Hermes, Mercury, Loki, Anansi, Anancy | Resemblance across cultures with no known contact, plus one documented diaspora transfer |
| `dying-rising.jsonl` | Dying-and-rising figure | Dumuzi, Adonis, Osiris, Baal | The category itself is disputed (`contested: true`) |
| `great-mother.jsonl` | Great Mother | Kubaba, Cybele, Magna Mater, Isis, Demeter | Documented cult transfers alongside a disputed origin |
| `culture-hero.jsonl` | Culture hero | Prometheus, Amirani, Maui, Quetzalcoatl | Fire-bringers; overlaps with Trickster |

`archetypes.jsonl` holds the five archetype records, `sources.jsonl` the 27 cited works, and `motifs.jsonl` the motif lookup.

## How much to trust it

- No record is `reviewed`. A person has not checked any of it.
- `sourced` means the record cites a real edition or study. For most sources, the bibliographic details were checked against a Wikipedia article that cites them, and the work itself was not read. Each source's `notes` field says which.
- `proposed` records contain dates or claims from memory. Their `notes` field says what is needed to source them.
- Confidence describes the scholarly state of the claim, not how sure the data entry is.

## What the seeds found in the schema

These came up while entering real cases. They are proposals for a later schema change, not part of this one.

1. **No undirected historical relation.** Ziusudra and Atrahasis are versions of one tradition, but which came first is unclear. Every historical relation is directed, so the pair is filed as a resemblance edge with a note. A `shared-tradition` relation would fix this.
2. **Oral traditions are recorded late.** Anansi was written down in Ghana (1917, 1930) after the Jamaican Anancy (1907), although the tradition went from Africa to Jamaica. The edge only passes the time check because the Anansi attestation carries an inferred `composed` date. An era `basis` value such as `inferred-from-transmission` would label this honestly.
3. **Reported events.** Livy dates the arrival of the Magna Mater to 204 BCE, but wrote about two centuries later. An attestation needs a third date, for when the reporting text was written, alongside `composed` and `witnessed`.
4. **Influence from late-recorded traditions cannot be expressed.** Some scholars argue the Caucasian Amirani legend influenced Prometheus. Amirani is recorded about 2,500 years after Hesiod, so a historical edge would fail the time check. This is the same problem as point 2 at a larger scale.
