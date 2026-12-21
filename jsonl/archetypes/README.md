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

## Fourth set: Tier 2 candidates

Chosen for coverage of the continuous traditions and for theories not yet in the data (Müller, Eliade, the historic-geographic method). Several reuse figures already entered: Moses and Romulus gain Exposed infant, the storm gods of Dragon-slayer gain Storm god, Hermes gains Psychopomp, Pangu gains Cosmic egg, and Ranginui and Papatūānuku gain Separation of sky and earth.

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `exposed-infant.jsonl` | Exposed infant | Sargon, Karna, Perseus, plus Moses and Romulus | Rank's birth-of-the-hero pattern; a possible borrowing chain from Sargon to Moses |
| `sun-deity.jsonl` | Sun deity | Ra, Surya, Helios, Amaterasu, Inti, Tonatiuh | Present in every cradle; the core of Müller's solar mythology |
| `moon-rabbit.jsonl` | Rabbit in the moon | Chinese moon hare, Sasa Jataka, Aztec moon rabbit | The same image in Asia and Mesoamerica with no known path |
| `storm-god.jsonl` | Storm god | Teshub, Shango, Tlaloc, plus Baal, Tarhunz, Thor, Indra, Zeus | A documented chain of identifications across the Near East |
| `shaman-journey.jsonl` | Shaman's soul journey | Evenk shaman, Iglulik angakkuq, Ju\|'hoan healer, Desana payé | Eliade's theory; the oldest continuous traditions |
| `master-of-animals.jsonl` | Master of animals | Sedna, Vaí-mahsë, Artemis | Hunter-gatherer traditions; linked to the shamans who visit them |
| `underworld-ruler.jsonl` | Underworld ruler | Ereshkigal, Hades, Yama, Mictlantecuhtli, Hel | Coverage of the cradles; links to Orpheus and Dying-and-rising |
| `psychopomp.jsonl` | Psychopomp | Anubis, Xolotl, Valkyries, plus Hermes | Dog guides of the dead with no known contact; Hermanubis as a documented merger |
| `swan-maiden.jsonl` | Swan maiden (ATU 400) | Urvashi, hagoromo, Völundarkviða swan maidens, Khori Buryat ancestress | Hatto's North Eurasian origin test |
| `animal-bridegroom.jsonl` | Animal bridegroom (ATU 425) | Cupid and Psyche, Beauty and the Beast, East of the Sun | A second phylogenetic date from da Silva and Tehrani |
| `star-husband.jsonl` | Star husband | North American star husband tales, Feather Woman | Thompson's textbook historic-geographic study |
| `cosmic-egg.jsonl` | Cosmic egg | Phanes, Hiranyagarbha, the Kalevala teal's egg, plus Pangu | Witzel's Laurasian creation sequence |
| `sky-earth-separation.jsonl` | Separation of sky and earth | Shu and Nut, An and Enlil, Ouranos, plus Ranginui and Papatūānuku | Witzel's Laurasian creation sequence; parallels the Kumarbi cycle |
| `miraculous-conception.jsonl` | Miraculous conception | Huitzilopochtli, Jesus, Alan Qo'a, plus Karna | How often independent invention happens |
| `hostile-twins.jsonl` | Hostile twins | Jacob and Esau, Iouskeha and Tawiscaron, Ohrmazd and Ahriman, plus Romulus | Separates rival twins from the cooperative Divine twins |

## Fifth set: Tier 3 candidates

Four of these categories were made by the theories that would be tested on them, so each carries `coined_by` and the report flags those tests as circular. They are kept because they record what 20th-century theory claimed: the Devouring mother, for example, is central to Jung and Neumann. The other four are narrow but defined by index codes.

| File | Archetype | Figures | Why it was chosen |
| --- | --- | --- | --- |
| `divine-child.jsonl` | Divine child | Harpokrates, the child Krishna, the infant Zeus, plus Hermes | Coined by Jung and Kerényi (1941) |
| `wise-old-man.jsonl` | Wise old man (mentor) | Merlin, Nestor, Odin as wanderer, Väinämöinen | Coined by Jung; Campbell's 'supernatural aid' and Vogler's 'mentor' |
| `sacred-king.jsonl` | Sacred king and scapegoat | Rex Nemorensis, the Shilluk reth, the Greek pharmakos | Coined by Frazer; contested (Evans-Pritchard 1948) |
| `devouring-mother.jsonl` | Devouring mother | Kali, Baba Yaga, plus Tiamat and the Hansel and Gretel witch | Jung's Terrible Mother (1912), redefined by Neumann (1955) |
| `ogress.jsonl` | Ogress or child-eating witch (ATU 327) | Hansel and Gretel's witch, Yamauba, plus Baba Yaga | Index-defined overlap with the Devouring mother |
| `sleeping-hero.jsonl` | Sleeping hero under the mountain | Barbarossa, Holger Danske, plus Arthur | A legend that attaches to whichever hero a nation needs |
| `tower-to-heaven.jsonl` | Tower to heaven | Babel, African tower tales, Cholula | African versions collected by Frazer |
| `golden-age.jsonl` | Golden age and lost paradise | Hesiod's golden race, Dilmun, Satya Yuga, plus Eden | Pairs with End of the world as the two ends of a cycle |

