# Archetype seed data

First records for the archetype catalog. The schema is in `schema/archetypes/` and the checker is `tools/verify_archetypes.py`.

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `flood-hero.jsonl` | Flood hero | Ziusudra, Atrahasis, Utnapishtim, Noah, Deucalion, Manu | A strong textual chain from Sumerian to Babylonian to Hebrew and Greek |
| `trickster.jsonl` | Trickster | Hermes, Mercury, Loki, Anansi, Anancy | Resemblance across cultures with no known contact, plus one documented diaspora transfer |
| `dying-rising.jsonl` | Dying-and-rising figure | Dumuzi, Adonis, Osiris, Baal | The category itself is disputed (`contested: true`) |
| `great-mother.jsonl` | Great Mother | Kubaba, Cybele, Magna Mater, Isis, Demeter | Documented cult transfers alongside a disputed origin |
| `culture-hero.jsonl` | Culture hero | Prometheus, Amirani, Maui, Quetzalcoatl | Fire-bringers; overlaps with Trickster |

### Second set: first cultures

Added so the seeds cover both the six early civilizations (the "cradles") and the oldest continuous traditions. The first five files also gained figures: Yu the Great (flood hero), Eshu, |Kaggen, Raven and Kutkh (trickster), Viracocha (culture hero), Pachamama and Papatūānuku (Great Mother), and Hainuwele (dying-and-rising).

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `sky-father.jsonl` | Sky father | reconstructed *Dyēus, Dyaus Pita, Zeus, Jupiter, Dievas, An, Tian, Ranginui, Olorun | The best case of a shared name inherited from a reconstructed ancestor, set beside sky gods with no linguistic link |
| `dragon-slayer.jsonl` | Dragon-slayer | reconstructed *Trito, Indra, Thor, Marduk, Tarhunz, plus Zeus and Baal | A plot pattern found both within one language family and across families |
| `persecuted-heroine.jsonl` | Persecuted heroine (ATU 510A) | Rhodopis, Ye Xian, Cenerentola, Cendrillon, Aschenputtel | A tale type with a 9th-century Chinese record that predates every European one |
| `divine-twins.jsonl` | Divine twins | reconstructed twins, Ashvins, Dioskouroi, Ašvieniai, Maya Hero Twins, Ibeji, Tupinambá twins | Cognate twins in one family, unrelated twins in the Americas and West Africa |
| `world-tree.jsonl` | World tree | Yggdrasil, Ashvattha, Maya ceiba, Siberian shamanic tree, Sanxingdui bronze tree | An object archetype, and the only one with a purely archaeological witness |
| `creator-serpent.jsonl` | Creator serpent | Ngalyod (Kunwinjku), Wagyl (Noongar), plus Quetzalcoatl | Aboriginal Australian traditions, among the oldest continuous ones |

Three figures are reconstructions from comparative linguistics (Proto-Indo-European *Dyēus, *Trito and the divine twins). Their era basis is `linguistic-reconstruction`, and the date and homeland are both debated.

## Third set: Tier 1 candidates

Chosen from the candidate list because each one either has a published phylogenetic or distribution study to test against, or tests a theory already in the data.

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `hero.jsonl` | Hero (biography pattern) | Oedipus, Theseus, Romulus, Moses, Arthur, Sigurd, Nyikang, Watu Gunung | Raglan's 22-point scale lets instances be scored; the category is coined by Rank and Raglan, so tests of their theory on it are flagged circular |
| `earth-diver.jsonl` | Earth-diver | Emusha, Erlik's dive, Evenk diver, Sky Woman, Water Beetle | A motif with a published Eurasia-to-America distribution study (d'Huy) |
| `magic-flight.jsonl` | Magic flight | Izanagi, Medea, The Water Nixie, North-west Coast obstacle flight | Same plot across Eurasia and America |
| `orpheus.jsonl` | Orpheus | Orpheus, North American Orpheus tales, plus Izanagi and Quetzalcoatl | Hultkrantz's continent-wide study of a single plot |
| `cosmic-hunt.jsonl` | Cosmic hunt | Callisto, the bear and seven hunters, Chukchi hunter, Berber hunt | d'Huy's phylogenetic reconstruction to the Palaeolithic |
| `origin-of-death.jsonl` | Origin of death | Zulu chameleon, Khoekhoe moon's message, Old Man (Blackfoot), the Fall | African "failed message" against other origin-of-death stories |
| `smith-god.jsonl` | Smith god | Hephaestus, Ptah, Kothar-wa-Khasis, Ogun, Ilmarinen, Weland | Spread that should track metallurgy, a testable dating anchor |
| `primordial-giant.jsonl` | Primordial giant | Ymir, Purusha, Pangu, Tiamat | Witzel and Lincoln read it as Laurasian or Indo-European |
| `smith-devil.jsonl` | Smith and the Devil (ATU 330) | reconstructed ancestor, Gambling Hansel | da Silva and Tehrani's phylogenetic dating to the Bronze Age |
| `end-of-world.jsonl` | End of the world | Ragnarök, Revelation, the Five Suns, Pralaya | Witzel predicts it absent from Gondwana mythologies |

