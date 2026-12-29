#!/usr/bin/env python3
"""Build the Finder page. Run from the repo root, after build_site.py.

Writes:
  docs/finder.html                 the page (source in tools/finder/)
  docs/static/finder.js            its script
  docs/data/finder-index.json      every entry's name, summary, rigor band and slug
  docs/data/finder-entries.jsonl   the fields the AI reads in full, one entry per line

The relay's address comes from tools/finder/config.json. While it is empty, the
page says the finder isn't open yet.

`--private DIR` writes a copy to DIR that uses the viewer's own Claude account
in place of the relay, for testing as a private page in Claude.
Standard library only.
"""

import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_site import load_entries  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "tools" / "finder"
SITE = "https://briangoeller.github.io/Framework-Catalog/"

# "name" must stay first: core.js finds an entry by the start of its line.
FULL_FIELDS = ["name", "type", "rigor_band", "band_notes", "one_line_summary",
               "core_components", "primary_use_case", "common_criticisms"]


def write(out, page, relay, entry_base):
    (out / "data").mkdir(parents=True, exist_ok=True)
    (out / "static").mkdir(parents=True, exist_ok=True)
    entries = load_entries()
    index = [{"n": e["name"], "s": e["one_line_summary"], "b": e["rigor_band"],
              "u": e["_slug"]} for e in entries]
    compact = {"ensure_ascii": False, "separators": (",", ":")}
    (out / "data" / "finder-index.json").write_text(json.dumps(index, **compact), encoding="utf-8")
    (out / "data" / "finder-entries.jsonl").write_text(
        "\n".join(json.dumps({f: e[f] for f in FULL_FIELDS}, **compact) for e in entries) + "\n",
        encoding="utf-8")
    html = (SRC_DIR / "finder.html").read_text(encoding="utf-8")
    (out / page).write_text(html.replace("<!--RELAY-->", relay)
                            .replace("<!--ENTRIES-->", entry_base), encoding="utf-8")
    shutil.copy(SRC_DIR / "finder.js", out / "static" / "finder.js")
    return len(index)


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--private":
        out = Path(sys.argv[2])
        n = write(out, "index.html", "claude", SITE + "entries/")
        shutil.copy(SRC_DIR / "core.js", out / "static" / "finder-core.js")
        shutil.copy(REPO_ROOT / "tools" / "static" / "styles.css", out / "static" / "styles.css")
        print(f"Finder (private copy): {n} entries, in {out}")
        return
    if len(sys.argv) > 1:
        sys.exit("Usage: build_finder.py [--private DIR]")
    relay = json.loads((SRC_DIR / "config.json").read_text(encoding="utf-8"))["relay_url"]
    if relay and not relay.startswith("https://"):
        sys.exit("tools/finder/config.json: relay_url must start with https://")
    n = write(REPO_ROOT / "docs", "finder.html", relay, "entries/")
    print(f"Finder: {n} entries, relay {'set' if relay else 'not set yet'}")


if __name__ == "__main__":
    main()
