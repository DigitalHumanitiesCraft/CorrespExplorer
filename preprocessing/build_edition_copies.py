"""Pack copies of the CMIF files that a browser cannot fetch from their own server.

Takes the fetched files whose licence permits a copy and which are well-formed, and writes them
unchanged but compressed, with an index that names title, provider, source, licence and the day of
the copy. The output folder is ignored by Git: shipping the copies needs the operator's release.

Usage: python preprocessing/build_edition_copies.py <folder> <counts.json> <output folder>
"""

import argparse
import gzip
import hashlib
import json
import re
from pathlib import Path

FREE_LICENCE = re.compile(
    r"creativecommons\.org/(publicdomain/zero/1\.0|public-domain/cc0|licenses/(zero/1\.0|by(-sa)?/[1-4]\.0))"
    r"|spdx\.org/licenses/CC0-1\.0"
)


def reason_against(record: dict) -> str:
    if record["readable_in_browser"]:
        return "readable directly"
    if not record["letters"] or "error" in record:
        return "broken file"
    if not FREE_LICENCE.search(record["licence"]):
        return "licence unclear"
    return ""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path)
    parser.add_argument("counts", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--retrieved", required=True, help="day the files were fetched, YYYY-MM-DD")
    arguments = parser.parse_args()
    arguments.output.mkdir(parents=True, exist_ok=True)
    copies = []
    for record in json.loads(arguments.counts.read_text(encoding="utf-8")):
        reason = reason_against(record)
        if reason:
            if reason != "readable directly":
                print("left out,", reason + ":", record["title"], record["licence"])
            continue
        content = (arguments.folder / record["file"]).read_bytes()
        if hashlib.sha256(content).hexdigest() != record["sha256"]:
            raise SystemExit(f"{record['file']} changed since it was fetched")
        name = record["file"] + ".gz"
        (arguments.output / name).write_bytes(gzip.compress(content, 9, mtime=0))
        copies.append({key: record[key] for key in ("title", "provider", "source", "licence", "letters")})
        copies[-1]["file"] = name
    index = {"retrieved": arguments.retrieved, "copies": copies}
    (arguments.output / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    print(len(copies), "copies,", sum(copy["letters"] for copy in copies), "letters")


if __name__ == "__main__":
    main()