`archetypes.jsonl` holds the forty-four archetype records, `sources.jsonl` the 141 works cited there, `motifs.jsonl` the motif lookup, and `tests.jsonl` the statistical tests run on outside data (method and output in `analysis/`).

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

## Dispositions

Every figure has a `disposition`: a summary of how it characteristically acts, two or three conditional tendencies, and trait words. All 182 were written by Claude from the sources the figure already cites and general knowledge of the myths, so all are `status: proposed` until someone checks them against the texts. The `shared-traits` query in `tools/research_threads.py` counts trait words that recur across archetypes and regions; a shared word shows a shared description, not a demonstrated shared nature.

`theories.jsonl` holds 16 theories about archetypes, from Plato's Forms to Witzel (2012), with 13 intellectual edges between them and 60 claims about the seed archetypes and figures. Each theory's parent is a framework-catalog entry; ten parents that the catalog lacked were added as short entries in `jsonl/batch_46_archetype_theories.jsonl` and `jsonl/batch_47_archetype_theories.jsonl`, all marked `needs_verification`.

| Theory | Catalog parent | Mechanism | Claims about the seeds |
| --- | --- | --- | --- |
| Plato's Forms | Theory of Forms | none | Jung borrows the term |
| Neoplatonic and Hermetic *archetypos* | Neo-Platonic Emanation | none | Jung borrows the term |
| Bastian's elementary ideas | Elementargedanken | inherited-psyche | Influences Jung and Campbell |
| Frazer | The Golden Bough | ritual-origin | Coins Dying-and-rising and Sacred king; cites Adonis, Osiris, Dumuzi, and two African origin-of-death stories |
| Rank and Raglan | Rank-Raglan Hero Pattern | ritual-origin | Coins Hero; cites eight heroes with their Raglan scores; adopts Exposed infant and cites Rank's birth cases |
| Jung | Jungian Archetypes | inherited-psyche | Adopts Great Mother, Trickster and Hero; coins Divine child, Wise old man and Devouring mother; cites Hermes |
| Propp | Morphology of the Folktale | structural | Critiqued by Lévi-Strauss |
| Campbell | Hero's Journey | inherited-psyche | Builds on Jung and Bastian; adopts Hero and predicts it in every region |
| Neumann | Jungian Archetypes | inherited-psyche | Redefines Great Mother and Devouring mother |
| Lévi-Strauss | Structural Anthropology | structural | Adopts Trickster |
| Dumézil | Trifunctional Hypothesis | common-descent | Adopts Divine twins; cites the Ashvins |
| Witzel | Laurasian-Gondwanan Hypothesis | common-descent | Adopts Sky father, Flood hero, Trickster, Primordial giant, End of the world, Cosmic egg, Separation of sky and earth; predicts them absent from sub-Saharan Africa and Australia |
| Vogler | Vogeler's Writer's Journey | prescriptive | Adopts Trickster |
| Müller | Solar Mythology | nature-allegory | Adopts Sun deity; cites Surya and Helios; predicts links within Indo-European |
| Eliade | Archaic Shamanism | common-descent | Adopts Shaman's soul journey; cites the Evenk shaman; predicts it in every region |
| Krohn, Aarne, Thompson | Historic-Geographic Method | diffusion | Adopts Star husband and Swan maiden; predicts historical paths between swan-maiden versions |

`arch:dying-rising` now has `coined_by: thy:frazer.golden-bough`, so a test of Frazer on that category will be flagged as circular. Jung's Shadow, Anima, Animus, Self and Persona are psychological archetypes with no myth figures, so they are not linked. The explorer draws theories in purple above the archetypes, and the research report has four theory queries (lineage, evidence base, theory-born categories and prediction tests).
