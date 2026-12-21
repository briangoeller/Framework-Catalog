# Motif distance test (rules written before any result, 2026-12-21)

Data: 958 peoples x 2,564 motifs, coded yes/no by Berezkin's team (October 2019 copy). See README.md.

**Motif lists.** Chosen from titles and descriptions only, without looking at where motifs occur. Listed in motif_distance.py.
- Jung's archetypes: trickster, hero, devouring mother, wonder child. Great Mother and Wise old man have too few matching motifs in the catalogue to test.
- Other archetypes, for comparison: flood, earth-diver, cosmic hunt, origin of death, theft of fire, magic flight, magic wife, sky and world axis.

**Peoples.** At least 40 recorded motifs. For each archetype, only peoples with 2 or more of its motifs.

**Resemblance.** A model first predicts each yes/no from how thoroughly a people was recorded and how common the motif is. Resemblance is how well two peoples' surprises agree (cosine of standardised residuals, capped at 5). This removes uneven recording.

**Distance.** Ranked land migration distance through fixed waypoints. Statistic: correlation of resemblance with distance, averaged over archetypes. Significance: shuffle peoples 1,000 times.

**Calibration, both must pass or nothing else is read:**
1. Known relatives: peoples of the same language family living over 3,000 km apart must resemble each other more than unrelated peoples at the same distance (p < 0.01).
2. No false alarms: in 100 synthetic datasets with the real recording effort and motif frequencies but no geography, the average correlation must be within 0.02 of zero, with at most 10% significant at the 5% level.

**Reading the result.**
- Clear fall: average correlation of -0.10 or lower, p < 0.01. Counts against a psyche or convergence origin for the *specific forms* of an archetype.
- Flat: average correlation above -0.05. Counts against diffusion and common descent.
- Between the two: weak.
- Jung's own test: his archetypes should be flatter than random motif sets matched for size and frequency (flatter than 95% of 300 draws). Otherwise there is no sign that they are special.
- Presence: Jung expects his archetypes nearly everywhere. Checked among peoples with 100 or more recorded motifs.

**Known weaknesses.** Berezkin favours motifs whose spread is informative, which tilts towards diffusion. Neighbours share animals and climate as well as stories. Jung can say that only the underlying pattern is inherited, not its form, and this test cannot reach that version.

## Amendment 1 (after calibration, before any real distance result)

Check 2 failed. Synthetic data with no geography gave +0.036, outside the ±0.02 limit (no false alarms, and the error leaned against diffusion). Cause: choosing peoples with 2 or more motifs of an archetype favours thoroughly recorded peoples, and the model did not know about that choice. Change: the expectation model is now fitted separately inside each archetype, on the peoples actually compared. Everything else is unchanged, and the calibration is run again from scratch.
