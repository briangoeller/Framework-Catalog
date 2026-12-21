# Motif distance test

Do archetypes look more alike among neighbours and relatives than among distant, unrelated peoples? If stories spread by contact or shared ancestry, resemblance should fall with distance. If their specific forms come from a shared psyche or from convergence, it should stay flat.

**Result:** resemblance falls with migration distance in all 12 archetypes tested (average correlation -0.195, p = 0.001, 642 peoples). Jung's four testable archetypes behave like the others. The catalog record is `tst:motif-distance-2026` in `jsonl/archetypes/tests.jsonl`.

| File | What it is |
| --- | --- |
| `protocol.md` | Rules and pass marks, written before the results, with one logged amendment |
| `results.txt` | Full output |
| `fetch_data.py` | Downloads the data into `data/`, which git ignores |
| `motif_distance.py` | Motif lists and shared code |
| `calibrate.py`, `run_tests.py`, `presence_check.py` | The checks and tests |

```
python3 fetch_data.py
python3 calibrate.py
python3 run_tests.py main        # also: stress, presence, random trickster
python3 presence_check.py
```

Needs numpy and pandas.

## What it does not show

- It tests the specific forms an archetype takes. The claim that only an underlying pattern is inherited is out of its reach.
- Beyond 10,000 km, distance stops mattering. Likeness that far apart could be convergence, very old inheritance or a shared psyche.
- Distance explains about 4% of the variation in resemblance.
- The source catalogue favours motifs whose spread is informative, which tilts towards diffusion.
- Neighbours share animals and climate as well as stories. Only latitude was controlled for.
- Great Mother and Wise old man have too few motifs to test. Australia and Oceania are thinly recorded.

An earlier version used this catalog's own figure descriptions. It failed its calibration check, because those descriptions could not detect known historical links, so its flat result counts for neither side.

## Data and credit

Motif catalogue: Yu. E. Berezkin and E. N. Duvakin, https://ruthenia.ru/folklore/berezkin, CC BY-NC-SA 4.0 (non-commercial use, credit, share alike). The copy used is the October 2019 version in Michalopoulos and Xue's replication data, https://doi.org/10.7910/DVN/IXOHKB, posted there as CC0. The stricter licence is followed here, and none of the data is in this repo.
