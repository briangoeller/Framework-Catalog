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

Entering real cases exposed four gaps. Three are fixed in the schema; the fourth is handled by the research threads report.

1. **Two versions of one tradition, order unknown.** Fixed: the historical relation `shared-tradition` is undirected. Ziusudra and Atrahasis now use it.
2. **Oral traditions recorded late.** Fixed: era `basis: inferred-from-transmission`. Anansi was written down in Ghana (1930) after the Jamaican Anancy (1907); its earlier date is now labelled as inferred from that transmission.
3. **Texts that report earlier events.** Fixed: attestation `refers_to`. Livy wrote about 27 BCE to 17 CE, and reports the Magna Mater's arrival in 204 BCE.
4. **Influence argued from a late-recorded tradition.** Not a schema change. Some scholars argue the Caucasian Amirani legend influenced Prometheus, but Amirani is recorded about 2,500 years after Hesiod. Without a cited older date there is nothing to put in the data, so the pair stays a resemblance edge and `tools/research_threads.py` lists it under one-way dating. A source that dates the Amirani tradition earlier could be recorded with `inferred-from-transmission` or `scholarly-estimate`.