`archetypes.jsonl` holds the twenty-one archetype records, `sources.jsonl` the 97 cited works, and `motifs.jsonl` the motif lookup.

## Coverage of first cultures

Every figure carries a `culture_region`, one of the 18 reference regions in `schema/archetypes/regions.json`. Six are the cradles of early civilization (Mesopotamia and the Levant, the Nile, South Asia, China, Mesoamerica, the Andes). Seven are regions of the oldest continuous traditions (the Arctic and Siberia, West and Central Africa, Southern and East Africa, Australia, Oceania, North America, Amazonia). The `coverage-gaps` query in `tools/research_threads.py` counts figures per region and lists, for each archetype, the cradles it has no figure from yet.

Every region now has at least one figure, but the spread is uneven: the Mediterranean has 11 and four regions have one. Read a gap as "not entered yet, or the evidence did not survive", never as "absent".

Some limits are built into the evidence rather than the data:

- The Indus script is undeciphered, so South Asia is represented by later Vedic texts.
- Oral traditions in Africa, Australia, the Americas and the Arctic are known mainly from recordings made since the 19th century. Their first dates are the dates of recording.
- For Aboriginal Australian figures only published, public material is used. Some related knowledge is restricted, and that boundary should be checked with the communities concerned.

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

## Theories

`theories.jsonl` holds 13 theories about archetypes, from Plato's Forms to Witzel (2012), with 11 intellectual edges between them and 15 claims about the seed archetypes and figures. Each theory's parent is a framework-catalog entry; seven parents that the catalog lacked were added as short entries in `jsonl/batch_46_archetype_theories.jsonl`, all marked `needs_verification`.

| Theory | Catalog parent | Mechanism | Claims about the seeds |
| --- | --- | --- | --- |
| Plato's Forms | Theory of Forms | none | Jung borrows the term |
| Neoplatonic and Hermetic *archetypos* | Neo-Platonic Emanation | none | Jung borrows the term |
| Bastian's elementary ideas | Elementargedanken | inherited-psyche | Influences Jung and Campbell |
| Frazer | The Golden Bough | ritual-origin | Coins Dying-and-rising; cites Adonis, Osiris, Dumuzi, and two African origin-of-death stories |
| Rank and Raglan | Rank-Raglan Hero Pattern | ritual-origin | Coins Hero; cites eight heroes with their Raglan scores |
| Jung | Jungian Archetypes | inherited-psyche | Adopts Great Mother, Trickster and Hero; cites Hermes |
| Propp | Morphology of the Folktale | structural | Critiqued by Lévi-Strauss |
| Campbell | Hero's Journey | inherited-psyche | Builds on Jung and Bastian; adopts Hero and predicts it in every region |
| Neumann | Jungian Archetypes | inherited-psyche | Redefines Great Mother |
| Lévi-Strauss | Structural Anthropology | structural | Adopts Trickster |
| Dumézil | Trifunctional Hypothesis | common-descent | Adopts Divine twins; cites the Ashvins |
| Witzel | Laurasian-Gondwanan Hypothesis | common-descent | Adopts Sky father, Flood hero, Trickster, Primordial giant, End of the world; predicts them absent from sub-Saharan Africa and Australia |
| Vogler | Vogeler's Writer's Journey | prescriptive | Adopts Trickster |

`arch:dying-rising` now has `coined_by: thy:frazer.golden-bough`, so a test of Frazer on that category will be flagged as circular. Jung's Shadow, Anima, Animus, Self and Persona are psychological archetypes with no myth figures, so they are not linked. The explorer draws theories in purple above the archetypes, and the research report has four theory queries (lineage, evidence base, theory-born categories and prediction tests).
