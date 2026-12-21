"""Download the motif data into data/ (about 200 MB; the data is not kept in this repo).

Source: Michalopoulos and Xue, Replication Data for "Folklore", doi:10.7910/DVN/IXOHKB,
which carries the motif catalogue of Yu. E. Berezkin and E. N. Duvakin.
Usage: python3 fetch_data.py   (needs pandas)
"""
import io, tempfile, urllib.request, zipfile
from pathlib import Path
import pandas as pd

URL = "https://dataverse.harvard.edu/api/access/datafile/5149043"
OUT = Path(__file__).resolve().parent / "data"
TOP = "Replication_Data_Folklore/"

OUT.mkdir(exist_ok=True)
with tempfile.TemporaryFile() as tmp:
    request = urllib.request.Request(URL, headers={"User-Agent": "motif-distance-test/1.0"})  # the default agent is refused
    with urllib.request.urlopen(request, timeout=300) as r:
        while chunk := r.read(1 << 20):
            tmp.write(chunk)
    with zipfile.ZipFile(tmp) as z:
        for name in ("Motifs_Berezkin_groups.dta", "Motif_Master.dta"):
            (OUT / name).write_bytes(z.read(TOP + "Original_Files/" + name))
        ready = pd.read_stata(io.BytesIO(z.read(TOP + "Replication_Tables_Figures/Berezkin_groups_Regressions_Ready.dta")))
ready[["group_Berezkin", "language1", "continent_bere", "longitude_forgeo", "latitude_forgeo", "year_firstpub"]].to_csv(OUT / "groups.csv", index=False)
print("Wrote", OUT)
